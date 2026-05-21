<?php

namespace App\Services;

use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\WaContact;
use App\Models\User;
use App\Jobs\SendWhatsAppMessageJob;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * WhatsAppService — multi-provider gateway
 *
 * Supports two providers controlled by config('whatsapp.provider'):
 *   - "meta"   : Meta / Facebook Cloud API (free, official)
 *   - "wablas" : WABLAS third-party gateway (easier QR-based setup)
 *
 * All public API methods are provider-agnostic.
 * Internal routing is handled by the private driver methods below.
 */
class WhatsAppService
{
    private string $provider;

    // ── Meta credentials ──────────────────────────────────────────────────────
    private string $metaApiUrl;
    private string $metaPhoneNumberId;
    private string $metaAccessToken;

    // ── WABLAS credentials ────────────────────────────────────────────────────
    private string $wablasApiUrl;
    private string $wablasToken;

    public function __construct()
    {
        $this->provider = config('whatsapp.provider', 'meta');

        // Meta
        $this->metaApiUrl         = config('whatsapp.meta.api_url', 'https://graph.facebook.com/v19.0');
        $this->metaPhoneNumberId  = config('whatsapp.meta.phone_number_id', '');
        $this->metaAccessToken    = config('whatsapp.meta.access_token', '');

        // WABLAS
        $this->wablasApiUrl = config('whatsapp.wablas.api_url', 'https://console.wablas.com/api');
        $this->wablasToken  = config('whatsapp.wablas.token', '');
    }

    // ── Public: provider-agnostic ─────────────────────────────────────────────

    /**
     * Send a plain text WhatsApp message using the configured provider.
     */
    public function sendMessage(string $phone, string $body): bool
    {
        return match ($this->provider) {
            'wablas' => $this->sendViaWablas($phone, $body),
            default  => $this->sendViaMeta($phone, $body),
        };
    }

    /**
     * Send a ticket confirmation message (queued).
     */
    public function sendTicketConfirmation(Ticket $ticket): void
    {
        if (! $ticket->wa_phone) {
            return;
        }

        $body = "✅ Halo! Tiket IT support Anda telah berhasil dibuat.\n\n"
            . "No. Tiket: {$ticket->ticket_number}\n"
            . "Judul: {$ticket->title}\n"
            . "Prioritas: {$ticket->priority}\n\n"
            . "Tim IT kami akan segera menangani permintaan Anda. Terima kasih!";

        SendWhatsAppMessageJob::dispatch($ticket->id, $ticket->wa_phone, $body)
            ->onQueue(config('whatsapp.queue', 'whatsapp'));
    }

    /**
     * Parse an incoming webhook payload.
     * Returns a normalised array regardless of which provider sent it.
     *
     * @return array{phone: string, msgId: string, body: string, type: string}|null
     */
    public function parseIncoming(array $payload): ?array
    {
        return match ($this->provider) {
            'wablas' => $this->parseWablasPayload($payload),
            default  => $this->parseMetaPayload($payload),
        };
    }

    /**
     * Verify incoming webhook signature.
     * Returns true if the request is authentic, false if it should be rejected.
     */
    public function verifySignature(string $rawBody, string $signature): bool
    {
        return match ($this->provider) {
            'wablas' => $this->verifyWablasSignature($rawBody, $signature),
            default  => $this->verifyMetaSignature($rawBody, $signature),
        };
    }

    /**
     * Look up or create a WaContact record.
     */
    public function mapContact(string $phone, array $contactData = []): WaContact
    {
        return WaContact::updateOrCreate(
            ['phone' => $phone],
            [
                'display_name'        => $contactData['name'] ?? null,
                'last_interaction_at' => now(),
            ]
        );
    }

    /**
     * Returns the currently active provider name.
     */
    public function getProvider(): string
    {
        return $this->provider;
    }

    // =========================================================================
    // META (Facebook Cloud API)
    // =========================================================================

    private function sendViaMeta(string $phone, string $body): bool
    {
        if (empty($this->metaPhoneNumberId) || empty($this->metaAccessToken)) {
            Log::warning('Meta WhatsApp not configured — skipping send', ['phone' => $phone]);
            return false;
        }

        $response = Http::withToken($this->metaAccessToken)
            ->post("{$this->metaApiUrl}/{$this->metaPhoneNumberId}/messages", [
                'messaging_product' => 'whatsapp',
                'recipient_type'    => 'individual',
                'to'                => $phone,
                'type'              => 'text',
                'text'              => ['preview_url' => false, 'body' => $body],
            ]);

        if ($response->failed()) {
            Log::error('[Meta WA] Send failed', [
                'phone'  => $phone,
                'status' => $response->status(),
                'body'   => $response->body(),
            ]);
            return false;
        }

        Log::info('[Meta WA] Message sent', ['phone' => $phone]);
        return true;
    }

