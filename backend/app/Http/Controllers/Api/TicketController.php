<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Services\TicketService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class TicketController extends Controller
{
    public function __construct(private TicketService $ticketService) {}

    /**
     * GET /api/tickets
     */
    public function index(Request $request): JsonResponse
    {
        $query = Ticket::with(['user', 'assignedAgent', 'category', 'department'])
            ->withCount('messages');

        // Filters
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('priority')) {
            $query->where('priority', $request->priority);
        }
        if ($request->filled('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('title', 'LIKE', '%' . $request->search . '%')
                  ->orWhere('ticket_number', 'LIKE', '%' . $request->search . '%')
                  ->orWhere('description', 'LIKE', '%' . $request->search . '%');
            });
        }
        if ($request->filled('assigned_agent_id')) {
            $query->where('assigned_agent_id', $request->assigned_agent_id);
        }

        // Role-based filter: regular users only see their own tickets
        if ($request->user()->role === 'user') {
            $query->where('user_id', $request->user()->id);
        }

        $tickets = $query->latest()->paginate($request->get('per_page', 20));

        return response()->json($tickets);
    }

    /**
     * POST /api/tickets
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title'         => 'required|string|max:255',
            'description'   => 'required|string',
            'category_id'   => 'nullable|exists:categories,id',
            'priority'      => 'nullable|in:low,medium,high,critical',
            'department_id' => 'nullable|exists:departments,id',
        ]);

        $ticket = $this->ticketService->createTicket($data, $request->user()->id);

        return response()->json($ticket, 201);
    }

    /**
     * GET /api/tickets/{ticket}
     */
    public function show(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('view', $ticket);

        return response()->json(
            $ticket->load(['user', 'assignedAgent', 'category', 'department', 'logs.actor'])
        );
    }

    /**
     * PUT /api/tickets/{ticket}
     */
    public function update(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('update', $ticket);

        $data = $request->validate([
            'title'         => 'sometimes|string|max:255',
            'description'   => 'sometimes|string',
            'category_id'   => 'nullable|exists:categories,id',
            'priority'      => 'nullable|in:low,medium,high,critical',
            'department_id' => 'nullable|exists:departments,id',
        ]);

        $ticket->update($data);

        return response()->json($ticket->fresh(['user', 'assignedAgent', 'category']));
    }

    /**
     * DELETE /api/tickets/{ticket}
     */
    public function destroy(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('delete', $ticket);
        $ticket->delete();

        return response()->json(['message' => 'Ticket deleted.']);
    }

    /**
     * POST /api/tickets/{ticket}/assign
     */
    public function assign(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('assign', $ticket);

        $data = $request->validate([
            'agent_id' => 'required|exists:users,id',
        ]);

        $ticket = $this->ticketService->assignAgent($ticket, $data['agent_id'], $request->user()->id);

        return response()->json($ticket);
    }

    /**
     * POST /api/tickets/{ticket}/status
     */
    public function changeStatus(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('update', $ticket);

        $data = $request->validate([
            'status' => 'required|in:open,in_progress,resolved,closed',
        ]);

        $ticket = $this->ticketService->updateStatus($ticket, $data['status'], $request->user()->id);

        return response()->json($ticket);
    }
}
