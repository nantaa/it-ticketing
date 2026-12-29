<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TrainingCourse extends Model
{
    protected $fillable = [
        'name',
        'jp',
        'days',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'jp'         => 'integer',
            'days'       => 'integer',
            'is_active'  => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}

