<?php

namespace App\Services;

use App\Models\Ticket;
use App\Models\TicketAttachment;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * AttachmentService
 *
 * Handles all file-upload logic with a four-step "anti-error" protocol:
 *
 *   Step 1 – Validate    : check MIME, extension allow-list, and file size before touching disk
 *   Step 2 – Store       : write to disk; on failure → mark DB record 'failed', throw
 *   Step 3 – Verify      : re-read stored bytes, compute SHA-256, compare with in-memory hash
 *   Step 4 – Commit      : update DB record to 'verified' inside a DB transaction
 *
 * If any step fails:
 *   • The DB record is marked 'failed' with a reason
 *   • The physical file (if any) is deleted
 *   • An exception is thrown so the caller can return a 422/500
 *
 * A scheduled command (`attachments:cleanup`) handles records stuck in 'pending'.
 */
class AttachmentService
{
    /** Maximum file size in bytes (10 MB) */
    private const MAX_BYTES = 10 * 1024 * 1024;

    /** Allowed MIME → extension map. Any MIME not listed is rejected. */
    private const ALLOWED: array = [
        'image/jpeg'                                                            => 'jpg',
        'image/png'                                                             => 'png',
        'image/gif'                                                             => 'gif',
        'image/webp'                                                            => 'webp',
        'image/svg+xml'                                                         => 'svg',
        'application/pdf'                                                       => 'pdf',
        'application/msword'                                                    => 'doc',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
        'application/vnd.ms-excel'                                              => 'xls',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'    => 'xlsx',
        'application/vnd.ms-powerpoint'                                         => 'ppt',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',
        'text/plain'                                                            => 'txt',
        'text/csv'                                                              => 'csv',
        'application/zip'                                                       => 'zip',
        'application/x-rar-compressed'                                          => 'rar',
        'application/x-7z-compressed'                                           => '7z',
    ];

    private string $disk;

    public function __construct()
    {
        $this->disk = config('filesystems.default', 'local');
    }

    // ── Public API ─────────────────────────────────────────────────────────────

    /**
     * Store a single uploaded file and return the TicketAttachment record.
     *
     * @throws ValidationException   if validation fails
     * @throws \RuntimeException     if storage or verification fails
     */
    public function store(
        UploadedFile $file,
        Ticket       $ticket,
        User         $uploader,
        ?int         $messageId = null
    ): TicketAttachment {

        // ── Step 1: Validate ────────────────────────────────────────────────
        $this->validate($file);

        $mime      = $this->detectMime($file);
        $extension = self::ALLOWED[$mime];
        $hash      = hash_file('sha256', $file->getRealPath());
        $storedName = Str::uuid() . '.' . $extension;
        $storedPath = $this->buildPath($ticket->id, $storedName);

        // ── Create DB record in 'pending' state ─────────────────────────────
        $attachment = TicketAttachment::create([
            'ticket_id'         => $ticket->id,
            'ticket_message_id' => $messageId,
            'uploaded_by'       => $uploader->id,
            'original_name'     => $file->getClientOriginalName(),
            'stored_name'       => $storedName,
            'storage_path'      => $storedPath,
            'disk'              => $this->disk,
            'mime_type'         => $mime,
            'extension'         => $extension,
            'size_bytes'        => $file->getSize(),
            'checksum'          => $hash,
            'status'            => 'pending',
        ]);

        // ── Step 2: Store ───────────────────────────────────────────────────
        try {
            $stored = Storage::disk($this->disk)->putFileAs(
                dirname($storedPath),
                $file,
                $storedName
            );

            if (! $stored) {
                throw new \RuntimeException('Storage::putFileAs returned false.');
            }
        } catch (\Throwable $e) {
            $this->markFailed($attachment, 'Storage error: ' . $e->getMessage());
            Log::error('AttachmentService: file storage failed', [
                'ticket_id'     => $ticket->id,
                'original_name' => $file->getClientOriginalName(),
                'error'         => $e->getMessage(),
            ]);
            throw new \RuntimeException('File could not be stored. Please try again.', 0, $e);
        }

        $attachment->update(['status' => 'stored']);

        // ── Step 3: Verify (re-read and compare hash) ───────────────────────
        try {
            $storedContents   = Storage::disk($this->disk)->get($storedPath);
            $verificationHash = hash('sha256', $storedContents);

            if (! hash_equals($hash, $verificationHash)) {
                throw new \RuntimeException(
                    "Checksum mismatch: expected {$hash}, got {$verificationHash}"
                );
            }
        } catch (\Throwable $e) {
            $this->cleanupFile($storedPath);
            $this->markFailed($attachment, 'Verification error: ' . $e->getMessage());
            Log::error('AttachmentService: verification failed', [
                'ticket_id'    => $ticket->id,
                'storage_path' => $storedPath,
                'error'        => $e->getMessage(),
            ]);
            throw new \RuntimeException('Stored file failed integrity check. Upload rejected.', 0, $e);
        }

        // ── Step 4: Commit ──────────────────────────────────────────────────
        DB::transaction(function () use ($attachment) {
            $attachment->update(['status' => 'verified']);
        });

        Log::info('AttachmentService: attachment stored', [
            'id'            => $attachment->id,
            'ticket_id'     => $ticket->id,
            'original_name' => $attachment->original_name,
            'size_bytes'    => $attachment->size_bytes,
        ]);

        return $attachment->fresh();
    }

