<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\TicketAttachment;
use App\Services\AttachmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AttachmentController extends Controller
{
    public function __construct(private AttachmentService $attachmentService)
    {
    }

    // ── List attachments for a ticket ─────────────────────────────────────────

    public function index(Ticket $ticket): JsonResponse
    {
        Gate::authorize('view', $ticket);

        $attachments = $ticket->attachments()
            ->verified()
            ->with('uploader:id,name')
            ->latest()
            ->get()
            ->map(fn (TicketAttachment $a) => $this->format($a));

        return response()->json(['attachments' => $attachments]);
    }

    // ── Upload one or more files to a ticket ─────────────────────────────────

    public function store(Request $request, Ticket $ticket): JsonResponse
    {
        Gate::authorize('addMessage', $ticket);

        // Validate that files were sent at all
        $request->validate([
            'files'   => 'required|array|max:5',
            'files.*' => 'required|file|max:10240', // 10 MB limit repeated at Laravel level too
        ]);

        $uploader = $request->user();
        $results  = ['uploaded' => [], 'errors' => []];

        foreach ($request->file('files') as $file) {
            try {
                $attachment        = $this->attachmentService->store($file, $ticket, $uploader);
                $results['uploaded'][] = $this->format($attachment);
            } catch (ValidationException $e) {
                // User error — safe to show message directly
                $results['errors'][] = [
                    'file'    => $file->getClientOriginalName(),
                    'message' => collect($e->errors())->flatten()->first(),
                ];
            } catch (\Throwable $e) {
                // Server error — generic message, details in logs
                $results['errors'][] = [
                    'file'    => $file->getClientOriginalName(),
                    'message' => 'Upload failed due to a server error. Please try again.',
                ];
            }
        }

        $status = empty($results['uploaded']) ? 422 : 200;

        return response()->json($results, $status);
    }

    // ── Delete an attachment ─────────────────────────────────────────────────

    public function destroy(Ticket $ticket, TicketAttachment $attachment): JsonResponse
    {
        // Only the uploader or an admin/agent can delete
        $user = request()->user();
        if ($attachment->uploaded_by !== $user->id && ! in_array($user->role, ['admin', 'agent'])) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if ($attachment->ticket_id !== $ticket->id) {
            return response()->json(['message' => 'Attachment does not belong to this ticket.'], 404);
        }

        $this->attachmentService->delete($attachment);

        return response()->json(['message' => 'Attachment deleted.']);
    }

    // ── Download / serve an attachment ───────────────────────────────────────

    public function download(Ticket $ticket, TicketAttachment $attachment): mixed
    {
        Gate::authorize('view', $ticket);

        if ($attachment->ticket_id !== $ticket->id) {
            abort(404);
        }

        if ($attachment->status !== 'verified') {
            abort(404, 'Attachment is not available.');
        }

        if (! Storage::disk($attachment->disk)->exists($attachment->storage_path)) {
            abort(404, 'File not found on storage.');
        }

        return Storage::disk($attachment->disk)->download(
            $attachment->storage_path,
            $attachment->original_name,
            ['Content-Type' => $attachment->mime_type]
        );
    }

    // ── Inline preview (images) ───────────────────────────────────────────────

    public function preview(Ticket $ticket, TicketAttachment $attachment): mixed
    {
        Gate::authorize('view', $ticket);

        if (! $attachment->isImage() || $attachment->status !== 'verified') {
            abort(404);
        }

        $stream = Storage::disk($attachment->disk)->readStream($attachment->storage_path);

        return response()->stream(
            function () use ($stream) { fpassthru($stream); },
            200,
            [
                'Content-Type'        => $attachment->mime_type,
                'Content-Disposition' => 'inline; filename="' . addslashes($attachment->original_name) . '"',
                'Cache-Control'       => 'private, max-age=3600',
            ]
        );
    }

    // ── Info ────────────────────────────────────────────────────────────────

    public function allowedTypes(): JsonResponse
    {
        return response()->json([
            'allowed_mimes'  => AttachmentService::allowedTypes(),
            'max_size_bytes' => AttachmentService::maxBytes(),
            'max_files'      => 5,
        ]);
    }

    // ── Private ──────────────────────────────────────────────────────────────

    private function format(TicketAttachment $a): array
    {
        return [
            'id'            => $a->id,
            'original_name' => $a->original_name,
            'mime_type'     => $a->mime_type,
            'extension'     => $a->extension,
            'size_bytes'    => $a->size_bytes,
            'human_size'    => $a->humanSize(),
            'is_image'      => $a->isImage(),
            'status'        => $a->status,
            'checksum'      => $a->checksum,
            'uploader'      => $a->uploader ? ['id' => $a->uploader->id, 'name' => $a->uploader->name] : null,
            'created_at'    => $a->created_at,
            'download_url'  => route('tickets.attachments.download', [$a->ticket_id, $a->id]),
            'preview_url'   => $a->isImage()
                ? route('tickets.attachments.preview', [$a->ticket_id, $a->id])
                : null,
        ];
    }
}
