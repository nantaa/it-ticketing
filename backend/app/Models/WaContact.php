<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WaContact extends Model
{
    protected $fillable = ['phone', 'display_name', 'user_id', 'last_interaction_at'];

    protected function casts(): array
    {
        return ['last_interaction_at' => 'datetime'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
