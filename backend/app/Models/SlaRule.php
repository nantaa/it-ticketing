<?php namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class SlaRule extends Model
{
    protected $fillable = ['priority','response_time_minutes','resolution_time_minutes','is_active'];
    protected function casts(): array { return ['is_active' => 'boolean']; }
    public function breaches() { return $this->hasMany(SlaBreache::class, 'rule_id'); }
}
