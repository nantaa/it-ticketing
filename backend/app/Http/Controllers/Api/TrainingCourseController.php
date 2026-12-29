<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TrainingCourse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TrainingCourseController extends Controller
{
    public function index(): JsonResponse
    {
        $courses = TrainingCourse::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return response()->json($courses);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'       => 'required|string|max:255|unique:training_courses,name',
            'jp'         => 'required|integer|min:1|max:2000',
            'days'       => 'required|integer|min:1|max:365',
            'is_active'  => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer|min:0',
        ]);

        $course = TrainingCourse::create($data);

        return response()->json($course, 201);
    }

    public function update(Request $request, TrainingCourse $trainingCourse): JsonResponse
    {
        $data = $request->validate([
            'name'       => "sometimes|string|max:255|unique:training_courses,name,{$trainingCourse->id}",
            'jp'         => 'sometimes|integer|min:1|max:2000',
            'days'       => 'sometimes|integer|min:1|max:365',
            'is_active'  => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer|min:0',
        ]);

        $trainingCourse->update($data);

        return response()->json($trainingCourse->fresh());
    }

    public function destroy(TrainingCourse $trainingCourse): JsonResponse
    {
        $trainingCourse->delete();

        return response()->json(['message' => 'Training course deleted.']);
    }
}

