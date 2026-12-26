import { useEffect, useMemo, useState } from 'react';
import { api, listFrom, setToken } from './api';
import { demoRooms, demoBookings, demoGuests, demoAmenities, demoReviews, heroPhoto, loginPhoto } from './demoData';

const MAD = (n) => `${Number(n || 0).toLocaleString('fr-FR')} MAD`;
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const nights = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / 86400000));
const initials = (name = '?') => name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
const overlaps = (b, ci, co) => b.check_in < co && b.check_out > ci;

function Photo({ src, alt, className }) {
  const [err, setErr] = useState(false);
  if (!src || err) return <div className={`photo-fallback ${className || ''}`}>{initials(alt)}</div>;
  return <img src={src} alt={alt} className={className} onError={() => setErr(true)} loading="lazy" />;
}
const Stars = ({ value }) => (
  <span className="stars">{'★'.repeat(Math.round(value || 0))}<span className="stars-off">{'★'.repeat(5 - Math.round(value || 0))}</span></span>
);
const StatusBadge = ({ status }) => <span className={`badge badge-${status}`}>{status}</span>;
const AMENITY_ICONS = { wifi: '⌁', snowflake: '❄', coffee: '☕', waves: '≈', sun: '☀', tv: '▣',
  wine: '♢', droplets: '◍', briefcase: '▤', pool: '≋' };
const DESTINATIONS = [
  ['Marrakech', 'Medina stays & riads', 'https://images.pexels.com/photos/17649841/pexels-photo-17649841/free-photo-of-cityscape-with-view-of-the-kutubiyya-mosque-in-distance-in-marrakesh-morocco.jpeg?auto=compress&cs=tinysrgb&w=800'],
  ['Chefchaouen', 'The blue pearl', 'https://images.pexels.com/photos/18487344/pexels-photo-18487344.jpeg?auto=compress&cs=tinysrgb&w=800'],
  ['Agadir', 'Beachfront escapes', 'https://images.pexels.com/photos/28976474/pexels-photo-28976474.jpeg?auto=compress&cs=tinysrgb&w=800'],
  ['Atlas Retreats', 'Pools & mountain views', 'https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=800'],
];
const SectionHead = ({ eyebrow, title, sub, num }) => (
  <div className="section-head">{num && <span className="section-num" aria-hidden="true">{num}</span>}
    <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{sub && <p>{sub}</p>}</div></div>
);
const Marquee = ({ items }) => (
  <div className="marquee" aria-hidden="true"><div className="marquee-track">
    {[0, 1].map(k => <span className="marquee-seq" key={k}>{items.map((t, i) =>
      <span className="marquee-item" key={i}>{t}<i>✦</i></span>)}</span>)}
  </div></div>
);

