<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessIncomingWhatsAppJob;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class WebhookWhatsAppController extends Controller
{
    /**
     * GET /webhook/whatsapp — Meta verification challenge
     */
    public function verify(Request $request): Response
    {
        $mode      = $request->query('hub_mode');
        $token     = $request->query('hub_verify_token');
        $challenge = $request->query('hub_challenge');

        if ($mode === 'subscribe' && $token === config('whatsapp.webhook_verify_token')) {
            return response($challenge, 200);
        }

        return response('Forbidden', 403);
    }

    /**
     * POST /webhook/whatsapp — Incoming messages
     * (protected by VerifyWhatsAppWebhook middleware)
     */
    public function receive(Request $request)
    {
        $payload = $request->all();

        // Ensure it's a WhatsApp message (not a status update)
        $entry   = $payload['entry'][0] ?? null;
        $changes = $entry['changes'][0] ?? null;
        $value   = $changes['value'] ?? null;

        if (! isset($value['messages'])) {
            // Status update — acknowledge but ignore
            return response()->json(['status' => 'ok']);
        }

        ProcessIncomingWhatsAppJob::dispatch($payload);

        return response()->json(['status' => 'queued']);
    }
}
