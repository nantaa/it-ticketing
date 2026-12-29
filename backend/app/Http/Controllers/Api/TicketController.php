<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BriefTemplate;
use App\Models\Ticket;
use App\Models\TicketAttachment;
use App\Models\TicketBrief;
use App\Models\TicketLog;
use App\Services\BriefSchemaValidator;
use App\Services\QueueService;
use App\Services\TicketService;
use App\Services\TrainingFlyerService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TicketController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private TicketService $ticketService,
        private QueueService $queueService,
        private BriefSchemaValidator $briefValidator,
        private TrainingFlyerService $trainingFlyerService,
    ) {}

    /**
     * GET /api/tickets
     */
    public function index(Request $request): JsonResponse
    {
        $query = Ticket::with(['user', 'assignedAgent', 'category', 'department', 'brief'])
            ->withCount('messages');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('priority')) {
            $query->where('priority', $request->priority);
        }
        if ($request->filled('service_type')) {
            $query->where('service_type', $request->service_type);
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
        // Support multipart JSON string for answers when uploading files
        $rawAnswers = $request->input('answers', []);
        if (is_string($rawAnswers)) {
            $decoded = json_decode($rawAnswers, true);
            $rawAnswers = is_array($decoded) ? $decoded : [];
            $request->merge(['answers' => $rawAnswers]);
        }

        $request->validate([
            'client_logo' => 'nullable|image|mimes:png,jpg,jpeg|max:5120',
            'main_photo'  => 'nullable|image|mimes:png,jpg,jpeg|max:5120',
        ]);

        $warnings = [];
        $template = null;
        $briefPayload = null;
        $variant = $request->input('variant');

        if ($request->filled('brief_template_slug')) {
            $template = BriefTemplate::where('slug', $request->string('brief_template_slug'))
                ->where('is_active', true)
                ->firstOrFail();

            if ($template->slug === 'training_special') {
                $processed = $this->trainingFlyerService->process($rawAnswers, $request->user(), $request);
                $warnings = $processed['warnings'];
                $ticketData = [
                    'title'              => $processed['title'],
                    'description'        => $processed['summary_text'],
                    'service_type'       => $request->input('service_type', $template->service_type),
                    'category_id'        => $request->input('category_id'),
                    'priority'           => $request->input('priority', 'medium'),
                    'department_id'      => $request->input('department_id'),
                    'requested_due_date' => $processed['due_date'],
                    'brief_template_id'  => $template->id,
                    'brief_version'      => $template->version,
                ];
                $briefPayload = [
                    'answers_json' => $processed['answers_json'],
                    'summary_text' => $processed['summary_text'],
                ];
            } else {
                $cleanAnswers = $this->briefValidator->validate($template, $rawAnswers, $variant);
                $summary = $this->briefValidator->buildSummary($template, $cleanAnswers, $variant);
                $ticketData = [
                    'title'              => $request->input('title') ?: "Brief: {$template->name}",
                    'description'        => $request->input('description') ?: $summary,
                    'service_type'       => $request->input('service_type', $template->service_type),
                    'category_id'        => $request->input('category_id'),
                    'priority'           => $request->input('priority', 'medium'),
                    'department_id'      => $request->input('department_id'),
                    'requested_due_date' => $request->input('requested_due_date'),
                    'brief_template_id'  => $template->id,
                    'brief_version'      => $template->version,
                ];
                $briefPayload = [
                    'answers_json' => $cleanAnswers,
                    'summary_text' => $summary,
                ];
            }
        } else {
            $ticketData = $request->validate([
                'title'              => 'required|string|max:255',
                'description'        => 'required|string',
                'service_type'       => 'nullable|in:design,it_support',
                'category_id'        => 'nullable|exists:categories,id',
                'priority'           => 'nullable|in:low,medium,high,critical',
                'department_id'      => 'nullable|exists:departments,id',
                'requested_due_date' => 'nullable|date',
            ]);
        }

        $ticket = $this->ticketService->createTicket($ticketData, $request->user()->id);

        if ($template && $briefPayload) {
            TicketBrief::create([
                'ticket_id'         => $ticket->id,
                'brief_template_id' => $template->id,
                'template_version'  => $template->version,
                'variant'           => $variant,
                'answers_json'      => $briefPayload['answers_json'],
                'summary_text'      => $briefPayload['summary_text'],
            ]);
        }

        foreach (['client_logo', 'main_photo'] as $fileKey) {
            if ($request->hasFile($fileKey)) {
                $file = $request->file($fileKey);
                $path = $file->store("tickets/{$ticket->id}", 'local');
                TicketAttachment::create([
                    'ticket_id'     => $ticket->id,
                    'uploaded_by'   => $request->user()->id,
                    'original_name' => $file->getClientOriginalName(),
                    'stored_name'   => basename($path),
                    'storage_path'  => $path,
                    'disk'          => 'local',
                    'mime_type'     => $file->getMimeType() ?: 'image/png',
                    'extension'     => $file->getClientOriginalExtension(),
                    'size_bytes'    => $file->getSize(),
                    'checksum'      => hash_file('sha256', $file->getRealPath()),
                    'status'        => 'verified',
                ]);
            }
        }

        $response = $ticket->fresh(['user', 'category', 'department', 'brief'])->toArray();
        if (! empty($warnings)) {
            $response['warnings'] = $warnings;
        }

        return response()->json($response, 201);
    }

    /**
     * GET /api/tickets/{ticket}
     */
    public function show(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('view', $ticket);

        return response()->json(
            $ticket->load(['user', 'assignedAgent', 'category', 'department', 'brief', 'logs.actor'])
        );
    }

    /**
     * GET /api/tickets/{ticket}/brief
     */
    public function brief(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('view', $ticket);

        $brief = $ticket->brief()->with('template')->firstOrFail();

        return response()->json($brief);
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
        $this->queueService->recompute($ticket->service_type ?? 'it_support');

        return response()->json($ticket->fresh(['user', 'assignedAgent', 'category']));
    }

    /**
     * DELETE /api/tickets/{ticket}
     */
    public function destroy(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('delete', $ticket);
        $serviceType = $ticket->service_type ?? 'it_support';
        $ticket->delete();
        $this->queueService->recompute($serviceType);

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
            'status' => 'required|in:open,queued,in_progress,waiting_info,in_review,resolved,closed',
        ]);

        $ticket = $this->ticketService->updateStatus($ticket, $data['status'], $request->user()->id);

        return response()->json($ticket);
    }

    /**
     * POST /api/tickets/{ticket}/reorder
     */
    public function reorder(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorize('update', $ticket);

        $data = $request->validate([
            'priority' => 'required|in:low,medium,high,critical',
            'reason'   => 'required|string|min:5|max:500',
        ]);

        $oldPriority = $ticket->priority;

        $ticket->update([
            'priority'                 => $data['priority'],
            'priority_override_reason' => $data['reason'],
        ]);

        TicketLog::create([
            'ticket_id'  => $ticket->id,
            'actor_id'   => $request->user()->id,
            'action'     => 'priority_override',
            'from_value' => $oldPriority,
            'to_value'   => $data['priority'],
            'note'       => $data['reason'],
        ]);

        $this->queueService->recompute($ticket->service_type ?? 'it_support');

        return response()->json($ticket->fresh());
    }
}
