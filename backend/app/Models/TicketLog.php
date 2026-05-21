<?php namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class TicketLog extends Model
{
    protected $fillable = ['ticket_id','actor_id','action','from_value','to_value','note'];
    public function ticket() { return $this->belongsTo(Ticket::class); }
    public function actor() { return $this->belongsTo(User::class, 'actor_id'); }
}
