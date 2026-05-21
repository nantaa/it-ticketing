<?php

namespace App\Exports;

use App\Models\Ticket;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class TicketsExport implements FromCollection, WithHeadings, WithMapping
{
    public function collection()
    {
        return Ticket::with(['user', 'agent', 'category'])->get();
    }

    public function headings(): array
    {
        return [
            'Ticket ID',
            'Subject',
            'Status',
            'Priority',
            'Category',
            'Requester',
            'Agent',
            'Created At',
            'Resolved At',
        ];
    }

    public function map($ticket): array
    {
        return [
            $ticket->id,
            $ticket->title,
            $ticket->status,
            $ticket->priority,
            $ticket->category->name ?? 'N/A',
            $ticket->user->name ?? 'N/A',
            $ticket->agent->name ?? 'Unassigned',
            $ticket->created_at->format('Y-m-d H:i:s'),
            $ticket->resolved_at ? $ticket->resolved_at->format('Y-m-d H:i:s') : 'N/A',
        ];
    }
}
