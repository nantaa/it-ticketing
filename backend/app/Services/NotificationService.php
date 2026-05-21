<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\Ticket;
use App\Models\User;
use App\Jobs\SendNotificationJob;

class NotificationService
{
    /**
     * Notify all agents about a new ticket.
     */
    public function notifyAgents(Ticket $ticket, string $type = 'ticket_created'): void
    {
        $agents = User::agents()->get();

        foreach ($agents as $agent) {
            SendNotificationJob::dispatch(
                userId: $agent->id,
                type: $type,
                title: 'New Ticket: ' . $ticket->title,
                body: "Ticket #{$ticket->ticket_number} has been created.",
                data: ['ticket_id' => $ticket->id]
            );
        }
    }

    /**
     * Notify the assigned agent.
     */
    public function notifyAssignment(Ticket $ticket): void
    {
        if (! $ticket->assigned_agent_id) {
            return;
        }

        SendNotificationJob::dispatch(
            userId: $ticket->assigned_agent_id,
            type: 'ticket_assigned',
            title: 'Ticket Assigned to You',
            body: "Ticket #{$ticket->ticket_number}: {$ticket->title} has been assigned to you.",
            data: ['ticket_id' => $ticket->id]
        );
    }

    /**
     * Notify the ticket submitter of a status change.
     */
    public function notifyStatusChange(Ticket $ticket, string $oldStatus, string $newStatus): void
    {
        SendNotificationJob::dispatch(
            userId: $ticket->user_id,
            type: 'status_changed',
            title: 'Ticket Status Updated',
            body: "Your ticket #{$ticket->ticket_number} status changed from {$oldStatus} to {$newStatus}.",
            data: ['ticket_id' => $ticket->id, 'status' => $newStatus]
        );
    }

    /**
     * Notify agents of an SLA breach.
     */
    public function notifySla(Ticket $ticket, string $breachType): void
    {
        $agents = User::agents()->get();

        foreach ($agents as $agent) {
            SendNotificationJob::dispatch(
                userId: $agent->id,
                type: 'sla_breach',
                title: '⚠️ SLA Breach Warning',
                body: "Ticket #{$ticket->ticket_number} has breached its {$breachType} SLA.",
                data: ['ticket_id' => $ticket->id, 'breach_type' => $breachType]
            );
        }
    }

    /**
     * Notify agents of new WhatsApp ticket.
     */
    public function notifyNewWaTicket(Ticket $ticket): void
    {
        $this->notifyAgents($ticket, 'new_wa_ticket');
    }
}
