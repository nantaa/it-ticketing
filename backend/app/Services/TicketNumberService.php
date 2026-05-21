<?php

namespace App\Services;

use Illuminate\Support\Carbon;

class TicketNumberService
{
    /**
     * Generate a unique ticket number: TKT-YYYYMMDD-XXXX
     */
    public function generate(): string
    {
        return \Illuminate\Support\Facades\DB::transaction(function () {
            $prefix = 'TKT-' . now()->format('Ymd') . '-';

            // Pessimistic lock prevents duplicate sequence numbers under concurrent requests
            $last = \App\Models\Ticket::where('ticket_number', 'LIKE', $prefix . '%')
                ->orderByDesc('ticket_number')
                ->lockForUpdate()
                ->value('ticket_number');

            if ($last) {
                $seq = (int) substr($last, -4) + 1;
            } else {
                $seq = 1;
            }

            return $prefix . str_pad($seq, 4, '0', STR_PAD_LEFT);
        });
    }
}
