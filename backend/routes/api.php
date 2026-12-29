<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\TicketMessageController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\WebhookWhatsAppController;
use App\Http\Controllers\Api\AdminReportController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// ── Public: Auth ──────────────────────────────────────────────────────────────
Route::post('/login', [AuthController::class, 'login']);

// ── WhatsApp Webhook (no auth, signature middleware) ───────────────────────────
Route::prefix('webhook')->group(function () {
    Route::get('/whatsapp', [WebhookWhatsAppController::class, 'verify']);
    Route::post('/whatsapp', [WebhookWhatsAppController::class, 'receive'])
        ->middleware(['throttle:whatsapp', 'verify.whatsapp']);
});

// ── Health Check (public) ────────────────────────────────────────────────────
Route::get('/health', [AdminReportController::class, 'health']);

// ── Authenticated Routes ──────────────────────────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Tickets
    Route::apiResource('tickets', TicketController::class);
    Route::get('/tickets/{ticket}/brief', [TicketController::class, 'brief']);
    Route::post('/tickets/{ticket}/assign', [TicketController::class, 'assign'])
        ->middleware('role:admin,agent');
    Route::post('/tickets/{ticket}/reorder', [TicketController::class, 'reorder'])
        ->middleware('role:admin,agent');
    Route::post('/tickets/{ticket}/status', [TicketController::class, 'changeStatus']);

    // Client Brief Templates & K3 Training Courses
    Route::get('/brief-templates', [\App\Http\Controllers\Api\BriefTemplateController::class, 'index']);
    Route::get('/brief-templates/{slug}', [\App\Http\Controllers\Api\BriefTemplateController::class, 'show']);
    Route::get('/training-courses', [\App\Http\Controllers\Api\TrainingCourseController::class, 'index']);

    // Transparent Queue Board
    Route::get('/queue', [\App\Http\Controllers\Api\QueueController::class, 'index']);

    // Ticket Attachments
    Route::get('/tickets/{ticket}/attachments', [\App\Http\Controllers\Api\AttachmentController::class, 'index'])
        ->name('tickets.attachments.index');
    Route::post('/tickets/{ticket}/attachments', [\App\Http\Controllers\Api\AttachmentController::class, 'store'])
        ->name('tickets.attachments.store');
    Route::delete('/tickets/{ticket}/attachments/{attachment}', [\App\Http\Controllers\Api\AttachmentController::class, 'destroy'])
        ->name('tickets.attachments.destroy');
    Route::get('/tickets/{ticket}/attachments/{attachment}/download', [\App\Http\Controllers\Api\AttachmentController::class, 'download'])
        ->name('tickets.attachments.download');
    Route::get('/tickets/{ticket}/attachments/{attachment}/preview', [\App\Http\Controllers\Api\AttachmentController::class, 'preview'])
        ->name('tickets.attachments.preview');
    Route::get('/attachments/allowed-types', [\App\Http\Controllers\Api\AttachmentController::class, 'allowedTypes'])
        ->name('attachments.allowed-types');

    // Ticket Messages
    Route::get('/tickets/{ticket}/messages', [TicketMessageController::class, 'index']);
    Route::post('/tickets/{ticket}/messages', [TicketMessageController::class, 'store']);

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);

    // Admin-only routes
    Route::middleware('role:admin,agent')->prefix('admin')->group(function () {
        // Categories
        Route::apiResource('categories', \App\Http\Controllers\Api\CategoryController::class);
        // Departments
        Route::apiResource('departments', \App\Http\Controllers\Api\DepartmentController::class);
        // SLA
        Route::apiResource('sla-rules', \App\Http\Controllers\Api\AdminSlaController::class);
        // Admin Brief Templates & Training Courses
        Route::middleware('role:admin')->group(function () {
            Route::put('/brief-templates/{briefTemplate}', [\App\Http\Controllers\Api\BriefTemplateController::class, 'update']);
            Route::apiResource('training-courses', \App\Http\Controllers\Api\TrainingCourseController::class)->except(['index', 'show']);
        });
        // Users (admin only)
        Route::middleware('role:admin')->apiResource('users', \App\Http\Controllers\Api\AdminUserController::class);
        // Reports
        Route::get('/reports/summary', [AdminReportController::class, 'summary']);
        Route::get('/reports/export-excel', [AdminReportController::class, 'exportExcel']);
        Route::get('/reports/export-pdf', [AdminReportController::class, 'exportPdf']);
        // Roles & Permissions (admin only)
        Route::middleware('role:admin')->group(function () {
            Route::get('/roles', [\App\Http\Controllers\Api\AdminRoleController::class, 'index']);
            Route::get('/roles/{key}', [\App\Http\Controllers\Api\AdminRoleController::class, 'show']);
            Route::put('/roles/{key}', [\App\Http\Controllers\Api\AdminRoleController::class, 'update']);
        });
    });
});
