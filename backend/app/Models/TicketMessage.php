<?php namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class TicketMessage extends Model
{
    protected $fillable = ['ticket_id','sender_id','sender_type','body','is_internal','source','wa_message_id'];
    protected function casts(): array { return ['is_internal' => 'boolean']; }
    public function ticket() { return $this->belongsTo(Ticket::class); }
    public function sender() { return $this->belongsTo(User::class, 'sender_id'); }
}
