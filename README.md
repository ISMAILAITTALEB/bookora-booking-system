# Bookora — Hotel Booking System

A hotel room booking platform for Morocco: guests explore rooms with real
photos, check availability by date and book their stay; admins manage rooms,
confirm bookings and watch revenue from a dashboard.

**Stack:** React (Vite) front-end · Laravel REST API (Sanctum auth) · MySQL database

## Features

- **Auth with roles** — admin / guest, register, login, logout (Sanctum tokens)
- **Rooms** — 12 seeded rooms (single / double / suite / family) with real
  photos, MAD prices, capacity, size, beds and amenities
- **Availability search** — filter by dates, guests, type, price and text;
  rooms booked for overlapping dates are excluded automatically
- **Booking flow** — date pickers, nights × price total, capacity and
  overlap validation inside a DB transaction; cancel frees the dates
- **Admin dashboard** — revenue, bookings, occupancy tonight, 7-day revenue
  chart, upcoming check-ins, recent bookings
- **Booking management** — pending → confirmed → completed / cancelled
- **Calendar view** — month grid of every reservation
- **Reviews** — star ratings and comments per room
- **Demo mode** — the React app runs standalone with seeded demo data
  ("Explore demo" on the login screen), no backend needed

## Database schema

| Table | Description |
|---|---|
| `users` | Admins and guests (role, phone) |
| `rooms` | Name, slug, type, price/night, capacity, size, beds, photo |
| `amenities` + `room_amenities` | Wi-Fi, pool, breakfast… many-to-many with rooms |
| `bookings` | Guest, room, check-in/out, guests, total, status |
| `reviews` | Rating 1–5 and comment per room |

Availability rule: a room is unavailable when a pending/confirmed booking
overlaps the requested dates (`check_in < requested_out AND check_out > requested_in`).

## Setup

### Backend (Laravel + MySQL)

```bash
cd backend
composer install
cp .env.example .env        # DB_CONNECTION=mysql, DB_DATABASE=bookora
php artisan key:generate
# create the MySQL database first:  CREATE DATABASE bookora;
php artisan migrate --seed
php artisan serve           # http://127.0.0.1:8000
```

### Frontend (React)

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The frontend reads `VITE_API_URL` (default `http://127.0.0.1:8000/api`).
Without a running backend, use **Explore demo** on the login screen.

## Demo accounts (seeded)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@bookora.ma` | `password` |
| Guest | `ismail@bookora.ma` | `password` |

Seed data: 11 users, 12 rooms with photos, 10 amenities, 36 bookings
(past + upcoming), 24 reviews.

## API endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/register`, `/api/login` | public |
| GET | `/api/rooms` (search, type, capacity, price, check_in/check_out filters) | public |
| GET | `/api/rooms/{room}`, `/api/rooms/{room}/reviews`, `/api/amenities` | public |
| GET/POST | `/api/bookings` | guest (own) / admin (all) |
| POST | `/api/bookings/{id}/cancel` | owner / admin |
| POST/PUT/DELETE | `/api/rooms`, `/api/rooms/{id}` | admin |
| PATCH | `/api/bookings/{id}/status` | admin |
| GET | `/api/dashboard`, `/api/guests` | admin |

## Tests

```bash
cd backend && php artisan test
```

Feature tests cover auth, availability overlap logic, booking totals,
cancellation freeing dates, ownership scoping and admin-only access.
