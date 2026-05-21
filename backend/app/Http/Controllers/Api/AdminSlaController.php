<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SlaRule;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AdminSlaController extends Controller
{
    public function index(): JsonResponse { return response()->json(SlaRule::all()); }
    public function store(Request $request): JsonResponse {
        $data = $request->validate([
            'priority'                 => 'required|in:low,medium,high,critical|unique:sla_rules',
            'response_time_minutes'    => 'required|integer|min:1',
            'resolution_time_minutes'  => 'required|integer|min:1',
            'is_active'                => 'nullable|boolean',
        ]);
        return response()->json(SlaRule::create($data), 201);
    }
    public function show(SlaRule $slaRule): JsonResponse { return response()->json($slaRule); }
    public function update(Request $request, SlaRule $slaRule): JsonResponse {
        $slaRule->update($request->validate([
            'response_time_minutes'   => 'sometimes|integer|min:1',
            'resolution_time_minutes' => 'sometimes|integer|min:1',
            'is_active'               => 'nullable|boolean',
        ]));
        return response()->json($slaRule);
    }
    public function destroy(SlaRule $slaRule): JsonResponse { $slaRule->delete(); return response()->json(['message' => 'Deleted.']); }
}
