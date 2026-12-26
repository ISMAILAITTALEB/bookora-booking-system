<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Booking extends Model {
    protected $fillable = ['user_id','room_id','check_in','check_out','guests','total_price','status','guest_name','guest_email','guest_phone','notes'];
    protected $casts = ['check_in' => 'date:Y-m-d', 'check_out' => 'date:Y-m-d', 'total_price' => 'decimal:2'];
    protected $appends = ['nights'];
    public function user() { return $this->belongsTo(User::class); }
    public function room() { return $this->belongsTo(Room::class); }
    public function getNightsAttribute(): int {
        return max(0, (int) $this->check_in->diffInDays($this->check_out));
    }
}
