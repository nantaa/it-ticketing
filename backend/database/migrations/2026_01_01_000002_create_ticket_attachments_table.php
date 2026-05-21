<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ticket_attachments', function (Blueprint $table) {
            $table->id();

            // Ticket link — cascade delete so files are tracked when ticket is removed
            $table->foreignId('ticket_id')->constrained('tickets')->cascadeOnDelete();

            // Message link (nullable — attachment may belong to initial ticket body or a reply)
            $table->foreignId('ticket_message_id')->nullable()->constrained('ticket_messages')->nullOnDelete();

            // Uploader
            $table->foreignId('uploaded_by')->constrained('users')->cascadeOnDelete();

            // Original filename as provided by the user (display only)
            $table->string('original_name');

            // The stored filename on disk (UUID-based, prevents collisions & path traversal)
            $table->string('stored_name')->unique();

            // Full relative path from storage root: attachments/2026/04/ticket_42/uuid.pdf
            $table->string('storage_path');

            // Disk name (local | s3 | etc.) — makes the column the single source of truth
            $table->string('disk', 20)->default('local');

            // MIME type as detected by finfo (NOT the browser-supplied Content-Type)
            $table->string('mime_type', 100);

            // Extension (lowercase), derived from MIME — safe for display
            $table->string('extension', 20);

            // File size in bytes
            $table->unsignedBigInteger('size_bytes');

            // SHA-256 checksum of stored bytes — used to detect corruption / de-duplicate
            $table->char('checksum', 64);

            // Upload state machine: 'pending' → 'stored' → 'verified' | 'failed'
            // Allows cleanup jobs to find orphaned uploads
            $table->enum('status', ['pending', 'stored', 'verified', 'failed'])->default('pending');

            // Human-readable error if status = failed
            $table->string('failure_reason')->nullable();

            // Soft delete so we keep audit trail — actual file is purged by a scheduled job
            $table->softDeletes();

            $table->timestamps();

            // Indexes for common queries
            $table->index(['ticket_id', 'status']);
            $table->index(['ticket_id', 'ticket_message_id']);
            $table->index(['uploaded_by']);
            $table->index(['status', 'created_at']); // for orphan cleanup job
            $table->index('checksum');                // for deduplication queries
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ticket_attachments');
    }
};
