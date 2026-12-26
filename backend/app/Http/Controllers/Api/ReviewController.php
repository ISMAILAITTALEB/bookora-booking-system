<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Models\Room;
use Illuminate\Http\Request;
class ReviewController extends Controller {
    public function index(Room $room) {
        return $room->reviews()->with('user:id,name')->latest()->get();
    }
    public function store(Request $request, Room $room) {
        $data = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:1000',
        ]);
        $review = $room->reviews()->create([...$data, 'user_id' => $request->user()->id]);
        return response()->json($review->load('user:id,name'), 201);
    }
}
