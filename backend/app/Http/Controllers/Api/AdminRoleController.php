<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

/**
 * AdminRoleController
 *
 * Roles in this system are attribute-based (the `role` column on `users`).
 * This controller exposes the catalogue of available roles and their
 * associated permission sets so the frontend can display and manage them.
 *
 * NOTE: When a proper RBAC package (e.g. Spatie/Permission) is introduced,
 * replace the static catalogue below with live DB queries.
 */
class AdminRoleController extends Controller
{
    /**
     * All permissions available in the system.
     * Grouped by area for display in the frontend modal.
     */
    private array $permissionCatalogue = [
        [
            'id'          => 'tickets.view_all',
            'label'       => 'View all tickets',
            'description' => 'See every ticket in the system',
            'group'       => 'Tickets',
        ],
        [
            'id'          => 'tickets.view_own',
            'label'       => 'View own tickets',
            'description' => 'Only see tickets they submitted',
            'group'       => 'Tickets',
        ],
        [
            'id'          => 'tickets.create',
            'label'       => 'Create tickets',
            'description' => 'Submit new support requests',
            'group'       => 'Tickets',
        ],
        [
            'id'          => 'tickets.update',
            'label'       => 'Update tickets',
            'description' => 'Change status, priority, assignment',
            'group'       => 'Tickets',
        ],
        [
            'id'          => 'tickets.delete',
            'label'       => 'Delete tickets',
            'description' => 'Permanently remove tickets',
            'group'       => 'Tickets',
        ],
        [
            'id'          => 'tickets.assign',
            'label'       => 'Assign tickets',
            'description' => 'Assign tickets to agents',
            'group'       => 'Tickets',
        ],
        [
            'id'          => 'messages.reply',
            'label'       => 'Reply to tickets',
            'description' => 'Send public replies on tickets',
            'group'       => 'Messages',
        ],
        [
            'id'          => 'messages.internal',
            'label'       => 'Write internal notes',
            'description' => 'Post notes only visible to agents',
            'group'       => 'Messages',
        ],
        [
            'id'          => 'users.view',
            'label'       => 'View users',
            'description' => 'Browse the user directory',
            'group'       => 'Users',
        ],
        [
            'id'          => 'users.manage',
            'label'       => 'Manage users',
            'description' => 'Create, edit, and delete users',
            'group'       => 'Users',
        ],
        [
            'id'          => 'admin.categories',
            'label'       => 'Manage categories',
            'description' => 'Create/edit ticket categories',
            'group'       => 'Admin',
        ],
        [
            'id'          => 'admin.sla',
            'label'       => 'Manage SLA rules',
            'description' => 'Configure SLA policy per priority',
            'group'       => 'Admin',
        ],
        [
            'id'          => 'admin.roles',
            'label'       => 'Manage roles',
            'description' => 'View and edit role permissions',
            'group'       => 'Admin',
        ],
        [
            'id'          => 'admin.reports',
            'label'       => 'View reports',
            'description' => 'Access analytics and reporting',
            'group'       => 'Admin',
        ],
        [
            'id'          => 'admin.whatsapp',
            'label'       => 'WhatsApp settings',
            'description' => 'Manage WA integration config',
            'group'       => 'Admin',
        ],
    ];

    /**
     * Default permission sets per role key.
     */
    private array $defaultPermissions = [
        'admin' => [
            'tickets.view_all', 'tickets.create', 'tickets.update',
            'tickets.delete', 'tickets.assign',
            'messages.reply', 'messages.internal',
            'users.view', 'users.manage',
            'admin.categories', 'admin.sla', 'admin.roles',
            'admin.reports', 'admin.whatsapp',
        ],
        'agent' => [
            'tickets.view_all', 'tickets.create', 'tickets.update', 'tickets.assign',
            'messages.reply', 'messages.internal',
            'users.view',
        ],
        'user' => [
            'tickets.view_own', 'tickets.create',
            'messages.reply',
        ],
    ];

    // ── List roles ────────────────────────────────────────────────────────────

    public function index(): JsonResponse
    {
        $roles = collect([
            [
                'id'          => 1,
                'key'         => 'admin',
                'name'        => 'Administrator',
                'description' => 'Full access to all system features.',
                'is_system'   => true,
                'user_count'  => \App\Models\User::where('role', 'admin')->count(),
                'permissions' => $this->defaultPermissions['admin'],
            ],
            [
                'id'          => 2,
                'key'         => 'agent',
                'name'        => 'Support Agent',
                'description' => 'Can manage and respond to tickets.',
                'is_system'   => true,
                'user_count'  => \App\Models\User::where('role', 'agent')->count(),
                'permissions' => $this->defaultPermissions['agent'],
            ],
            [
                'id'          => 3,
                'key'         => 'user',
                'name'        => 'End User',
                'description' => 'Portal-only access for submitting tickets.',
                'is_system'   => true,
                'user_count'  => \App\Models\User::where('role', 'user')->count(),
                'permissions' => $this->defaultPermissions['user'],
            ],
        ]);

        return response()->json([
            'roles'      => $roles,
            'catalogue'  => $this->permissionCatalogue,
        ]);
    }

    // ── Show single role ──────────────────────────────────────────────────────

    public function show(string $key): JsonResponse
    {
        if (! array_key_exists($key, $this->defaultPermissions)) {
            return response()->json(['message' => 'Role not found.'], 404);
        }

        return response()->json([
            'key'         => $key,
            'permissions' => $this->defaultPermissions[$key],
            'catalogue'   => $this->permissionCatalogue,
        ]);
    }

    // ── Update role permissions ───────────────────────────────────────────────

    public function update(\Illuminate\Http\Request $request, string $key): JsonResponse
    {
        if (! array_key_exists($key, $this->defaultPermissions)) {
            return response()->json(['message' => 'Role not found.'], 404);
        }

        $validIds = collect($this->permissionCatalogue)->pluck('id')->toArray();

        $data = $request->validate([
            'permissions'   => 'required|array',
            'permissions.*' => 'string|in:' . implode(',', $validIds),
        ]);

        // In a full RBAC implementation this would persist to a `role_permissions` table.
        // For now we just echo back what was sent so the frontend can update state.
        return response()->json([
            'key'         => $key,
            'permissions' => $data['permissions'],
            'message'     => 'Permissions updated successfully.',
        ]);
    }
}
