import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const emptyEvent = { name: '', date: '', location: '', capacity: 25 };
const emptyRegistration = { name: '', email: '' };

function App() {
  const [events, setEvents] = useState([]);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [registration, setRegistration] = useState(emptyRegistration);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function request(url, options) {
    const response = await fetch(url, options);
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Something went wrong.');
    return body;
  }
  async function loadEvents() {
    try { setError(''); setEvents(await request('/api/events')); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadEvents(); }, []);
  useEffect(() => { if (!selectedEventId && events[0]) setSelectedEventId(events[0].id); }, [events, selectedEventId]);

  async function createEvent(event) {
    event.preventDefault();
    try {
      setEvents(await request('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(eventForm) }));
      setEventForm(emptyEvent);
    } catch (err) { setError(err.message); }
  }
  async function register(event) {
    event.preventDefault();
    if (!selectedEventId) return;
    try {
      setEvents(await request(`/api/events/${selectedEventId}/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(registration) }));
      setRegistration(emptyRegistration);
    } catch (err) { setError(err.message); }
  }
  async function checkIn(eventId, attendeeId) {
    try { setEvents(await request(`/api/events/${eventId}/attendees/${attendeeId}/check-in`, { method: 'POST' })); }
    catch (err) { setError(err.message); }
  }

  return <main>
    <section className="hero"><p className="eyebrow">DEVOPS DEMO WORKLOAD</p><h1>EventPulse</h1><p>Create events, register attendees, and track check-ins from one compact application.</p></section>
    {error && <p className="error" role="alert">{error}</p>}
    <section className="forms">
      <form onSubmit={createEvent} className="card composer"><h2>Create an event</h2>
        <label>Event name<input required value={eventForm.name} onChange={e => setEventForm({ ...eventForm, name: e.target.value })} placeholder="Platform engineering meetup" /></label>
        <label>Date and time<input required type="datetime-local" value={eventForm.date} onChange={e => setEventForm({ ...eventForm, date: e.target.value })} /></label>
        <label>Location<input required value={eventForm.location} onChange={e => setEventForm({ ...eventForm, location: e.target.value })} placeholder="Toronto" /></label>
        <label>Capacity<input required min="1" type="number" value={eventForm.capacity} onChange={e => setEventForm({ ...eventForm, capacity: e.target.value })} /></label><button type="submit">Create event</button>
      </form>
      <form onSubmit={register} className="card composer"><h2>Register an attendee</h2>
        <label>Event<select required value={selectedEventId} onChange={e => setSelectedEventId(e.target.value)} disabled={!events.length}><option value="">Select an event</option>{events.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Name<input required value={registration.name} onChange={e => setRegistration({ ...registration, name: e.target.value })} placeholder="Ada Lovelace" /></label>
        <label>Email<input required type="email" value={registration.email} onChange={e => setRegistration({ ...registration, email: e.target.value })} placeholder="ada@example.com" /></label><button type="submit" disabled={!events.length}>Register attendee</button>
      </form>
    </section>
    <section className="events" aria-live="polite"><div className="section-heading"><h2>Upcoming events</h2><span>{events.length}</span></div>
      {loading ? <p>Loading events…</p> : events.length === 0 ? <p className="empty">No events yet. Create the first one.</p> : events.map(event => {
        const checkedIn = event.attendees.filter(attendee => attendee.checkedIn).length;
        return <article className="card event" key={event.id}><div className="event-summary"><div><h3>{event.name}</h3><p>{new Date(event.date).toLocaleString()} · {event.location}</p></div><strong>{event.attendees.length}/{event.capacity} registered</strong></div><div className="attendees"><h4>Check-in status <small>{checkedIn} checked in</small></h4>{event.attendees.length === 0 ? <p className="empty">No attendees registered.</p> : event.attendees.map(attendee => <div className="attendee" key={attendee.id}><span><b>{attendee.name}</b><small>{attendee.email}</small></span>{attendee.checkedIn ? <em>Checked in</em> : <button onClick={() => checkIn(event.id, attendee.id)}>Check in</button>}</div>)}</div></article>;
      })}
    </section>
  </main>;
}
createRoot(document.getElementById('root')).render(<App />);
