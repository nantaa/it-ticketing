<?php

namespace App\Events;

use App\Models\Ticket;
use App\Models\TicketMessage;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TicketMessageAdded implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public Ticket $ticket,
        public TicketMessage $message,
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel("ticket.{$this->ticket->id}")];
    }

    public function broadcastWith(): array
    {
        return [
            'message' => [
                'id'          => $this->message->id,
                'sender_id'   => $this->message->sender_id,
                'sender_type' => $this->message->sender_type,
                'body'        => $this->message->body,
                'is_internal' => $this->message->is_internal,
                'source'      => $this->message->source,
                'created_at'  => $this->message->created_at,
                'sender'      => $this->message->sender ? [
                    'id'   => $this->message->sender->id,
                    'name' => $this->message->sender->name,
                ] : null,
            ],
        ];
    }

    public function broadcastAs(): string
    {
        return 'message.added';
    }
}
