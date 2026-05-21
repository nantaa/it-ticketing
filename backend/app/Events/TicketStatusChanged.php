<?php

namespace App\Events;

use App\Models\Ticket;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TicketStatusChanged implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public Ticket $ticket,
        public string $oldStatus,
        public string $newStatus,
    ) {}

    public function broadcastOn(): array
    {
        $channels = [new PrivateChannel("ticket.{$this->ticket->id}")];

        if ($this->ticket->user_id) {
            $channels[] = new PrivateChannel("user.{$this->ticket->user_id}");
        }

        return $channels;
    }

    public function broadcastWith(): array
    {
        return [
            'ticket_id'  => $this->ticket->id,
            'old_status' => $this->oldStatus,
            'new_status' => $this->newStatus,
        ];
    }

    public function broadcastAs(): string
    {
        return 'ticket.status_changed';
    }
}
