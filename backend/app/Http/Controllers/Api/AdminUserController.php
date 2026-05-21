<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AdminUserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::with('department')->latest();
        if ($request->filled('role')) $query->where('role', $request->role);
        if ($request->filled('search')) {
            $query->where(fn($q) => $q->where('name', 'LIKE', "%{$request->search}%")->orWhere('email', 'LIKE', "%{$request->search}%"));
        }
        return response()->json($query->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'          => 'required|string|max:255',
            'email'         => 'required|email|unique:users',
            'password'      => 'required|string|min:8',
            'role'          => 'required|in:user,agent,admin',
            'phone'         => 'nullable|string|max:20',
            'department_id' => 'nullable|exists:departments,id',
        ]);
        $data['password'] = bcrypt($data['password']);
        return response()->json(User::create($data)->load('department'), 201);
    }

    public function show(User $user): JsonResponse { return response()->json($user->load('department')); }

    public function update(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'name'          => 'sometimes|string|max:255',
            'email'         => "sometimes|email|unique:users,email,{$user->id}",
            'role'          => 'sometimes|in:user,agent,admin',
            'phone'         => 'nullable|string|max:20',
            'department_id' => 'nullable|exists:departments,id',
            'password'      => 'nullable|string|min:8',
        ]);
        if (isset($data['password'])) $data['password'] = bcrypt($data['password']);
        $user->update($data);
        return response()->json($user->fresh('department'));
    }

    public function destroy(User $user): JsonResponse
    {
        $requester = request()->user();

        // Prevent admins from deleting themselves
        if ($requester->id === $user->id) {
            return response()->json(['message' => 'You cannot delete your own account.'], 403);
        }

        // Prevent deleting the last admin
        if ($user->role === 'admin' && User::where('role', 'admin')->count() <= 1) {
            return response()->json(['message' => 'Cannot delete the last administrator account.'], 403);
        }

        $user->delete();
        return response()->json(['message' => 'User deleted.']);
    }
}
