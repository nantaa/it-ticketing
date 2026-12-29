<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Laravel\Scout\Searchable;

class Ticket extends Model
{
    use HasFactory, SoftDeletes, Searchable;

    protected $fillable = [
        'ticket_number', 'title', 'description', 'category_id', 'service_type', 'priority',
        'status', 'queue_number', 'priority_override_reason', 'requested_due_date',
        'estimated_start_at', 'estimated_completion_at', 'started_at',
        'brief_template_id', 'brief_version', 'source', 'user_id',
        'assigned_agent_id', 'department_id', 'wa_phone', 'resolved_at', 'closed_at',
    ];

    protected function casts(): array
    {
        return [
            'resolved_at'             => 'datetime',
            'closed_at'               => 'datetime',
            'requested_due_date'      => 'date',
            'estimated_start_at'      => 'datetime',
            'estimated_completion_at' => 'datetime',
            'started_at'              => 'datetime',
            'queue_number'            => 'integer',
            'brief_version'           => 'integer',
        ];
    }

    public function toSearchableArray(): array
    {
        return [
            'id' => $this->id,
            'ticket_number' => $this->ticket_number,
            'title' => $this->title,
            'description' => $this->description,
            'priority' => $this->priority,
            'status' => $this->status,
        ];
    }

    // Relationships
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function assignedAgent()
    {
        return $this->belongsTo(User::class, 'assigned_agent_id');
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function messages()
    {
        return $this->hasMany(TicketMessage::class);
    }

    public function logs()
    {
        return $this->hasMany(TicketLog::class);
    }

    public function slaBreaches()
    {
        return $this->hasMany(SlaBreache::class);
    }

    public function brief()
    {
        return $this->hasOne(TicketBrief::class);
    }

    public function briefTemplate()
    {
        return $this->belongsTo(BriefTemplate::class, 'brief_template_id');
    }

    // Scopes
    public function scopeOpen($query)
    {
        return $query->whereIn('status', ['open', 'queued', 'in_progress', 'in_review']);
    }

    public function scopeByPriority($query, string $priority)
    {
        return $query->where('priority', $priority);
    }

    // Helpers
    public function isOpen(): bool
    {
        return in_array($this->status, ['open', 'queued', 'in_progress', 'in_review']);
    }

    /**
     * Compute the SLA resolution deadline from the ticket's priority rule.
     * Appended automatically to JSON serialization.
     */
    public function getSlaDeadlineAttribute(): ?string
    {
        $rule = SlaRule::where('priority', $this->priority)
            ->where('is_active', true)
            ->first();

        if (! $rule) return null;

        return $this->created_at
            ->addMinutes($rule->resolution_time_minutes)
            ->toIso8601String();
    }

    protected $appends = ['sla_deadline'];
}
