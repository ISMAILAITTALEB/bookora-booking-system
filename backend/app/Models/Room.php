<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Room extends Model {
    protected $fillable = ['name','slug','type','description','price_per_night','capacity','size_sqm','beds','image_url','is_active'];
    protected $casts = ['price_per_night' => 'decimal:2', 'is_active' => 'boolean'];
    protected $appends = ['average_rating','reviews_count'];
    public function amenities() { return $this->belongsToMany(Amenity::class, 'room_amenities'); }
    public function bookings() { return $this->hasMany(Booking::class); }
    public function reviews() { return $this->hasMany(Review::class); }
    public function getAverageRatingAttribute(): ?float {
        $avg = $this->reviews()->avg('rating');
        return $avg ? round((float) $avg, 1) : null;
    }
    public function getReviewsCountAttribute(): int { return $this->reviews()->count(); }
    public function isAvailable(string $checkIn, string $checkOut, ?int $ignoreBookingId = null): bool {
        return ! $this->bookings()
            ->whereIn('status', ['pending','confirmed'])
            ->when($ignoreBookingId, fn ($q) => $q->where('id', '!=', $ignoreBookingId))
            ->where('check_in', '<', $checkOut)
            ->where('check_out', '>', $checkIn)
            ->exists();
    }
}
