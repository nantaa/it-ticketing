<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BriefTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BriefTemplateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = BriefTemplate::where('is_active', true);

        if ($request->filled('service_type')) {
            $query->where('service_type', $request->string('service_type'));
        }

        return response()->json($query->orderBy('name')->get());
    }

    public function show(string $slug): JsonResponse
    {
        $template = BriefTemplate::where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        return response()->json($template);
    }

    public function update(Request $request, BriefTemplate $briefTemplate): JsonResponse
    {
        $data = $request->validate([
            'name'        => 'sometimes|string|max:255',
            'is_active'   => 'sometimes|boolean',
            'schema_json' => 'sometimes|array',
        ]);

        $data['version'] = $briefTemplate->version + 1;
        $briefTemplate->update($data);

        return response()->json($briefTemplate->fresh());
    }
}

