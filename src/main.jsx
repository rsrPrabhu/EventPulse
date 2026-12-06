import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const emptyEvent = { name: '', date: '', location: '', capacity: 25 };
const emptyRegistration = { name: '', email: '' };
function App() {
  const [token, setToken] = useState('');
  const [credential, setCredential] = useState('');
  const [events, setEvents] = useState([]);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [registration, setRegistration] = useState(emptyRegistration);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  async function request(url, options = {}, auth = token) {
    let response;
    try {
      response = await fetch(url, { ...options, headers: { ...options.headers, Authorization: 'Bearer ' + auth } });
    } catch { throw new Error('Unable to reach the API. Check the server connection.'); }
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || 'Request failed (' + response.status + ').');
    return body;
  }
  function publishMessage(message, failure = false) {
    setError(failure ? message : '');
    setNotice(failure ? '' : message);
  }
  async function login(e) {
    e.preventDefault();
    setLoading(true);
    publishMessage('');
    try {
      const result = await request('/api/events', {}, credential);
      setToken(credential);
      setCredential('');
      setEvents(result);
      setSelectedEventId(result[0]?.id || '');
      publishMessage('Administrator access granted.');
    } catch (err) { publishMessage(err.message, true); }
    finally { setLoading(false); }
  }
  async function refresh() {
    setLoading(true);
    try { setEvents(await request('/api/events')); publishMessage('Events refreshed.'); }
    catch (err) { publishMessage(err.message, true); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    if (!events.some(event => event.id === selectedEventId)) setSelectedEventId(events[0]?.id || '');
  }, [events, selectedEventId]);
  async function perform(fn, success) {
    if (busy) return;
    setBusy(true);
    publishMessage('');
    try { const result = await fn(); setEvents(result); publishMessage(success); }
    catch (err) { publishMessage(err.message, true); }
    finally { setBusy(false); }
  }
  async function createEvent(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    publishMessage('');
    try {
      const result = await request('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(eventForm) });
      setEvents(result);
      setSelectedEventId(result[0]?.id || '');
      setEventForm(emptyEvent);
      publishMessage('Event created.');
    } catch (err) { publishMessage(err.message, true); }
    finally { setBusy(false); }
  }
  async function register(e) {
    e.preventDefault();
    if (!selectedEventId) return;
    await perform(() => request('/api/events/' + encodeURIComponent(selectedEventId) + '/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(registration)
    }), 'Attendee registered.');
    // Clear only after a successful response, in the handler above's request.
  }
  async function registerAttendee(e) {
    e.preventDefault();
    if (!selectedEventId || busy) return;
    setBusy(true); publishMessage('');
    try {
      setEvents(await request('/api/events/' + encodeURIComponent(selectedEventId) + '/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(registration)
      }));
      setRegistration(emptyRegistration);
      publishMessage('Attendee registered.');
    } catch (err) { publishMessage(err.message, true); }
    finally { setBusy(false); }
  }
  const selected = events.find(event => event.id === selectedEventId);
  const attendees = events.reduce((count, event) => count + event.attendees.length, 0);
  const checked = events.reduce((count, event) => count + event.attendees.filter(a => a.checkedIn).length, 0);
  const filtered = events.filter(event => {
    const match = (event.name + ' ' + event.location).toLowerCase().includes(search.toLowerCase());
    return match && (filter === 'all' || (filter === 'open' ? event.attendees.length < event.capacity : event.attendees.length >= event.capacity));
  });
  return <div className="shell">
    <a className="skip" href="#content">Skip to content</a>
    <header className="topbar"><div className="brand"><span className="brand-icon">E</span> Event<span className="accent">Pulse</span></div><span className="top-label">EVENT OPERATIONS / DEMO</span></header>
    <main id="content">
      <section className="hero"><p className="eyebrow">THE EVENT OPERATIONS PLATFORM</p><h1>Bring every event <span className="accent">to life.</span></h1><p>Organize events, manage registrations and track arrivals in one place.</p></section>
      {error && <div role="alert" className="notification error">{error} <button type="button" aria-label="Dismiss error" onClick={() => setError('')}>×</button></div>}
      {notice && <div role="status" className="notification success">{notice} <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></div>}
      {!token ? <section className="card login-panel"><p className="eyebrow">ADMINISTRATOR ACCESS</p><h2>Sign in to EventPulse</h2><p>Enter the administrator token configured on the server. The token stays in memory and is never saved to your browser.</p>
        <form onSubmit={login}><label>Administrator token<input type="password" autoComplete="off" required minLength={32} value={credential} onChange={e => setCredential(e.target.value)} placeholder="Enter your administrator token" /></label><button disabled={loading} type="submit">{loading ? 'Authenticating…' : 'Open dashboard'}</button></form>
      </section> : <>
        <div className="dashboard-tools"><span className="status-dot">Administrator session</span><button className="secondary" onClick={() => { setToken(''); setEvents([]); setNotice(''); setError(''); }} type="button">Sign out</button></div>
        <section className="stats" aria-label="Overview"><div className="stat"><small>Total events</small><strong>{events.length}</strong><span>Created events</span></div><div className="stat"><small>Registrations</small><strong>{attendees}</strong><span>Registered guests</span></div><div className="stat"><small>Checked in</small><strong>{checked}</strong><span>Confirmed arrivals</span></div><div className="stat"><small>Attendance</small><strong>{attendees ? Math.round(checked / attendees * 100) : 0}%</strong><span>Check-in rate</span></div></section>
        <section className="forms" aria-label="Event actions">
          <form onSubmit={createEvent} className="card composer"><div className="card-title"><div><p className="eyebrow">01 / CREATE</p><h2>Create an event</h2></div><span aria-hidden="true">＋</span></div>
            <label>Event name<input maxLength={120} required value={eventForm.name} onChange={e => setEventForm({ ...eventForm, name: e.target.value })} placeholder="Platform engineering meetup" /></label>
            <div className="split"><label>Date and time<input required type="datetime-local" value={eventForm.date} onChange={e => setEventForm({ ...eventForm, date: e.target.value })} /></label><label>Capacity<input required min="1" max="100000" type="number" value={eventForm.capacity} onChange={e => setEventForm({ ...eventForm, capacity: e.target.value })} /></label></div>
            <label>Location<input maxLength={160} required value={eventForm.location} onChange={e => setEventForm({ ...eventForm, location: e.target.value })} placeholder="Montreal, QC" /></label>
            <button type="submit" disabled={busy}> {busy ? 'Saving…' : 'Create event →'} </button></form>
          <form onSubmit={registerAttendee} className="card composer"><div className="card-title"><div><p className="eyebrow">02 / REGISTER</p><h2>Register an attendee</h2></div><span aria-hidden="true">↗</span></div>
            <label>Choose event<select required value={selectedEventId} onChange={e => setSelectedEventId(e.target.value)} disabled={!events.length || busy}><option value="">Select an event</option>{events.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}</select></label>
            <label>Full name<input required maxLength={120} value={registration.name} onChange={e => setRegistration({ ...registration, name: e.target.value })} placeholder="Ada Lovelace" /></label>
            <label>Email address<input required type="email" maxLength={254} value={registration.email} onChange={e => setRegistration({ ...registration, email: e.target.value })} placeholder="ada@example.com" /></label>
            {selected && <p className="helper">{Math.max(0, selected.capacity - selected.attendees.length)} seats available</p>}
            <button type="submit" disabled={busy || !selected || selected.attendees.length >= selected.capacity}>{busy ? 'Saving…' : 'Register attendee →'}</button></form>
        </section>
        <section className="events" aria-labelledby="events-title"><div className="section-heading"><div><p className="eyebrow">YOUR WORKSPACE</p><h2 id="events-title">Events <span className="event-count">{events.length}</span></h2></div><button type="button" className="secondary" onClick={refresh} disabled={busy || loading}>{loading ? 'Refreshing…' : '↻ Refresh'}</button></div>
          <div className="filters"><label><span className="sr-only">Search events</span><input type="search" placeholder="Search events or location…" value={search} onChange={e => setSearch(e.target.value)} /></label><label><span className="sr-only">Filter events</span><select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All events</option><option value="open">Open registration</option><option value="full">Fully booked</option></select></label></div>
          {!events.length ? <div className="card empty">No events yet. Create the first event above.</div> : !filtered.length ? <div className="card empty">No matching events. Change your search or filter.</div> : <div className="event-grid">{filtered.map(event => {
            const checkedIn = event.attendees.filter(a => a.checkedIn).length;
            const full = event.attendees.length >= event.capacity;
            return <article className="card event" key={event.id}><div className="event-summary"><div><span className={full ? 'pill full' : 'pill'}>{full ? 'Fully booked' : 'Registration open'}</span><h3>{event.name}</h3><p>{new Date(event.date).toLocaleString()} · {event.location}</p></div><strong>{event.attendees.length}/{event.capacity} registered</strong></div>
              <div className="progress" role="progressbar" aria-label={event.name + ' registration occupancy'} aria-valuemin={0} aria-valuemax={event.capacity} aria-valuenow={event.attendees.length}><div style={{ width: Math.min(100, event.attendees.length / event.capacity * 100) + '%' }} /></div>
              <div className="attendees"><h4>Check-in status <small>{checkedIn} checked in</small></h4>{event.attendees.length === 0 ? <p className="empty-attendees">No attendees registered yet.</p> : event.attendees.map(person => <div className="attendee" key={person.id}><span><b>{person.name}</b><small>{person.email}</small></span>{person.checkedIn ? <em>✓ Checked in</em> : <button type="button" disabled={busy} onClick={() => perform(() => request('/api/events/' + encodeURIComponent(event.id) + '/attendees/' + encodeURIComponent(person.id) + '/check-in', { method: 'POST' }), person.name + ' checked in.')}>Check in</button>}</div>)}</div></article>;
          })}</div>}
        </section>
      </>}
    </main><footer>EventPulse · Event operations dashboard</footer>
  </div>;
}
createRoot(document.getElementById('root')).render(<App />);
