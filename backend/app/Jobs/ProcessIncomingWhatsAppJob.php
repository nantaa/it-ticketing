<?php

namespace App\Jobs;

use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\WaContact;
use App\Models\User;
use App\Services\WhatsAppService;
use App\Services\TicketService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class ProcessIncomingWhatsAppJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(public array $payload)
    {
        $this->onQueue('whatsapp');
    }

    public function handle(WhatsAppService $waService, TicketService $ticketService): void
    {
        $parsed = $waService->parseIncoming($this->payload);

        if (! $parsed) {
            Log::warning('ProcessIncomingWhatsAppJob: could not parse payload');
            return;
        }

        ['phone' => $phone, 'msgId' => $msgId, 'body' => $body] = $parsed;

        // ── Deduplication check ──────────────────────────────────────
        if (TicketMessage::where('wa_message_id', $msgId)->exists()) {
            Log::info('WA message already processed', ['wa_message_id' => $msgId]);
            return;
        }

        // ── Map contact ───────────────────────────────────────────────
        $contactData = $this->payload['entry'][0]['changes'][0]['value']['contacts'][0] ?? [];
        $contact = $waService->mapContact($phone, [
            'name' => $contactData['profile']['name'] ?? null,
        ]);

        // ── Spam guard: max 5 open tickets per phone per day ──────────
        $openCount = Ticket::where('wa_phone', $phone)
            ->where('status', 'open')
            ->whereDate('created_at', today())
            ->count();

        if ($openCount >= 5) {
            $waService->sendMessage($phone, 'Anda telah memiliki banyak tiket yang sedang terbuka. Mohon tunggu balasan dari tim IT kami.');
            return;
        }

        DB::transaction(function () use ($phone, $msgId, $body, $contact, $ticketService, $waService) {
            // ── Check for existing open ticket from same phone ────────
            $existingTicket = Ticket::where('wa_phone', $phone)
                ->where('status', 'open')
                ->latest()
                ->first();

            if ($existingTicket) {
                // Append as new message to existing ticket
                $existingTicket->messages()->create([
                    'sender_id'     => $contact->user_id,
                    'sender_type'   => 'user',
                    'body'          => $body,
                    'is_internal'   => false,
                    'source'        => 'whatsapp',
                    'wa_message_id' => $msgId,
                ]);

                Log::info('WA message appended to existing ticket', ['ticket_id' => $existingTicket->id]);
                return;
            }

            // ── Create new ticket ────────────────────────────────────
            $userId = $contact->user_id ?? $this->getOrCreateGuestUser($phone);

            $ticket = $ticketService->createTicket([
                'title'       => mb_substr($body, 0, 80),
                'description' => $body,
                'priority'    => 'medium',
                'wa_phone'    => $phone,
            ], $userId, 'whatsapp');

            // Update first message wa_message_id
            $ticket->messages()->latest()->first()?->update(['wa_message_id' => $msgId]);

            // Send confirmation
            $waService->sendTicketConfirmation($ticket);

            Log::info('New WA ticket created', ['ticket_id' => $ticket->id, 'phone' => $phone]);
        });
    }

    private function getOrCreateGuestUser(string $phone): int
    {
        $user = User::where('phone', $phone)->first();

        if (! $user) {
            $user = User::create([
                'name'     => 'WA User ' . substr($phone, -4),
                'email'    => $phone . '@wa.helpdesk.local',
                'password' => Hash::make(str()->random(16)),
                'phone'    => $phone,
                'role'     => 'user',
            ]);
        }

        return $user->id;
    }

    public function failed(\Throwable $exception): void
    {
        Log::error('ProcessIncomingWhatsAppJob failed', [
            'error'   => $exception->getMessage(),
            'payload' => $this->payload,
        ]);
    }
}
