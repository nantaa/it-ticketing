<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TicketBrief extends Model
{
    protected $fillable = [
        'ticket_id',
        'brief_template_id',
        'template_version',
        'variant',
        'answers_json',
        'summary_text',
    ];

    protected function casts(): array
    {
        return [
            'template_version' => 'integer',
            'answers_json'     => 'array',
        ];
    }

    public function ticket()
    {
        return $this->belongsTo(Ticket::class);
    }

    public function template()
    {
        return $this->belongsTo(BriefTemplate::class, 'brief_template_id');
    }
}

