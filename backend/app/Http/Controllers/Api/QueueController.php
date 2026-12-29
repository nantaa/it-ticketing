<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\QueueService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QueueController extends Controller
{
    public function __construct(private QueueService $queueService) {}

    public function index(Request $request): JsonResponse
    {
        $serviceType = $request->string('service_type', 'design')->toString();
        if (! in_array($serviceType, ['design', 'it_support'], true)) {
            return response()->json(['message' => 'Invalid service_type.'], 422);
        }

        return response()->json([
            'service_type' => $serviceType,
            'data'         => $this->queueService->publicQueue($serviceType),
        ]);
    }
}

