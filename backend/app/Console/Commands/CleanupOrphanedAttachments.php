<?php

namespace App\Console\Commands;

use App\Services\AttachmentService;
use Illuminate\Console\Command;

class CleanupOrphanedAttachments extends Command
{
    protected $signature   = 'attachments:cleanup {--minutes=10 : Purge pending uploads older than N minutes}';
    protected $description = 'Remove orphaned attachment records and their physical files';

    public function handle(AttachmentService $service): int
    {
        $minutes = (int) $this->option('minutes');
        $this->info("Scanning for attachment uploads stuck in 'pending' for > {$minutes} minutes...");

        $count = $service->purgeOrphans($minutes);

        $this->info("✓ Cleaned up {$count} orphaned attachment(s).");

        return self::SUCCESS;
    }
}
