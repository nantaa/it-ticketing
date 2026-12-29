<?php

namespace App\Services;

use App\Models\Ticket;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class QueueService
{
    public const ACTIVE_STATUSES = ['open', 'queued', 'in_progress', 'in_review'];

    private const PRIORITY_RANK = [
        'critical' => 1,
        'high'     => 2,
        'medium'   => 3,
        'low'      => 4,
    ];

    /**
     * Recompute queue_number and ETA timestamps for one service_type queue.
     */
    public function recompute(string $serviceType): void
    {
        // Clear queue_number for inactive tickets (waiting_info, resolved, closed)
        Ticket::where('service_type', $serviceType)
            ->whereNotIn('status', self::ACTIVE_STATUSES)
            ->whereNotNull('queue_number')
            ->update([
                'queue_number'            => null,
                'estimated_start_at'      => null,
                'estimated_completion_at' => null,
            ]);

        $active = Ticket::with('category')
            ->where('service_type', $serviceType)
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->get()
            ->sortBy(function (Ticket $ticket) {
                $rank = self::PRIORITY_RANK[$ticket->priority] ?? 5;
                $ts = $ticket->created_at ? $ticket->created_at->timestamp : 0;

                return sprintf('%d-%012d-%010d', $rank, $ts, $ticket->id);
            })
            ->values();

        $cursor = Carbon::now();

        foreach ($active as $index => $ticket) {
            $hours = $ticket->category?->estimated_turnaround_hours ?? 24;
            $startAt = $ticket->started_at ? $ticket->started_at->copy() : $cursor->copy();
            $completionAt = $startAt->copy()->addHours($hours);

            $ticket->updateQuietly([
                'queue_number'            => $index + 1,
                'estimated_start_at'      => $startAt,
                'estimated_completion_at' => $completionAt,
            ]);

            $cursor = $completionAt->copy();
        }
    }

    /**
     * Return anonymized transparent queue list for authenticated employees.
     * Excludes private descriptions, brief answers, and requester personal details.
     */
    public function publicQueue(string $serviceType): Collection
    {
        $this->recompute($serviceType);

        return Ticket::with('category:id,name,service_type,estimated_turnaround_hours')
            ->where('service_type', $serviceType)
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->orderBy('queue_number')
            ->get()
            ->map(fn (Ticket $ticket) => [
                'id'                      => $ticket->id,
                'ticket_number'           => $ticket->ticket_number,
                'service_type'            => $ticket->service_type,
                'category'                => $ticket->category?->name,
                'priority'                => $ticket->priority,
                'status'                  => $ticket->status,
                'queue_number'            => $ticket->queue_number,
                'tickets_ahead'           => max(0, ((int) $ticket->queue_number) - 1),
                'requested_due_date'      => $ticket->requested_due_date?->toDateString(),
                'estimated_start_at'      => $ticket->estimated_start_at?->toIso8601String(),
                'estimated_completion_at' => $ticket->estimated_completion_at?->toIso8601String(),
                'created_at'              => $ticket->created_at?->toIso8601String(),
            ]);
    }
}

