<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Department;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class DepartmentController extends Controller
{
    public function index(): JsonResponse { return response()->json(Department::all()); }
    public function store(Request $request): JsonResponse {
        $data = $request->validate(['name' => 'required|string|max:100', 'description' => 'nullable|string']);
        return response()->json(Department::create($data), 201);
    }
    public function show(Department $department): JsonResponse { return response()->json($department); }
    public function update(Request $request, Department $department): JsonResponse {
        $department->update($request->validate(['name' => 'sometimes|string|max:100', 'description' => 'nullable|string']));
        return response()->json($department);
    }
    public function destroy(Department $department): JsonResponse { $department->delete(); return response()->json(['message' => 'Deleted.']); }
}
