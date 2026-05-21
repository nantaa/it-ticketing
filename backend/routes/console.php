<?php

use App\Jobs\CheckSlaBreachJob;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// ── Scheduled Jobs ─────────────────────────────────────────────────────────────

// Check SLA breaches every 5 minutes
Schedule::job(new CheckSlaBreachJob)->everyFiveMinutes();

// Prune old notifications (older than 30 days) every day at midnight
Schedule::command('model:prune', ['--model' => \App\Models\Notification::class])
    ->daily()
    ->at('00:00');

// Purge orphaned attachment uploads (stuck in 'pending' > 10 minutes) every 30 minutes
Schedule::command('attachments:cleanup')->everyThirtyMinutes();

// Example: Artisan commands
Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
