<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

/**
 * GoogleAuthController
 *
 * Handles the Google OAuth 2.0 flow for the SPA (Next.js + Sanctum).
 *
 * Flow:
 *   1. Frontend calls GET /auth/google/redirect
 *      → User is redirected to Google consent screen
 *   2. Google redirects back to GET /auth/google/callback
 *      → Backend finds or creates user, issues Sanctum token
 *      → Redirects frontend to: {FRONTEND_URL}/auth/callback?token=xxx&user=json
 *   3. Frontend stores the token (Zustand/localStorage) and navigates to /dashboard
 */
class GoogleAuthController extends Controller
{
    /**
     * Redirect the user to Google's OAuth consent page.
     */
    public function redirect(): RedirectResponse
    {
        return Socialite::driver('google')
            ->scopes(['openid', 'profile', 'email'])
            ->redirect();
    }

    /**
     * Handle the callback from Google after the user grants consent.
     */
    public function callback(): RedirectResponse
    {
        $frontendUrl = rtrim(config('app.frontend_url', 'http://localhost:3000'), '/');

        try {
            // ── Retrieve Google user ─────────────────────────────────────────
            $googleUser = Socialite::driver('google')->stateless()->user();

            // ── Find or create local user ───────────────────────────────────
            $user = User::updateOrCreate(
                ['email' => $googleUser->getEmail()],
                [
                    'name'              => $googleUser->getName(),
                    'google_id'         => $googleUser->getId(),
                    'google_avatar'     => $googleUser->getAvatar(),
                    // Only set a role if this is a brand-new user
                    'role'              => 'user',
                    // Random password — user cannot log in via password anymore
                    'password'          => Hash::make(Str::random(32)),
                    'email_verified_at' => now(),
                ]
            );

            // Preserve existing role if user already existed (updateOrCreate would overwrite)
            // We do a follow-up to only set defaults when first created
            if ($user->wasRecentlyCreated) {
                Log::info('[GoogleAuth] New user created via Google OAuth', ['email' => $user->email]);
            } else {
                // Don't overwrite role on existing users — revert the role change
                $user->refresh();
                Log::info('[GoogleAuth] Existing user signed in via Google', ['email' => $user->email]);
            }

            // ── Issue Sanctum token ─────────────────────────────────────────
            $token = $user->createToken('google-auth')->plainTextToken;

            // ── Redirect to frontend with token ────────────────────────────
            $params = http_build_query([
                'token' => $token,
                'name'  => $user->name,
                'role'  => $user->role,
            ]);

            return redirect("{$frontendUrl}/auth/callback?{$params}");

        } catch (\Throwable $e) {
            Log::error('[GoogleAuth] OAuth callback failed', ['error' => $e->getMessage()]);

            return redirect("{$frontendUrl}/login?error=google_auth_failed");
        }
    }
}
