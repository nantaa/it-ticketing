<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class TicketAttachment extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'ticket_id',
        'ticket_message_id',
        'uploaded_by',
        'original_name',
        'stored_name',
        'storage_path',
        'disk',
        'mime_type',
        'extension',
        'size_bytes',
        'checksum',
        'status',
        'failure_reason',
    ];

    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
        ];
    }

    // ── Relationships ─────────────────────────────────────────────────────────

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class);
    }

    public function message(): BelongsTo
    {
        return $this->belongsTo(TicketMessage::class, 'ticket_message_id');
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    // ── Scopes ────────────────────────────────────────────────────────────────

    public function scopeVerified($query)
    {
        return $query->where('status', 'verified');
    }

    public function scopeOrphaned($query)
    {
        // Uploads stuck in 'pending' for > 10 minutes — safe to purge
        return $query->where('status', 'pending')
            ->where('created_at', '<', now()->subMinutes(10));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Returns the public URL or a signed temporary URL depending on the disk.
     */
    public function url(): string
    {
        return Storage::disk($this->disk)->url($this->storage_path);
    }

    /**
     * Returns true if the file is an image MIME type.
     */
    public function isImage(): bool
    {
        return str_starts_with($this->mime_type, 'image/');
    }

    /**
     * Human-readable file size.
     */
    public function humanSize(): string
    {
        $bytes = $this->size_bytes;
        if ($bytes < 1024) return "{$bytes} B";
        if ($bytes < 1_048_576) return round($bytes / 1024, 1) . ' KB';
        return round($bytes / 1_048_576, 1) . ' MB';
    }

    /**
     * Called when the model is force-deleted — removes the physical file.
     */
    protected static function booted(): void
    {
        static::forceDeleting(function (self $attachment) {
            if (Storage::disk($attachment->disk)->exists($attachment->storage_path)) {
                Storage::disk($attachment->disk)->delete($attachment->storage_path);
            }
        });
    }
}
