<?php

use App\Http\Controllers\GoogleAuthController;
use Illuminate\Support\Facades\Route;

// ── Health check (frontend can ping this) ──────────────────────────────────────
Route::get('/', fn () => response()->json(['status' => 'ok', 'app' => config('app.name')]));

// ── Google OAuth (web routes — needed because Socialite uses session + redirects) ──
Route::prefix('auth/google')->group(function () {
    Route::get('/redirect', [GoogleAuthController::class, 'redirect'])->name('google.redirect');
    Route::get('/callback', [GoogleAuthController::class, 'callback'])->name('google.callback');
});
