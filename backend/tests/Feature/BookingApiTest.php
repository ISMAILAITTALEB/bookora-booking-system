<?php
namespace Tests\Feature;
use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingApiTest extends TestCase {
    use RefreshDatabase;

    private function admin(): User {
        return User::factory()->create(['role' => 'admin']);
    }
    private function guest(): User {
        return User::factory()->create(['role' => 'guest']);
    }
    private function room(array $attrs = []): Room {
        return Room::create(array_merge([
            'name' => 'Test Room', 'slug' => 'test-room-'.uniqid(), 'type' => 'double',
            'description' => 'Nice room', 'price_per_night' => 800, 'capacity' => 2,
            'size_sqm' => 30, 'beds' => '1 queen bed', 'is_active' => true,
        ], $attrs));
    }

    public function test_register_and_login(): void {
        $this->postJson('/api/register', [
            'name' => 'Test Guest', 'email' => 'guest@test.ma', 'password' => 'secret1',
        ])->assertCreated()->assertJsonStructure(['user', 'token']);
        $this->postJson('/api/login', ['email' => 'guest@test.ma', 'password' => 'secret1'])
            ->assertOk()->assertJsonStructure(['user', 'token']);
        $this->postJson('/api/login', ['email' => 'guest@test.ma', 'password' => 'wrong'])
            ->assertUnprocessable();
    }

    public function test_public_rooms_list_and_filters(): void {
        $this->room(['name' => 'Cheap Single', 'type' => 'single', 'price_per_night' => 400]);
        $this->room(['name' => 'Grand Suite', 'type' => 'suite', 'price_per_night' => 2400]);
        $this->getJson('/api/rooms')->assertOk()->assertJsonPath('total', 2);
        $this->getJson('/api/rooms?type=suite')->assertOk()->assertJsonPath('total', 1);
        $this->getJson('/api/rooms?max_price=1000')->assertOk()->assertJsonPath('total', 1);
    }

    public function test_availability_filter_excludes_booked_room(): void {
        $room = $this->room();
        $other = $this->room(['name' => 'Other Room']);
        Booking::create([
            'user_id' => $this->guest()->id, 'room_id' => $room->id,
            'check_in' => '2027-02-10', 'check_out' => '2027-02-13', 'guests' => 2,
            'total_price' => 2400, 'status' => 'confirmed',
            'guest_name' => 'A', 'guest_email' => 'a@test.ma',
        ]);
        // Overlapping dates: booked room excluded, other included
        $ids = collect($this->getJson('/api/rooms?check_in=2027-02-11&check_out=2027-02-12')
            ->assertOk()->json('data'))->pluck('id');
        $this->assertFalse($ids->contains($room->id));
        $this->assertTrue($ids->contains($other->id));
        // Free dates (checkout day onwards): room included again
        $ids = collect($this->getJson('/api/rooms?check_in=2027-02-13&check_out=2027-02-15')
            ->assertOk()->json('data'))->pluck('id');
        $this->assertTrue($ids->contains($room->id));
    }

    public function test_booking_creation_computes_total_and_rejects_overlap(): void {
        $guest = $this->guest();
        $room = $this->room(['price_per_night' => 800]);
        $this->actingAs($guest)->postJson('/api/bookings', [
            'room_id' => $room->id, 'check_in' => '2027-03-01', 'check_out' => '2027-03-04', 'guests' => 2,
        ])->assertCreated()->assertJsonPath('total_price', '2400.00')->assertJsonPath('nights', 3);
        // Overlapping booking rejected
        $this->actingAs($guest)->postJson('/api/bookings', [
            'room_id' => $room->id, 'check_in' => '2027-03-03', 'check_out' => '2027-03-06', 'guests' => 1,
        ])->assertUnprocessable();
        // Over capacity rejected
        $this->actingAs($guest)->postJson('/api/bookings', [
            'room_id' => $room->id, 'check_in' => '2027-04-01', 'check_out' => '2027-04-02', 'guests' => 5,
        ])->assertUnprocessable();
    }

    public function test_cancel_frees_dates(): void {
        $guest = $this->guest();
        $room = $this->room();
        $booking = Booking::create([
            'user_id' => $guest->id, 'room_id' => $room->id,
            'check_in' => '2027-05-01', 'check_out' => '2027-05-03', 'guests' => 2,
            'total_price' => 1600, 'status' => 'confirmed',
            'guest_name' => 'A', 'guest_email' => 'a@test.ma',
        ]);
        $this->actingAs($guest)->postJson("/api/bookings/{$booking->id}/cancel")
            ->assertOk()->assertJsonPath('status', 'cancelled');
        // Same dates can now be booked again
        $this->actingAs($guest)->postJson('/api/bookings', [
            'room_id' => $room->id, 'check_in' => '2027-05-01', 'check_out' => '2027-05-03', 'guests' => 2,
        ])->assertCreated();
    }

    public function test_guest_sees_only_own_bookings(): void {
        $guest = $this->guest();
        $room = $this->room();
        Booking::create(['user_id' => $guest->id, 'room_id' => $room->id, 'check_in' => '2027-06-01',
            'check_out' => '2027-06-02', 'guests' => 1, 'total_price' => 800, 'status' => 'pending',
            'guest_name' => 'A', 'guest_email' => 'a@test.ma']);
        Booking::create(['user_id' => $this->guest()->id, 'room_id' => $room->id, 'check_in' => '2027-06-05',
            'check_out' => '2027-06-06', 'guests' => 1, 'total_price' => 800, 'status' => 'pending',
            'guest_name' => 'B', 'guest_email' => 'b@test.ma']);
        $this->actingAs($guest)->getJson('/api/bookings')->assertOk()->assertJsonPath('total', 1);
        $this->actingAs($this->admin())->getJson('/api/bookings')->assertOk()->assertJsonPath('total', 2);
    }

    public function test_only_admin_can_create_room_and_view_dashboard(): void {
        $payload = ['name' => 'New Room', 'type' => 'double', 'price_per_night' => 700, 'capacity' => 2];
        $this->postJson('/api/rooms', $payload)->assertUnauthorized();
        $this->actingAs($this->guest())->postJson('/api/rooms', $payload)->assertForbidden();
        $this->actingAs($this->admin())->postJson('/api/rooms', $payload)->assertCreated();
        $this->actingAs($this->guest())->getJson('/api/dashboard')->assertForbidden();
        $this->actingAs($this->admin())->getJson('/api/dashboard')->assertOk()
            ->assertJsonStructure(['revenue', 'bookings_count', 'rooms_count', 'upcoming_check_ins', 'last_7_days']);
    }

    public function test_admin_can_confirm_booking(): void {
        $room = $this->room();
        $booking = Booking::create(['user_id' => $this->guest()->id, 'room_id' => $room->id,
            'check_in' => '2027-07-01', 'check_out' => '2027-07-02', 'guests' => 1,
            'total_price' => 800, 'status' => 'pending', 'guest_name' => 'A', 'guest_email' => 'a@test.ma']);
        $this->actingAs($this->admin())->patchJson("/api/bookings/{$booking->id}/status", ['status' => 'confirmed'])
            ->assertOk()->assertJsonPath('status', 'confirmed');
    }
}
