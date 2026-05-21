<?php

namespace App\Services;

use App\Models\Ticket;
use App\Models\SlaRule;
use App\Models\SlaBreache;
use App\Events\SlaBreached;

class SlaService
{
    /**
     * Get the SLA deadline (datetime) for a ticket.
     * Based on resolution_time_minutes from the matching SLA rule.
     */
    public function getDeadline(Ticket $ticket): ?\Carbon\Carbon
    {
        $rule = SlaRule::where('priority', $ticket->priority)
            ->where('is_active', true)
            ->first();

        if (! $rule) {
            return null;
        }

        return $ticket->created_at->copy()->addMinutes($rule->resolution_time_minutes);
    }

    /**
     * Evaluate SLA for a ticket — create breach record if needed.
     */
    public function evaluateSla(Ticket $ticket): void
    {
        if (! $ticket->isOpen()) {
            return;
        }

        $rule = SlaRule::where('priority', $ticket->priority)
            ->where('is_active', true)
            ->first();

        if (! $rule) {
            return;
        }

        $this->checkBreach($ticket, $rule, 'response');
        $this->checkBreach($ticket, $rule, 'resolution');
    }

    /**
     * Check and record a specific breach type.
     */
    public function checkBreach(Ticket $ticket, SlaRule $rule, string $type): void
    {
        $minutes = $type === 'response'
            ? $rule->response_time_minutes
            : $rule->resolution_time_minutes;

        $deadline = $ticket->created_at->copy()->addMinutes($minutes);

        if (now()->greaterThan($deadline)) {
            $breach = SlaBreache::firstOrCreate(
                ['ticket_id' => $ticket->id, 'rule_id' => $rule->id, 'breach_type' => $type],
                ['breached_at' => $deadline]
            );

            if ($breach->wasRecentlyCreated) {
                event(new SlaBreached($ticket, $type));
            }
        }
    }

    /**
     * Called by CheckSlaBreachJob — scans all open tickets.
     */
    public function dispatchBreachAlert(Ticket $ticket, string $type): void
    {
        event(new SlaBreached($ticket, $type));
    }
}