    private function parseMetaPayload(array $payload): ?array
    {
        try {
            $entry   = $payload['entry'][0]   ?? null;
            $changes = $entry['changes'][0]   ?? null;
            $value   = $changes['value']      ?? null;
            $message = $value['messages'][0]  ?? null;

            if (! $message) {
                return null;
            }

            $phone = $message['from'];
            $msgId = $message['id'];
            $type  = $message['type'];
            $body  = match ($type) {
                'text'     => $message['text']['body']                               ?? '',
                'image'    => '[Image received]',
                'document' => '[Document: ' . ($message['document']['filename'] ?? 'file') . ']',
                'audio'    => '[Voice message received]',
                default    => '[Unsupported message type: ' . $type . ']',
            };

            return compact('phone', 'msgId', 'body', 'type');
        } catch (\Throwable $e) {
            Log::error('[Meta WA] Payload parse error', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Meta uses HMAC-SHA256 of the raw body signed with the app secret.
     * Header: X-Hub-Signature-256: sha256=<hex>
     */
    private function verifyMetaSignature(string $rawBody, string $signature): bool
    {
        $secret   = config('whatsapp.meta.webhook_secret', '');
        if (empty($secret)) {
            Log::warning('[Meta WA] Webhook secret not configured — signature check skipped');
            return true; // allow but warn
        }
        $expected = 'sha256=' . hash_hmac('sha256', $rawBody, $secret);
        return hash_equals($expected, $signature);
    }

    // =========================================================================
    // WABLAS Gateway API
    // =========================================================================
    // NOTE: WABLAS support is currently commented-out in .env (WHATSAPP_PROVIDER=meta).
    // To activate: set WHATSAPP_PROVIDER=wablas and fill in WHATSAPP_WABLAS_* vars.
    // =========================================================================

    private function sendViaWablas(string $phone, string $body): bool
    {
        if (empty($this->wablasToken)) {
            Log::warning('[WABLAS] Token not configured — skipping send', ['phone' => $phone]);
            return false;
        }

        // WABLAS requires phone in international format without '+': 628xxx
        $phone = ltrim($phone, '+');

        $response = Http::withHeaders([
                'Authorization' => $this->wablasToken,
                'Content-Type'  => 'application/json',
            ])
            ->post("{$this->wablasApiUrl}/send-message", [
                'phone'   => $phone,
                'message' => $body,
            ]);

        if ($response->failed()) {
            Log::error('[WABLAS] Send failed', [
                'phone'  => $phone,
                'status' => $response->status(),
                'body'   => $response->body(),
            ]);
            return false;
        }

        $json = $response->json();

        // WABLAS returns {"status": true/false, "message": "..."}
        if (! ($json['status'] ?? false)) {
            Log::error('[WABLAS] API rejected message', [
                'phone'    => $phone,
                'response' => $json,
            ]);
            return false;
        }

        Log::info('[WABLAS] Message sent', ['phone' => $phone]);
        return true;
    }

    /**
     * WABLAS incoming webhook shape:
     * {
     *   "phone":     "628xxx",
     *   "message":   "text body",
     *   "messageId": "xxx",
     *   "pushName":  "Contact Name",
     *   "type":      "text" | "image" | "document" | "audio"
     * }
     */
    private function parseWablasPayload(array $payload): ?array
    {
        try {
            $phone = $payload['phone']     ?? null;
            $msgId = $payload['messageId'] ?? null;
            $type  = $payload['type']      ?? 'text';

            if (! $phone || ! $msgId) {
                return null;
            }

            $body = match ($type) {
                'text'     => $payload['message'] ?? '',
                'image'    => '[Image received]',
                'document' => '[Document received]',
                'audio'    => '[Voice message received]',
                default    => '[Unsupported message type: ' . $type . ']',
            };

            return compact('phone', 'msgId', 'body', 'type');
        } catch (\Throwable $e) {
            Log::error('[WABLAS] Payload parse error', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * WABLAS uses a simple shared secret passed as a query parameter or header.
     * Verify by comparing against WHATSAPP_WABLAS_WEBHOOK_SECRET.
     */
    private function verifyWablasSignature(string $rawBody, string $signature): bool
    {
        $secret = config('whatsapp.wablas.webhook_secret', '');

        if (empty($secret)) {
            // WABLAS webhook secret is optional — allow if not set
            return true;
        }

        return hash_equals($secret, $signature);
    }
}