export default function App() {
  const [user, setUser] = useState(null);
  const [demo, setDemo] = useState(false);
  const [view, setView] = useState('dashboard');
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [guests, setGuests] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [toast, setToast] = useState('');
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomForm, setRoomForm] = useState(null);
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3200); };
  const isAdmin = user?.role === 'admin';

  const loadDemo = () => {
    setDemo(true);
    setUser({ id: 1, name: 'Ismail Ait taleb', email: 'admin@bookora.ma', role: 'admin' });
    setRooms(structuredClone(demoRooms));
    setBookings(structuredClone(demoBookings));
    setGuests(structuredClone(demoGuests));
    setAmenities(demoAmenities);
    setReviews(demoReviews);
    setView('dashboard');
  };

  const loadApi = async (me) => {
    const [r, a] = await Promise.all([api('/rooms?per_page=100'), api('/amenities')]);
    setRooms(listFrom(r)); setAmenities(listFrom(a));
    const b = await api('/bookings?per_page=100');
    setBookings(listFrom(b));
    if (me.role === 'admin') setGuests(listFrom(await api('/guests')));
  };

  useEffect(() => {
    if (localStorage.getItem('bookora_token')) {
      api('/me').then(async ({ user: me }) => { setUser(me); await loadApi(me); }).catch(() => setToken(null));
    }
  }, []);

  const logout = async () => {
    if (!demo) { try { await api('/logout', { method: 'POST' }); } catch { /* ignore */ } }
    setToken(null); setUser(null); setDemo(false);
  };

  const stats = useMemo(() => {
    const active = bookings.filter(b => ['pending', 'confirmed', 'completed'].includes(b.status));
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = plusDays(today(), i - 6);
      const dayBookings = bookings.filter(b => (b.created_at || '').slice(0, 10) === date);
      return { date, label: new Date(date).toLocaleDateString('en', { weekday: 'short' }),
        revenue: dayBookings.filter(b => b.status !== 'cancelled').reduce((s, b) => s + Number(b.total_price), 0),
        count: dayBookings.length };
    });
    const occupied = new Set(bookings.filter(b => ['pending', 'confirmed'].includes(b.status)
      && b.check_in <= today() && b.check_out > today()).map(b => b.room_id)).size;
    return {
      revenue: active.reduce((s, b) => s + Number(b.total_price), 0),
      bookings: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      rooms: rooms.length, guests: guests.length,
      occupancy: rooms.length ? Math.round(occupied / rooms.length * 100) : 0,
      upcoming: bookings.filter(b => ['pending', 'confirmed'].includes(b.status) && b.check_in >= today())
        .sort((a, b) => a.check_in.localeCompare(b.check_in)).slice(0, 6),
      recent: [...bookings].sort((a, b) => b.id - a.id).slice(0, 6),
      days,
    };
  }, [bookings, rooms, guests]);

  const roomById = (id) => rooms.find(r => r.id === id);

  const createBooking = async (room, form) => {
    const n = nights(form.check_in, form.check_out);
    if (demo) {
      const clash = bookings.some(b => b.room_id === room.id && ['pending', 'confirmed'].includes(b.status)
        && overlaps(b, form.check_in, form.check_out));
      if (clash) throw new Error('This room is already booked for the selected dates.');
      if (form.guests > room.capacity) throw new Error(`This room sleeps ${room.capacity} guests maximum.`);
      const booking = {
        id: Math.max(0, ...bookings.map(b => b.id)) + 1, room_id: room.id, room,
        user_id: user.id, ...form, nights: n, total_price: n * room.price_per_night,
        status: 'pending', guest_name: user.name, guest_email: user.email,
        created_at: new Date().toISOString(),
      };
      setBookings([booking, ...bookings]);
      return booking;
    }
    const booking = await api('/bookings', { method: 'POST', body: JSON.stringify({ room_id: room.id, ...form }) });
    setBookings([booking, ...bookings]);
    return booking;
  };

  const setBookingStatus = async (booking, status) => {
    if (demo) {
      setBookings(bookings.map(b => b.id === booking.id ? { ...b, status } : b));
    } else if (status === 'cancelled' && !isAdmin) {
      const updated = await api(`/bookings/${booking.id}/cancel`, { method: 'POST' });
      setBookings(bookings.map(b => b.id === booking.id ? updated : b));
    } else {
      const updated = await api(`/bookings/${booking.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setBookings(bookings.map(b => b.id === booking.id ? updated : b));
    }
    notify(`Booking #${booking.id} ${status}.`);
  };

  const saveRoom = async (form) => {
    const payload = { ...form, price_per_night: Number(form.price_per_night), capacity: Number(form.capacity),
      size_sqm: form.size_sqm ? Number(form.size_sqm) : null, is_active: true };
    if (demo) {
      if (form.id) setRooms(rooms.map(r => r.id === form.id ? { ...r, ...payload } : r));
      else setRooms([...rooms, { ...payload, id: Math.max(0, ...rooms.map(r => r.id)) + 1,
        slug: payload.name.toLowerCase().replace(/\s+/g, '-'), amenities: [], average_rating: null, reviews_count: 0 }]);
    } else if (form.id) {
      const updated = await api(`/rooms/${form.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      setRooms(rooms.map(r => r.id === form.id ? updated : r));
    } else {
      const created = await api('/rooms', { method: 'POST', body: JSON.stringify(payload) });
      setRooms([...rooms, created]);
    }
    setRoomForm(null); notify('Room saved.');
  };

  const deleteRoom = async (room) => {
    if (!confirm(`Delete ${room.name}?`)) return;
    if (!demo) await api(`/rooms/${room.id}`, { method: 'DELETE' });
    setRooms(rooms.filter(r => r.id !== room.id));
    notify('Room deleted.');
  };

  if (!user) return <Auth onDemo={loadDemo} onAuth={async (me, token) => {
    setToken(token); setUser(me); setDemo(false); await loadApi(me);
  }} />;

  const nav = [
    ['dashboard', 'Dashboard', '▦'], ['explore', 'Explore Rooms', '⌂'],
    ['mybookings', 'My Bookings', '▤'], ['calendar', 'Calendar', '▦'],
    ...(isAdmin ? [['adminbookings', 'All Bookings', '☰'], ['adminrooms', 'Manage Rooms', '✎'], ['guests', 'Guests', '◎']] : []),
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo"><span className="logo-mark">B</span> Bookora</div>
        <p className="nav-label">Hotel booking</p>
        <nav>{nav.map(([key, label, icon], i) => (
          <a key={key} href="#" className={view === key ? 'active' : ''}
             onClick={(e) => { e.preventDefault(); setView(key); }}>
            <span className="nav-num">{String(i + 1).padStart(2, '0')}</span>
            <span className="nav-icon">{icon}</span>{label}
          </a>))}
        </nav>
        <div className="side-user">
          <span className="avatar">{initials(user.name)}</span>
          <div><strong>{user.name}</strong><small>{isAdmin ? 'Administrator' : 'Guest'}{demo ? ' · Demo data' : ''}</small></div>
        </div>
        <button className="logout" onClick={logout}>Log out</button>
      </aside>

      <main>
        {view === 'dashboard' && <Dashboard stats={stats} rooms={rooms} go={setView} />}
        {view === 'explore' && <Explore rooms={rooms} bookings={bookings} onSelect={setSelectedRoom} />}
        {view === 'mybookings' && (
          <BookingsTable title="My Bookings" subtitle="Your reservations"
            bookings={bookings.filter(b => b.guest_email === user.email || b.user_id === user.id)}
            roomById={roomById} onStatus={setBookingStatus} admin={false} />)}
        {view === 'adminbookings' && (
          <BookingsTable title="All Bookings" subtitle="Manage every reservation"
            bookings={bookings} roomById={roomById} onStatus={setBookingStatus} admin />)}
        {view === 'adminrooms' && (
          <AdminRooms rooms={rooms} onAdd={() => setRoomForm({ name: '', type: 'double', description: '',
            price_per_night: '', capacity: 2, size_sqm: '', beds: '', image_url: '' })}
            onEdit={setRoomForm} onDelete={deleteRoom} />)}
        {view === 'guests' && <Guests guests={guests} />}
        {view === 'calendar' && <Calendar month={calMonth} setMonth={setCalMonth} bookings={bookings} roomById={roomById} />}
      </main>

      {selectedRoom && (
        <RoomDetail room={selectedRoom} reviews={reviews.filter(r => r.room_id === selectedRoom.id)}
          onClose={() => setSelectedRoom(null)}
          onBook={async (form) => { await createBooking(selectedRoom, form); setSelectedRoom(null);
            notify('Booking created — pending confirmation.'); setView('mybookings'); }} />
      )}
      {roomForm && <RoomForm form={roomForm} onClose={() => setRoomForm(null)} onSave={saveRoom} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function Auth({ onDemo, onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: 'admin@bookora.ma', password: '', phone: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setError('');
    try {
      const data = await api(mode === 'login' ? '/login' : '/register',
        { method: 'POST', body: JSON.stringify(form) });
      await onAuth(data.user, data.token);
    } catch (err) {
      setError(err.message === 'Failed to fetch'
        ? 'Cannot reach the Laravel API. Start it locally, or explore the demo below.' : err.message);
    }
  };
  return (
    <div className="auth">
      <div className="auth-photo" style={{ backgroundImage: `url(${loginPhoto})` }}>
        <div className="auth-photo-overlay">
          <div className="logo light"><span className="logo-mark">B</span> Bookora</div>
          <span className="eyebrow light">Nº 01 — Bookora Hotels · Morocco</span><h1>Stay somewhere<br /><em>beautiful.</em></h1>
          <p>Hotel booking platform — React frontend, Laravel API, MySQL database.</p>
          <div className="auth-chips"><span>12 rooms</span><span>Morocco</span><span>MAD pricing</span></div>
        </div>
      </div>
      <div className="auth-form">
        <form onSubmit={submit}>
          <span className="eyebrow">✦ Bookora</span><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="muted">{mode === 'login' ? 'Log in to manage bookings.' : 'Register to book your stay.'}</p>
          {mode === 'register' && <label>Full name<input value={form.name} onChange={set('name')} required /></label>}
          <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
          {mode === 'register' && <label>Phone<input value={form.phone} onChange={set('phone')} /></label>}
          <label>Password<input type="password" value={form.password} onChange={set('password')} required /></label>
          {error && <div className="error">{error}</div>}
          <button className="btn primary full">{mode === 'login' ? 'Log in' : 'Register'}</button>
          <p className="muted center">
            {mode === 'login' ? 'No account yet? ' : 'Already registered? '}
            <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === 'login' ? 'register' : 'login'); }}>
              {mode === 'login' ? 'Register' : 'Log in'}</a>
          </p>
          <div className="demo-box">
            <strong>Just looking?</strong>
            <span>Explore the full platform with demo data — no account needed.</span>
            <button type="button" className="btn full" onClick={onDemo}>Explore demo</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Dashboard({ stats, go }) {
  const max = Math.max(1, ...stats.days.map(d => d.revenue));
  const kpis = [
    ['Total revenue', MAD(stats.revenue), `${stats.bookings} bookings`, '◈'],
    ['Bookings', stats.bookings, `${stats.pending} pending`, '▤'],
    ['Rooms', stats.rooms, `${stats.occupancy}% occupied tonight`, '⌂'],
    ['Guests', stats.guests, 'registered accounts', '◎'],
  ];
  return (<>
    <header className="topbar"><div><span className="eyebrow">Nº 01 — Overview</span><h1>The <em>dashboard</em></h1><p>Bookora hotel overview</p></div>
      <button className="btn primary" onClick={() => go('explore')}>New booking</button></header>
    <section className="kpis">{kpis.map(([label, value, sub, icon]) => (
      <div className="kpi" key={label}><span className="kpi-icon">{icon}</span>
        <small>{label}</small><strong>{value}</strong><div className="muted">{sub}</div></div>))}
    </section>
    <div className="grid-2">
      <section className="panel"><h2>Revenue — last 7 days</h2>
        <div className="chart">{stats.days.map(d => (
          <div className="chart-col" key={d.date}>
            <span className="chart-value">{d.revenue ? Math.round(d.revenue / 100) / 10 + 'k' : ''}</span>
            <div className="chart-bar" style={{ height: `${Math.max(4, d.revenue / max * 100)}%` }} />
            <span className="chart-label">{d.label}</span>
          </div>))}
        </div>
      </section>
      <section className="panel"><h2>Upcoming check-ins</h2>
        {stats.upcoming.length === 0 && <p className="muted">No upcoming check-ins.</p>}
        {stats.upcoming.map(b => (
          <div className="list-row" key={b.id}>
            <Photo src={b.room?.image_url} alt={b.room?.name} className="thumb" />
            <div className="grow"><strong>{b.room?.name}</strong>
              <div className="muted">{b.guest_name} · {b.check_in} → {b.check_out}</div></div>
            <StatusBadge status={b.status} />
          </div>))}
      </section>
    </div>
    <section className="panel"><h2>Recent bookings</h2>
      <table><thead><tr><th>#</th><th>Guest</th><th>Room</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>{stats.recent.map(b => (
        <tr key={b.id}><td>#{b.id}</td><td>{b.guest_name}</td><td>{b.room?.name}</td>
          <td>{b.check_in} → {b.check_out}</td><td><b>{MAD(b.total_price)}</b></td>
          <td><StatusBadge status={b.status} /></td></tr>))}
      </tbody></table>
    </section>
  </>);
}

function Explore({ rooms, bookings, onSelect }) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [checkIn, setCheckIn] = useState(plusDays(today(), 7));
  const [checkOut, setCheckOut] = useState(plusDays(today(), 9));
  const [guests, setGuests] = useState(2);
  const [useDates, setUseDates] = useState(false);

  const available = (room) => !bookings.some(b => b.room_id === room.id
    && ['pending', 'confirmed'].includes(b.status) && overlaps(b, checkIn, checkOut));
  const filtered = rooms.filter(r =>
    (type === 'all' || r.type === type)
    && r.capacity >= guests
    && (r.name + r.description).toLowerCase().includes(search.toLowerCase())
    && (!useDates || available(r)));

  return (<>
    <section className="hero" style={{ backgroundImage: `url(${heroPhoto})` }}>
      <div className="hero-overlay">
        <span className="hero-kicker">✦ The Hotel Issue — Bookora · Morocco</span>
        <h1>Find your <em>perfect</em> room</h1>
        <p>{rooms.length} rooms from single to royal suite — real availability, instant booking, breakfast included.</p>
        <div className="hero-chips"><span>★ 4.6 guest rating</span><span>Free cancellation</span><span>Pool & spa</span><span>Best price in MAD</span></div>
        <div className="search-bar">
          <label>Check-in<input type="date" value={checkIn} onChange={e => { setCheckIn(e.target.value); setUseDates(true); }} /></label>
          <label>Check-out<input type="date" value={checkOut} min={plusDays(checkIn, 1)}
            onChange={e => { setCheckOut(e.target.value); setUseDates(true); }} /></label>
          <label>Guests<select value={guests} onChange={e => setGuests(Number(e.target.value))}>
            {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
          <label className="grow">Search<input placeholder="Suite, sea view, family…"
            value={search} onChange={e => setSearch(e.target.value)} /></label>
        </div>
      </div>
    </section>
    <Marquee items={['Marrakech', 'Chefchaouen', 'Agadir', 'Atlas Retreats', 'Breakfast included', 'Free cancellation', 'Pool & spa']} />
    <SectionHead num="01" eyebrow="Our rooms" title={<>Rooms &amp; <em>suites</em></>} sub="Hand-picked rooms with real photos, honest prices and instant confirmation." />
    <div className="chips">
      {['all', 'single', 'double', 'suite', 'family'].map(t => (
        <button key={t} className={`chip ${type === t ? 'active' : ''}`} onClick={() => setType(t)}>
          {t === 'all' ? 'All rooms' : t[0].toUpperCase() + t.slice(1)}</button>))}
      <span className="muted">{filtered.length} room{filtered.length !== 1 ? 's' : ''}
        {useDates ? ` available ${checkIn} → ${checkOut}` : ''}</span>
    </div>
    <section className="room-grid">
      {filtered.map(room => (
        <article className="room-card" key={room.id} onClick={() => onSelect(room)}>
          <div className="room-photo">
            <Photo src={room.image_url} alt={room.name} />
            <span className="room-type">{room.type}</span>
            {room.average_rating && <span className="room-rating">★ {room.average_rating}</span>}
            <span className="room-price-badge">{MAD(room.price_per_night)}<small> / night</small></span>
            {useDates && <span className="room-avail">✓ Available</span>}
          </div>
          <div className="room-body">
            <div className="room-head"><h3>{room.name}</h3>
              {room.average_rating && <span className="rating">★ {room.average_rating} ({room.reviews_count})</span>}</div>
            <p className="muted clamp">{room.description}</p>
            <div className="room-meta"><span>◎ {room.capacity} guests</span><span>▦ {room.size_sqm} m²</span><span>▤ {room.beds}</span></div>
            <div className="amenity-row">{(room.amenities || []).slice(0, 5).map(a => (
              <span key={a.id} title={a.name}>{AMENITY_ICONS[a.icon] || '✦'} {a.name}</span>))}</div>
            <div className="room-foot">
              <div><strong>{MAD(room.price_per_night)}</strong><span className="muted"> / night</span></div>
              <button className="btn primary small">Book</button>
            </div>
          </div>
        </article>))}
      {filtered.length === 0 && <p className="muted">No rooms match — try different dates or fewer guests.</p>}
    </section>

    <SectionHead num="02" eyebrow="Guest favourites" title={<>Top-rated <em>stays</em></>} sub="The rooms our guests love most, rated after every stay." />
    <section className="featured-strip">
      {[...rooms].sort((a, b) => (b.average_rating || 0) - (a.average_rating || 0)).slice(0, 3).map(room => (
        <article className="featured-card" key={room.id} onClick={() => onSelect(room)}>
          <Photo src={room.image_url} alt={room.name} />
          <div className="featured-overlay">
            <span className="room-rating">★ {room.average_rating || '—'} ({room.reviews_count || 0})</span>
            <h3>{room.name}</h3>
            <p>{MAD(room.price_per_night)} <small>/ night</small> · {room.capacity} guests · {room.size_sqm} m²</p>
          </div>
        </article>))}
    </section>

    <SectionHead num="03" eyebrow="Destinations" title={<>Where to <em>next?</em></>} sub="From the medina to the Atlantic — Bookora stays across Morocco." />
    <section className="destination-strip">
      {DESTINATIONS.map(([name, sub, img]) => (
        <article className="destination-card" key={name}>
          <Photo src={img} alt={name} />
          <div className="destination-overlay"><h3>{name}</h3><p>{sub}</p></div>
        </article>))}
    </section>

    <footer className="site-footer">
      <div className="logo light"><span className="logo-mark">B</span> Bookora</div>
      <p>Hotel booking platform — React frontend, Laravel API, MySQL database.</p>
      <div className="footer-links"><span>Rooms</span><span>Bookings</span><span>Calendar</span><span>Morocco · MAD</span></div>
      <small>© Bookora — built by Ismail Ait taleb</small>
    </footer>
  </>);
}

function RoomDetail({ room, reviews, onClose, onBook }) {
  const [form, setForm] = useState({ check_in: plusDays(today(), 7), check_out: plusDays(today(), 9),
    guests: Math.min(2, room.capacity), notes: '' });
  const [error, setError] = useState('');
  const n = nights(form.check_in, form.check_out);
  const submit = async (e) => {
    e.preventDefault(); setError('');
    try { await onBook({ ...form, guests: Number(form.guests) }); }
    catch (err) { setError(err.message); }
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal wide" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <Photo src={room.image_url} alt={room.name} className="detail-photo" />
        <div className="detail-body">
          <div className="room-head"><h2>{room.name}</h2>
            {room.average_rating && <span className="rating">★ {room.average_rating} ({room.reviews_count} reviews)</span>}</div>
          <p className="muted">{room.description}</p>
          <div className="room-meta"><span>◎ {room.capacity} guests</span><span>▦ {room.size_sqm} m²</span>
            <span>▤ {room.beds}</span><span className="capitalize">⌂ {room.type}</span></div>
          <div className="amenities">{(room.amenities || []).map(a =>
            <span className="amenity" key={a.id}>{a.name}</span>)}</div>
          <form className="booking-form" onSubmit={submit}>
            <label>Check-in<input type="date" value={form.check_in} required
              onChange={e => setForm({ ...form, check_in: e.target.value })} /></label>
            <label>Check-out<input type="date" value={form.check_out} min={plusDays(form.check_in, 1)} required
              onChange={e => setForm({ ...form, check_out: e.target.value })} /></label>
            <label>Guests<select value={form.guests} onChange={e => setForm({ ...form, guests: e.target.value })}>
              {Array.from({ length: room.capacity }, (_, i) => i + 1).map(x =>
                <option key={x} value={x}>{x}</option>)}</select></label>
            <div className="booking-total">
              <span>{MAD(room.price_per_night)} × {n} night{n !== 1 ? 's' : ''}</span>
              <strong>{MAD(n * room.price_per_night)}</strong>
            </div>
            {error && <div className="error">{error}</div>}
            <button className="btn primary full" disabled={n < 1}>Confirm booking</button>
          </form>
          {reviews.length > 0 && <>
            <h3>Guest reviews</h3>
            {reviews.map(r => (
              <div className="review" key={r.id}>
                <span className="avatar small">{initials(r.user?.name)}</span>
                <div><strong>{r.user?.name}</strong> <Stars value={r.rating} />
                  <div className="muted">{r.comment}</div></div>
              </div>))}
          </>}
        </div>
      </div>
    </div>
  );
}

function BookingsTable({ title, subtitle, bookings, roomById, onStatus, admin }) {
  const [filter, setFilter] = useState('all');
  const rows = bookings.filter(b => filter === 'all' || b.status === filter)
    .sort((a, b) => b.check_in.localeCompare(a.check_in));
  return (<>
    <header className="topbar"><div><h1>{title}</h1><p>{subtitle}</p></div></header>
    <div className="chips">
      {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(s => (
        <button key={s} className={`chip ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
          {s[0].toUpperCase() + s.slice(1)}</button>))}
    </div>
    <section className="panel">
      <table><thead><tr><th>#</th><th>Room</th><th>Guest</th><th>Check-in</th><th>Check-out</th>
        <th>Nights</th><th>Total</th><th>Status</th><th></th></tr></thead>
      <tbody>{rows.map(b => { const room = b.room || roomById(b.room_id); return (
        <tr key={b.id}><td>#{b.id}</td>
          <td><div className="cell-room"><Photo src={room?.image_url} alt={room?.name} className="thumb" />{room?.name}</div></td>
          <td>{b.guest_name}<div className="muted small">{b.guest_email}</div></td>
          <td>{b.check_in}</td><td>{b.check_out}</td><td>{b.nights ?? nights(b.check_in, b.check_out)}</td>
          <td><b>{MAD(b.total_price)}</b></td><td><StatusBadge status={b.status} /></td>
          <td className="actions">
            {admin && b.status === 'pending' &&
              <button className="btn small primary" onClick={() => onStatus(b, 'confirmed')}>Confirm</button>}
            {admin && b.status === 'confirmed' &&
              <button className="btn small" onClick={() => onStatus(b, 'completed')}>Complete</button>}
            {['pending', 'confirmed'].includes(b.status) &&
              <button className="btn small danger" onClick={() => onStatus(b, 'cancelled')}>Cancel</button>}
          </td></tr>); })}
      </tbody></table>
      {rows.length === 0 && <p className="muted">No bookings here yet.</p>}
    </section>
  </>);
}

