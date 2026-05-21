<?php

namespace App\Jobs;

use App\Models\Ticket;
use App\Services\SlaService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class CheckSlaBreachJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct()
    {
        $this->onQueue('sla');
    }

    public function handle(SlaService $slaService): void
    {
        $tickets = Ticket::whereIn('status', ['open', 'in_progress'])
            ->with(['category'])
            ->get();

        $count = 0;
        foreach ($tickets as $ticket) {
            $slaService->evaluateSla($ticket);
            $count++;
        }

        Log::info("CheckSlaBreachJob completed — checked {$count} tickets");
    }
}
