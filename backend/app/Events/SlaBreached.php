<?php

namespace App\Events;

use App\Models\Ticket;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class SlaBreached implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public Ticket $ticket,
        public string $breachType,
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('agents')];
    }

    public function broadcastWith(): array
    {
        return [
            'ticket_id'     => $this->ticket->id,
            'ticket_number' => $this->ticket->ticket_number,
            'title'         => $this->ticket->title,
            'breach_type'   => $this->breachType,
            'priority'      => $this->ticket->priority,
        ];
    }

    public function broadcastAs(): string
    {
        return 'sla.breached';
    }
}
