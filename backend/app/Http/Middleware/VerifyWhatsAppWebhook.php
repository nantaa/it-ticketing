<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyWhatsAppWebhook
{
    /**
     * Verify the HMAC-SHA256 signature from Meta.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $signature = $request->header('X-Hub-Signature-256');

        if (! $signature) {
            return response()->json(['error' => 'Missing signature'], 401);
        }

        $appSecret = config('whatsapp.app_secret');

        if (empty($appSecret)) {
            // In development without secret, skip verification
            return $next($request);
        }

        $payload  = $request->getContent();
        $expected = 'sha256=' . hash_hmac('sha256', $payload, $appSecret);

        if (! hash_equals($expected, $signature)) {
            return response()->json(['error' => 'Invalid signature'], 401);
        }

        return $next($request);
    }
}
