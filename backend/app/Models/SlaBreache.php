<?php namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class SlaBreache extends Model
{
    // Explicit table name — class name is a typo but the table is correctly named 'sla_breaches'
    protected $table = 'sla_breaches';
    protected $fillable = ['ticket_id','rule_id','breach_type','breached_at','notified_at'];
    protected function casts(): array { return ['breached_at' => 'datetime','notified_at' => 'datetime']; }
    public function ticket() { return $this->belongsTo(Ticket::class); }
    public function rule() { return $this->belongsTo(SlaRule::class, 'rule_id'); }
}

