<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\TicketMessage;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Events\TicketMessageAdded;

class TicketMessageController extends Controller
{
    /**
     * GET /api/tickets/{ticket}/messages
     */
    public function index(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('view', $ticket);

        $query = $ticket->messages()->with('sender');

        // Agents see all messages; users only see public ones
        if ($request->user()->role === 'user') {
            $query->where('is_internal', false);
        }

        // Polling support: after={lastId}
        if ($request->filled('after')) {
            $query->where('id', '>', $request->after);
        }

        return response()->json($query->orderBy('created_at')->get());
    }

    /**
     * POST /api/tickets/{ticket}/messages
     */
    public function store(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('addMessage', $ticket);

        $data = $request->validate([
            'body'        => 'required|string',
            'is_internal' => 'nullable|boolean',
        ]);

        $user        = $request->user();
        $isInternal  = ($data['is_internal'] ?? false) && $user->isAgent();

        $message = $ticket->messages()->create([
            'sender_id'   => $user->id,
            'sender_type' => $user->isAgent() ? 'agent' : 'user',
            'body'        => strip_tags($data['body']),
            'is_internal' => $isInternal,
            'source'      => 'web',
        ]);

        // If agent replied via web and ticket has wa_phone → send via WA
        if (! $isInternal && $user->isAgent() && $ticket->wa_phone) {
            \App\Jobs\SendWhatsAppMessageJob::dispatch(
                $ticket->id,
                $ticket->wa_phone,
                "Reply from IT Support on ticket #{$ticket->ticket_number}:\n\n{$data['body']}"
            );
        }

        broadcast(new TicketMessageAdded($ticket, $message))->toOthers();

        return response()->json($message->load('sender'), 201);
    }
}
