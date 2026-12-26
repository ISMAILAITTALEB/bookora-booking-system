<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
class RoomController extends Controller {
    public function index(Request $request) {
        $query = Room::with('amenities')->where('is_active', true);
        if ($request->filled('search')) {
            $query->where(fn ($q) => $q->where('name','like','%'.$request->search.'%')
                ->orWhere('description','like','%'.$request->search.'%'));
        }
        if ($request->filled('type')) $query->where('type', $request->type);
        if ($request->filled('capacity')) $query->where('capacity', '>=', (int) $request->capacity);
        if ($request->filled('min_price')) $query->where('price_per_night', '>=', $request->min_price);
        if ($request->filled('max_price')) $query->where('price_per_night', '<=', $request->max_price);
        if ($request->filled('check_in') && $request->filled('check_out')) {
            $query->whereDoesntHave('bookings', fn ($q) => $q
                ->whereIn('status', ['pending','confirmed'])
                ->where('check_in', '<', $request->check_out)
                ->where('check_out', '>', $request->check_in));
        }
        return $query->orderBy('price_per_night')->paginate($request->integer('per_page', 50));
    }
    public function show(Room $room) {
        return $room->load(['amenities', 'reviews.user:id,name']);
    }
    public function store(Request $request) {
        $room = Room::create($this->validated($request));
        $room->amenities()->sync($request->input('amenity_ids', []));
        return response()->json($room->load('amenities'), 201);
    }
    public function update(Request $request, Room $room) {
        $room->update($this->validated($request, $room));
        if ($request->has('amenity_ids')) $room->amenities()->sync($request->input('amenity_ids', []));
        return $room->load('amenities');
    }
    public function destroy(Room $room) {
        $room->delete();
        return response()->json(['message' => 'Room deleted.']);
    }
    private function validated(Request $request, ?Room $room = null): array {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'required|in:single,double,suite,family',
            'description' => 'nullable|string',
            'price_per_night' => 'required|numeric|min:0',
            'capacity' => 'required|integer|min:1|max:20',
            'size_sqm' => 'nullable|integer|min:1',
            'beds' => 'nullable|string|max:100',
            'image_url' => 'nullable|url|max:1000',
            'is_active' => 'boolean',
            'amenity_ids' => 'array',
            'amenity_ids.*' => 'exists:amenities,id',
        ]);
        unset($data['amenity_ids']);
        $data['slug'] = Str::slug($data['name']);
        if (Room::where('slug', $data['slug'])->when($room, fn ($q) => $q->where('id','!=',$room->id))->exists()) {
            $data['slug'] .= '-'.Str::lower(Str::random(4));
        }
        return $data;
    }
}
