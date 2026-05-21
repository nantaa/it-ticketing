<?php

namespace App\Jobs;

use App\Models\Ticket;
use App\Services\WhatsAppService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SendWhatsAppMessageJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public array $backoff = [30, 60, 120];

    public function __construct(
        public int $ticketId,
        public string $phone,
        public string $messageBody,
        public string $messageType = 'text',
    ) {
        $this->onQueue('whatsapp');
    }

    public function handle(WhatsAppService $whatsApp): void
    {
        $success = $whatsApp->sendMessage($this->phone, $this->messageBody);

        if ($success) {
            Log::info('WhatsApp message sent via job', [
                'ticket_id' => $this->ticketId,
                'phone'     => $this->phone,
            ]);
        }
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('SendWhatsAppMessageJob failed permanently', [
            'ticket_id' => $this->ticketId,
            'phone'     => $this->phone,
            'error'     => $exception->getMessage(),
        ]);

        // Log failure to ticket
        \App\Models\TicketLog::create([
            'ticket_id' => $this->ticketId,
            'action'    => 'whatsapp_send_failed',
            'note'      => 'WhatsApp message failed: ' . $exception->getMessage(),
        ]);
    }

    public function uniqueId(): string
    {
        return "wa_send_{$this->ticketId}_{$this->phone}";
    }
}
