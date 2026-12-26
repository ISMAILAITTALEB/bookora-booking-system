<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
class BookingController extends Controller {
    public function index(Request $request) {
        $query = Booking::with(['room', 'user:id,name,email'])->latest();
        if (! $request->user()->isAdmin()) $query->where('user_id', $request->user()->id);
        if ($request->filled('status')) $query->where('status', $request->status);
        return $query->paginate($request->integer('per_page', 100));
    }
    public function store(Request $request) {
        $data = $request->validate([
            'room_id' => 'required|exists:rooms,id',
            'check_in' => 'required|date',
            'check_out' => 'required|date|after:check_in',
            'guests' => 'required|integer|min:1',
            'guest_name' => 'nullable|string|max:255',
            'guest_email' => 'nullable|email',
            'guest_phone' => 'nullable|string|max:30',
            'notes' => 'nullable|string',
        ]);
        $booking = DB::transaction(function () use ($request, $data) {
            $room = Room::lockForUpdate()->findOrFail($data['room_id']);
            if (! $room->is_active) {
                throw ValidationException::withMessages(['room_id' => ['This room is not available for booking.']]);
            }
            if ($data['guests'] > $room->capacity) {
                throw ValidationException::withMessages(['guests' => ["This room sleeps {$room->capacity} guests maximum."]]);
            }
            if (! $room->isAvailable($data['check_in'], $data['check_out'])) {
                throw ValidationException::withMessages(['check_in' => ['This room is already booked for the selected dates.']]);
            }
            $nights = Carbon::parse($data['check_in'])->diffInDays(Carbon::parse($data['check_out']));
            return Booking::create([
                'user_id' => $request->user()->id,
                'room_id' => $room->id,
                'check_in' => $data['check_in'],
                'check_out' => $data['check_out'],
                'guests' => $data['guests'],
                'total_price' => $nights * $room->price_per_night,
                'status' => 'pending',
                'guest_name' => $data['guest_name'] ?? $request->user()->name,
                'guest_email' => $data['guest_email'] ?? $request->user()->email,
                'guest_phone' => $data['guest_phone'] ?? $request->user()->phone,
                'notes' => $data['notes'] ?? null,
            ]);
        });
        return response()->json($booking->load('room'), 201);
    }
    public function show(Request $request, Booking $booking) {
        $this->authorizeAccess($request, $booking);
        return $booking->load(['room', 'user:id,name,email']);
    }
    public function updateStatus(Request $request, Booking $booking) {
        $data = $request->validate(['status' => 'required|in:pending,confirmed,cancelled,completed']);
        $booking->update($data);
        return $booking->load('room');
    }
    public function cancel(Request $request, Booking $booking) {
        $this->authorizeAccess($request, $booking);
        if (in_array($booking->status, ['cancelled','completed'])) {
            throw ValidationException::withMessages(['status' => ['This booking can no longer be cancelled.']]);
        }
        $booking->update(['status' => 'cancelled']);
        return $booking->load('room');
    }
    private function authorizeAccess(Request $request, Booking $booking): void {
        if (! $request->user()->isAdmin() && $booking->user_id !== $request->user()->id) {
            abort(403, 'Forbidden.');
        }
    }
}