function AdminRooms({ rooms, onAdd, onEdit, onDelete }) {
  return (<>
    <header className="topbar"><div><h1>Manage Rooms</h1><p>{rooms.length} rooms in the hotel</p></div>
      <button className="btn primary" onClick={onAdd}>+ Add room</button></header>
    <section className="panel">
      <table><thead><tr><th>Room</th><th>Type</th><th>Capacity</th><th>Size</th><th>Price / night</th><th>Rating</th><th></th></tr></thead>
      <tbody>{rooms.map(r => (
        <tr key={r.id}>
          <td><div className="cell-room"><Photo src={r.image_url} alt={r.name} className="thumb" /><b>{r.name}</b></div></td>
          <td className="capitalize">{r.type}</td><td>{r.capacity} guests</td><td>{r.size_sqm} m²</td>
          <td><b>{MAD(r.price_per_night)}</b></td>
          <td>{r.average_rating ? `★ ${r.average_rating}` : '—'}</td>
          <td className="actions">
            <button className="btn small" onClick={() => onEdit(r)}>Edit</button>
            <button className="btn small danger" onClick={() => onDelete(r)}>Delete</button>
          </td></tr>))}
      </tbody></table>
    </section>
  </>);
}

function RoomForm({ form, onClose, onSave }) {
  const [data, setData] = useState(form);
  const set = (k) => (e) => setData({ ...data, [k]: e.target.value });
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={e => e.stopPropagation()}
        onSubmit={async (e) => { e.preventDefault(); await onSave(data); }}>
        <button type="button" className="modal-close" onClick={onClose}>✕</button>
        <h2>{form.id ? 'Edit room' : 'Add room'}</h2>
        {data.image_url && <Photo src={data.image_url} alt={data.name} className="detail-photo small" />}
        <label>Name<input value={data.name} onChange={set('name')} required /></label>
        <div className="form-row">
          <label>Type<select value={data.type} onChange={set('type')}>
            {['single', 'double', 'suite', 'family'].map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Price / night (MAD)<input type="number" min="0" value={data.price_per_night} onChange={set('price_per_night')} required /></label>
        </div>
        <div className="form-row">
          <label>Capacity<input type="number" min="1" max="20" value={data.capacity} onChange={set('capacity')} required /></label>
          <label>Size (m²)<input type="number" min="1" value={data.size_sqm || ''} onChange={set('size_sqm')} /></label>
        </div>
        <label>Beds<input value={data.beds || ''} onChange={set('beds')} placeholder="1 king bed" /></label>
        <label>Image URL<input value={data.image_url || ''} onChange={set('image_url')} placeholder="https://…" /></label>
        <label>Description<textarea rows="3" value={data.description || ''} onChange={set('description')} /></label>
        <button className="btn primary full">Save room</button>
      </form>
    </div>
  );
}

