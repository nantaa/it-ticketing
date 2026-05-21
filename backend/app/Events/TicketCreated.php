<?php

namespace App\Events;

use App\Models\Ticket;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TicketCreated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Ticket $ticket) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('agents')];
    }

    public function broadcastWith(): array
    {
        return [
            'ticket' => [
                'id'            => $this->ticket->id,
                'ticket_number' => $this->ticket->ticket_number,
                'title'         => $this->ticket->title,
                'priority'      => $this->ticket->priority,
                'status'        => $this->ticket->status,
                'source'        => $this->ticket->source,
                'created_at'    => $this->ticket->created_at,
            ],
        ];
    }

    public function broadcastAs(): string
    {
        return 'ticket.created';
    }
}
