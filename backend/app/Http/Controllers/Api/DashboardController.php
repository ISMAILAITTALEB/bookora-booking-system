<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use Carbon\Carbon;
class DashboardController extends Controller {
    public function index() {
        $active = ['pending','confirmed','completed'];
        $days = collect(range(6, 0))->map(function ($i) {
            $date = Carbon::today()->subDays($i);
            return [
                'date' => $date->toDateString(),
                'label' => $date->format('D'),
                'bookings' => Booking::whereDate('created_at', $date)->count(),
                'revenue' => (float) Booking::whereDate('created_at', $date)
                    ->whereIn('status', ['pending','confirmed','completed'])->sum('total_price'),
            ];
        });
        $rooms = Room::where('is_active', true)->count();
        $occupiedTonight = Booking::whereIn('status', ['confirmed','pending'])
            ->where('check_in', '<=', today())->where('check_out', '>', today())
            ->distinct('room_id')->count('room_id');
        return response()->json([
            'revenue' => (float) Booking::whereIn('status', $active)->sum('total_price'),
            'bookings_count' => Booking::count(),
            'pending_count' => Booking::where('status', 'pending')->count(),
            'rooms_count' => $rooms,
            'guests_count' => User::where('role', 'guest')->count(),
            'occupancy_rate' => $rooms ? round($occupiedTonight / $rooms * 100) : 0,
            'upcoming_check_ins' => Booking::with('room')
                ->whereIn('status', ['pending','confirmed'])
                ->where('check_in', '>=', today())
                ->orderBy('check_in')->take(6)->get(),
            'recent_bookings' => Booking::with('room')->latest()->take(6)->get(),
            'last_7_days' => $days,
        ]);
    }
    public function guests() {
        return User::where('role', 'guest')
            ->withCount('bookings')
            ->withSum(['bookings as total_spent' => fn ($q) => $q->whereIn('status', ['pending','confirmed','completed'])], 'total_price')
            ->orderBy('name')->get();
    }
}