function Guests({ guests }) {
  return (<>
    <header className="topbar"><div><h1>Guests</h1><p>{guests.length} registered guests</p></div></header>
    <section className="panel">
      <table><thead><tr><th>Guest</th><th>Email</th><th>Phone</th><th>Bookings</th><th>Total spent</th></tr></thead>
      <tbody>{guests.map(g => (
        <tr key={g.id}>
          <td><div className="cell-room"><span className="avatar small">{initials(g.name)}</span><b>{g.name}</b></div></td>
          <td>{g.email}</td><td>{g.phone || '—'}</td><td>{g.bookings_count ?? 0}</td>
          <td><b>{MAD(g.total_spent || 0)}</b></td></tr>))}
      </tbody></table>
    </section>
  </>);
}

function Calendar({ month, setMonth, bookings, roomById }) {
  const year = month.getFullYear(), m = month.getMonth();
  const firstDay = (new Date(year, m, 1).getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const move = (n) => setMonth(new Date(year, m + n, 1));
  const dayBookings = (day) => {
    const date = `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return bookings.filter(b => ['pending', 'confirmed', 'completed'].includes(b.status)
      && b.check_in <= date && b.check_out > date);
  };
  return (<>
    <header className="topbar"><div><h1>Calendar</h1>
      <p>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</p></div>
      <div className="actions">
        <button className="btn" onClick={() => move(-1)}>← Prev</button>
        <button className="btn" onClick={() => move(1)}>Next →</button>
      </div></header>
    <section className="panel calendar">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d =>
        <div className="cal-head" key={d}>{d}</div>)}
      {cells.map((day, i) => (
        <div className={`cal-cell ${day && plusDays(today(), 0) === `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` ? 'today' : ''}`} key={i}>
          {day && <><span className="cal-day">{day}</span>
            {dayBookings(day).slice(0, 3).map(b => (
              <span className={`cal-chip cal-${b.status}`} key={b.id} title={`${b.guest_name} · ${b.check_in} → ${b.check_out}`}>
                {(b.room || roomById(b.room_id))?.name}</span>))}
            {dayBookings(day).length > 3 && <span className="muted small">+{dayBookings(day).length - 3} more</span>}
          </>}
        </div>))}
    </section>
  </>);
}
