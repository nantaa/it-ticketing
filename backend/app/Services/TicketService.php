<?php

namespace App\Services;

use App\Models\Ticket;
use App\Models\TicketLog;
use App\Models\User;
use App\Events\TicketCreated;
use App\Events\TicketAssigned;
use App\Events\TicketStatusChanged;
use Illuminate\Support\Facades\DB;

class TicketService
{
    public function __construct(
        private TicketNumberService $ticketNumberService,
        private NotificationService $notificationService,
        private QueueService $queueService,
    ) {}

    /**
     * Create a new ticket and fire events.
     */
    public function createTicket(array $data, int $userId, string $source = 'web'): Ticket
    {
        return DB::transaction(function () use ($data, $userId, $source) {
            $serviceType = $data['service_type'] ?? 'it_support';

            $ticket = Ticket::create([
                'ticket_number'      => $this->ticketNumberService->generate(),
                'title'              => $data['title'],
                'description'        => $data['description'],
                'category_id'        => $data['category_id'] ?? null,
                'service_type'       => $serviceType,
                'priority'           => $data['priority'] ?? 'medium',
                'status'             => 'open',
                'requested_due_date' => $data['requested_due_date'] ?? null,
                'brief_template_id'  => $data['brief_template_id'] ?? null,
                'brief_version'      => $data['brief_version'] ?? null,
                'source'             => $source,
                'user_id'            => $userId,
                'department_id'      => $data['department_id'] ?? null,
                'wa_phone'           => $data['wa_phone'] ?? null,
            ]);

            // Log creation
            TicketLog::create([
                'ticket_id'  => $ticket->id,
                'actor_id'   => $userId,
                'action'     => 'created',
                'to_value'   => 'open',
            ]);

            // Create first message from description
            $ticket->messages()->create([
                'sender_id'   => $userId,
                'sender_type' => 'user',
                'body'        => $data['description'],
                'is_internal' => false,
                'source'      => $source,
            ]);

            $this->queueService->recompute($serviceType);

            event(new TicketCreated($ticket));

            return $ticket->fresh(['user', 'category', 'department']);
        });
    }

    /**
     * Update ticket status.
     */
    public function updateStatus(Ticket $ticket, string $newStatus, int $actorId): Ticket
    {
        $oldStatus = $ticket->status;

        if ($oldStatus === $newStatus) {
            return $ticket;
        }

        $updates = ['status' => $newStatus];

        if ($newStatus === 'resolved') {
            $updates['resolved_at'] = now();
        } elseif ($newStatus === 'closed') {
            $updates['closed_at'] = now();
        } elseif ($newStatus === 'in_progress' && ! $ticket->started_at) {
            $updates['started_at'] = now();
        }

        $ticket->update($updates);

        TicketLog::create([
            'ticket_id'  => $ticket->id,
            'actor_id'   => $actorId,
            'action'     => 'status_changed',
            'from_value' => $oldStatus,
            'to_value'   => $newStatus,
        ]);

        $this->queueService->recompute($ticket->service_type ?? 'it_support');

        event(new TicketStatusChanged($ticket, $oldStatus, $newStatus));

        return $ticket->fresh();
    }

    /**
     * Assign ticket to an agent.
     */
    public function assignAgent(Ticket $ticket, int $agentId, int $actorId): Ticket
    {
        $oldAgentId = $ticket->assigned_agent_id;

        $ticket->update([
            'assigned_agent_id' => $agentId,
            'status'            => $ticket->status === 'open' ? 'in_progress' : $ticket->status,
        ]);

        TicketLog::create([
            'ticket_id'  => $ticket->id,
            'actor_id'   => $actorId,
            'action'     => 'assigned',
            'from_value' => $oldAgentId ? (string) $oldAgentId : null,
            'to_value'   => (string) $agentId,
        ]);

        event(new TicketAssigned($ticket));

        return $ticket->fresh(['assignedAgent']);
    }

    /**
     * Close a resolved ticket.
     */
    public function closeTicket(Ticket $ticket, int $actorId): Ticket
    {
        return $this->updateStatus($ticket, 'closed', $actorId);
    }
}
