<?php namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    protected $fillable = [
        'name',
        'description',
        'default_priority',
        'service_type',
        'estimated_turnaround_hours',
        'default_brief_template_id',
    ];

    public function tickets() { return $this->hasMany(Ticket::class); }
    public function defaultBriefTemplate() { return $this->belongsTo(BriefTemplate::class, 'default_brief_template_id'); }
}
