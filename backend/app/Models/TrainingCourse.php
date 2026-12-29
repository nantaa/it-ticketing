<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TrainingCourse extends Model
{
    protected $fillable = [
        'name',
        'certification_body',
        'category_group',
        'jp',
        'days',
        'default_method',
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

