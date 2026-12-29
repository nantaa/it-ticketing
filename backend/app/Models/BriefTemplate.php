<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BriefTemplate extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'service_type',
        'version',
        'is_active',
        'schema_json',
    ];

    protected function casts(): array
    {
        return [
            'version'     => 'integer',
            'is_active'   => 'boolean',
            'schema_json' => 'array',
        ];
    }

    public function briefs()
    {
        return $this->hasMany(TicketBrief::class);
    }
}