    /**
     * Delete an attachment: soft-delete the record, physically remove the file.
     */
    public function delete(TicketAttachment $attachment): void
    {
        $path = $attachment->storage_path;
        $disk = $attachment->disk;

        $attachment->delete(); // soft delete

        // Physical removal in background — non-fatal if it fails
        try {
            if (Storage::disk($disk)->exists($path)) {
                Storage::disk($disk)->delete($path);
            }
        } catch (\Throwable $e) {
            Log::warning('AttachmentService: could not physically delete file', [
                'path'  => $path,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Purge orphaned 'pending' uploads older than $minutes.
     * Called by the Artisan command `attachments:cleanup`.
     *
     * @return int number of records cleaned up
     */
    public function purgeOrphans(int $minutes = 10): int
    {
        $orphans = TicketAttachment::orphaned()->get();
        $count   = 0;

        foreach ($orphans as $orphan) {
            try {
                $this->delete($orphan);
                $count++;
                Log::info('AttachmentService: orphan purged', ['id' => $orphan->id]);
            } catch (\Throwable $e) {
                Log::error('AttachmentService: could not purge orphan', [
                    'id'    => $orphan->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $count;
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    /**
     * Validate file size and MIME type.
     * Throws ValidationException with a user-friendly message on failure.
     */
    private function validate(UploadedFile $file): void
    {
        if ($file->getSize() > self::MAX_BYTES) {
            throw ValidationException::withMessages([
                'file' => sprintf(
                    'File "%s" exceeds the 10 MB limit (%.1f MB uploaded).',
                    $file->getClientOriginalName(),
                    $file->getSize() / 1_048_576
                ),
            ]);
        }

        $mime = $this->detectMime($file);

        if (! array_key_exists($mime, self::ALLOWED)) {
            throw ValidationException::withMessages([
                'file' => sprintf(
                    'File type "%s" is not allowed. Allowed types: %s.',
                    $mime,
                    implode(', ', array_keys(self::ALLOWED))
                ),
            ]);
        }
    }

    /**
     * Detect MIME type using PHP's finfo extension (NOT the browser-supplied header).
     * Prevents MIME-sniffing attacks where a user uploads a PHP file named "photo.jpg".
     */
    private function detectMime(UploadedFile $file): string
    {
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime  = $finfo->file($file->getRealPath());

        // Fallback to Symfony's guessed MIME if finfo fails
        return $mime ?: $file->getMimeType() ?: 'application/octet-stream';
    }

    /**
     * Build a clean, namespaced storage path.
     * Format: attachments/YYYY/MM/ticket_{id}/{uuid}.ext
     */
    private function buildPath(int $ticketId, string $filename): string
    {
        return sprintf(
            'attachments/%s/ticket_%d/%s',
            now()->format('Y/m'),
            $ticketId,
            $filename
        );
    }

    private function markFailed(TicketAttachment $attachment, string $reason): void
    {
        $attachment->update(['status' => 'failed', 'failure_reason' => $reason]);
    }

    private function cleanupFile(string $path): void
    {
        try {
            if (Storage::disk($this->disk)->exists($path)) {
                Storage::disk($this->disk)->delete($path);
            }
        } catch (\Throwable $e) {
            Log::warning('AttachmentService: cleanup failed', [
                'path'  => $path,
                'error' => $e->getMessage(),
            ]);
        }
    }

    public static function allowedTypes(): array
    {
        return array_keys(self::ALLOWED);
    }

    public static function maxBytes(): int
    {
        return self::MAX_BYTES;
    }
}
