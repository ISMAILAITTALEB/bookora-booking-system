<?php
namespace Database\Seeders;
use App\Models\Amenity;
use App\Models\Booking;
use App\Models\Review;
use App\Models\Room;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class BookoraSeeder extends Seeder {
    public function run(): void {
        $admin = User::updateOrCreate(['email' => 'admin@bookora.ma'], [
            'name' => 'Bookora Admin', 'password' => Hash::make('password'),
            'role' => 'admin', 'phone' => '+212 600 000 001',
        ]);
        $guests = collect([
            ['Ismail Ait taleb', 'ismail@bookora.ma'],
            ['Yasmine El Amrani', 'yasmine@example.com'],
            ['Omar Benali', 'omar@example.com'],
            ['Sara Haddad', 'sara@example.com'],
            ['Mehdi Rami', 'mehdi@example.com'],
            ['Khadija Bennani', 'khadija@example.com'],
            ['Hamza Tazi', 'hamza@example.com'],
            ['Salma Alaoui', 'salma@example.com'],
            ['Adam Berrada', 'adam@example.com'],
            ['Nour Chraibi', 'nour@example.com']
        ])->map(fn ($g) => User::updateOrCreate(['email' => $g[1]], [
            'name' => $g[0], 'password' => Hash::make('password'), 'role' => 'guest',
            'phone' => '+212 6'.random_int(10000000, 99999999),
        ]));

        $amenities = collect([
            ['Free Wi-Fi', 'wifi'],
            ['Air conditioning', 'snowflake'],
            ['Breakfast included', 'coffee'],
            ['Sea view', 'waves'],
            ['Balcony', 'sun'],
            ['Smart TV', 'tv'],
            ['Mini bar', 'wine'],
            ['Rain shower', 'droplets'],
            ['Work desk', 'briefcase'],
            ['Pool access', 'pool']
        ])->map(fn ($a) => Amenity::updateOrCreate(['name' => $a[0]], ['icon' => $a[1]]));

        $rooms = collect([
            ['Atlas Single Room', 'atlas-single-room', 'single', 450, 1, 18, '1 single bed', 'Cosy single room with Atlas mountain views, work desk and rain shower.', 'https://images.pexels.com/photos/6585619/pexels-photo-6585619.jpeg?auto=compress&cs=tinysrgb&w=1000'],
            ['Medina Double Room', 'medina-double-room', 'double', 750, 2, 26, '1 queen bed', 'Bright double room overlooking the old medina, with balcony and espresso corner.', 'https://images.pexels.com/photos/6434612/pexels-photo-6434612.jpeg?auto=compress&cs=tinysrgb&w=1000'],
            ['Casablanca Business Double', 'casablanca-business-double', 'double', 890, 2, 30, '1 king bed', 'Quiet business double with fast Wi-Fi, desk and city view in the heart of Casablanca.', 'https://images.pexels.com/photos/6438743/pexels-photo-6438743.jpeg?auto=compress&cs=tinysrgb&w=1000'],
            ['Sahara Deluxe Double', 'sahara-deluxe-double', 'double', 990, 2, 34, '1 king bed', 'Warm desert tones, marble bathroom and a private terrace for sunset tea.', 'https://images.pexels.com/photos/6186822/pexels-photo-6186822.jpeg?auto=compress&cs=tinysrgb&w=1000'],
            ['Ocean Breeze Double', 'ocean-breeze-double', 'double', 1090, 2, 32, '1 queen bed', 'Sea-facing double in Agadir style — wake up to the Atlantic breeze.', 'https://images.pexels.com/photos/7166944/pexels-photo-7166944.jpeg?auto=compress&cs=tinysrgb&w=1000'],
            ['Riad Family Room', 'riad-family-room', 'family', 1350, 4, 48, '1 queen + 2 single beds', 'Spacious family room around a riad courtyard, perfect for parents and kids.', 'https://images.pexels.com/photos/8089074/pexels-photo-8089074.jpeg?auto=compress&cs=tinysrgb&w=1000'],
            ['Palm Grove Family Suite', 'palm-grove-family-suite', 'family', 1650, 5, 58, '2 queen beds + sofa bed', 'Two connected spaces, garden access and room for the whole family.', 'https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg?auto=compress&cs=tinysrgb&w=1000'],
            ['Royal Suite Marrakech', 'royal-suite-marrakech', 'suite', 2400, 3, 72, '1 king bed + lounge', 'Our signature suite: lounge, soaking tub, terrace and medina panorama.', 'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=800'],
            ['Executive Suite Rabat', 'executive-suite-rabat', 'suite', 2100, 2, 64, '1 king bed + office', 'Executive suite with private office, lounge and capital-city views.', 'https://somminthecity.com/wp-content/uploads/2026/07/pexels-misbaa-eri-426041722-36916378-scaled.jpg'],
            ['Honeymoon Suite Fes', 'honeymoon-suite-fes', 'suite', 2250, 2, 68, '1 king bed', 'Romantic suite with carved cedar, private plunge pool access and breakfast in bed.', 'https://thrifty-home.co.uk/wp-content/uploads/2023/06/pexels-cottonbro-studio-6466237-1.jpg'],
            ['Budget Twin Room', 'budget-twin-room', 'double', 550, 2, 22, '2 single beds', 'Simple, spotless twin room — everything you need, nothing you don\'t.', 'https://images.pexels.com/photos/271619/pexels-photo-271619.jpeg?auto=compress&cs=tinysrgb&w=800'],
            ['Garden View Single', 'garden-view-single', 'single', 520, 1, 20, '1 double bed', 'Ground-floor single opening onto the garden, ideal for solo travellers.', 'https://cdn.amomama.com/8ea53abd91afc62fbf026ca91a1884f88d3287473cdfa60a47c7269dacf40712.jpg'],
        ])->map(function ($r, $i) use ($amenities) {
            $room = Room::updateOrCreate(['slug' => $r[1]], [
                'name' => $r[0], 'type' => $r[2], 'price_per_night' => $r[3],
                'capacity' => $r[4], 'size_sqm' => $r[5], 'beds' => $r[6],
                'description' => $r[7], 'image_url' => $r[8], 'is_active' => true,
            ]);
            // Each room gets a rotating set of 5-8 amenities.
            $room->amenities()->sync($amenities->slice($i % 4, 5 + ($i % 4))->pluck('id'));
            return $room;
        });

        // Bookings: past completed, upcoming confirmed/pending, a few cancelled.
        // Generated per room on a moving cursor so confirmed bookings never overlap.
        if (Booking::count() === 0) {
            $statusCycle = ['completed','completed','confirmed','confirmed','pending','cancelled'];
            $n = 0;
            foreach ($rooms as $room) {
                $cursor = Carbon::today()->subDays(28 + ($room->id * 3) % 18);
                for ($k = 0; $k < 3; $k++) {
                    $nights = 1 + (($room->id + $k * 2) % 4);
                    $checkIn = $cursor->copy();
                    $checkOut = $cursor->copy()->addDays($nights);
                    $guest = $guests[($room->id + $k * 3) % $guests->count()];
                    $status = $checkOut->isPast() ? 'completed' : $statusCycle[($room->id + $k) % count($statusCycle)];
                    if ($status === 'completed' && $checkOut->isFuture()) $status = 'confirmed';
                    Booking::forceCreate([
                        'user_id' => $guest->id, 'room_id' => $room->id,
                        'check_in' => $checkIn->toDateString(), 'check_out' => $checkOut->toDateString(),
                        'guests' => min($room->capacity, 1 + (($room->id + $k) % $room->capacity)),
                        'total_price' => $nights * $room->price_per_night,
                        'status' => $status,
                        'guest_name' => $guest->name, 'guest_email' => $guest->email,
                        'guest_phone' => $guest->phone,
                        'created_at' => $checkIn->copy()->subDays(3 + $k),
                        'updated_at' => $checkIn->copy()->subDays(3 + $k),
                    ]);
                    $n++;
                    $cursor = $checkOut->copy()->addDays(12 + (($room->id * ($k + 1)) % 16));
                }
            }
        }

        if (Review::count() === 0) {
            $comments = [
                'Beautiful room, spotless and quiet. Staff were wonderful.',
                'Great value for money, breakfast was excellent.',
                'The view is amazing, we will definitely come back.',
                'Comfortable bed and fast check-in. Highly recommended.',
                'Perfect location, room exactly like the photos.',
                'Lovely Moroccan touches everywhere. A real riad feel.',
            ];
            foreach ($rooms as $i => $room) {
                for ($j = 0; $j < 2; $j++) {
                    Review::create([
                        'user_id' => $guests[($i + $j * 4) % $guests->count()]->id,
                        'room_id' => $room->id,
                        'rating' => 4 + (($i + $j) % 2),
                        'comment' => $comments[($i + $j) % count($comments)],
                    ]);
                }
            }
        }
    }
}
