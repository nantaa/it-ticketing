<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Maatwebsite\Excel\Facades\Excel;
use Barryvdh\DomPDF\Facade\Pdf;
use App\Exports\TicketsExport;

class AdminReportController extends Controller
{
    /**
     * GET /api/admin/reports/summary
     */
    public function summary(Request $request): JsonResponse
    {
        $totalTickets   = Ticket::count();
        $openTickets    = Ticket::where('status', 'open')->count();
        $inProgress     = Ticket::where('status', 'in_progress')->count();
        $resolvedToday  = Ticket::where('status', 'resolved')
            ->whereDate('resolved_at', today())->count();

        $avgResolution = Ticket::whereNotNull('resolved_at')
            ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, created_at, resolved_at)) as avg_minutes')
            ->value('avg_minutes');

        $slaBreaches   = \App\Models\SlaBreache::count();

        $byPriority = Ticket::selectRaw('priority, COUNT(*) as count')
            ->groupBy('priority')
            ->pluck('count', 'priority');

        $byStatus = Ticket::selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status');

        return response()->json([
            'total_tickets'        => $totalTickets,
            'open_tickets'         => $openTickets,
            'in_progress_tickets'  => $inProgress,
            'resolved_today'       => $resolvedToday,
            'avg_resolution_hours' => $avgResolution ? round($avgResolution / 60, 1) : 0,
            'sla_breaches'         => $slaBreaches,
            'tickets_by_priority'  => $byPriority,
            'tickets_by_status'    => $byStatus,
        ]);
    }

    /**
     * GET /api/health
     */
    public function health(): JsonResponse
    {
        $dbOk = true;
        try { \DB::select('SELECT 1'); } catch (\Throwable) { $dbOk = false; }

        return response()->json([
            'status'     => $dbOk ? 'ok' : 'degraded',
            'database'   => $dbOk ? 'connected' : 'error',
            'timestamp'  => now()->toIso8601String(),
        ]);
    }

    /**
     * GET /api/admin/reports/export-excel
     */
    public function exportExcel()
    {
        return Excel::download(new TicketsExport, 'tickets_report.xlsx');
    }

    /**
     * GET /api/admin/reports/export-pdf
     */
    public function exportPdf()
    {
        $tickets = Ticket::with(['user', 'agent', 'category'])->get();
        $pdf = Pdf::loadView('exports.tickets', compact('tickets'));
        return $pdf->download('tickets_report.pdf');
    }
}
