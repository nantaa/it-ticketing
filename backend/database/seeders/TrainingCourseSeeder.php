<?php

namespace Database\Seeders;

use App\Models\TrainingCourse;
use Illuminate\Database\Seeder;

class TrainingCourseSeeder extends Seeder
{
    public function run(): void
    {
        $courses = [
            ['name' => 'Ahli K3 Elevator & Eskalator', 'jp' => 120, 'days' => 12, 'sort_order' => 1],
            ['name' => 'Ahli K3 Umum', 'jp' => 120, 'days' => 12, 'sort_order' => 2],
        ];

        foreach ($courses as $course) {
            TrainingCourse::updateOrCreate(
                ['name' => $course['name']],
                [
                    'jp'         => $course['jp'],
                    'days'       => $course['days'],
                    'is_active'  => true,
                    'sort_order' => $course['sort_order'],
                ]
            );
        }
    }
}

