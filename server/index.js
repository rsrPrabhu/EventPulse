import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import client from '@prometheus-io/client';

const app = express();
const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const eventsPath = join(rootDir, 'data', 'events.json');
const metrics = new client.Registry();

client.collectDefaultMetrics({ prefix: 'event_pulse_', register: metrics });

const httpRequests = new client.Counter({
  name: 'event_pulse_http_requests_total',
  help: 'Total HTTP requests handled by the EventPulse API.',
  labelNames: ['method', 'route', 'status_code'],
  registers: [metrics]
});

app.use(express.json());
app.use((req, res, next) => {
  res.on('finish', () => {
    httpRequests.inc({
      method: req.method,
      route: req.route?.path || req.path,
      status_code: res.statusCode
    });
  });
  next();
});

async function readEvents() {
  return JSON.parse(await readFile(eventsPath, 'utf8'));
}
async function saveEvents(events) {
  await writeFile(eventsPath, `${JSON.stringify(events, null, 2)}\n`);
}

app.get('/api/health', (_, res) => res.json({ status: 'ok', service: 'event-pulse' }));
app.get('/metrics', async (_, res, next) => {
  try {
    res.set('Content-Type', metrics.contentType);
    res.end(await metrics.metrics());
  } catch (error) { next(error); }
});
app.get('/api/events', async (_, res, next) => { try { res.json(await readEvents()); } catch (error) { next(error); } });
app.post('/api/events', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const date = String(req.body.date || '').trim();
    const location = String(req.body.location || '').trim();
    const capacity = Number(req.body.capacity);
    if (!name || !date || !location || !Number.isInteger(capacity) || capacity < 1) {
      return res.status(400).json({ error: 'Name, date, location, and a positive capacity are required.' });
    }
    const events = await readEvents();
    events.unshift({ id: crypto.randomUUID(), name, date, location, capacity, attendees: [], createdAt: new Date().toISOString() });
    await saveEvents(events);
    res.status(201).json(events);
  } catch (error) { next(error); }
});
app.post('/api/events/:id/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!name || !email.includes('@')) return res.status(400).json({ error: 'A name and valid email are required.' });
    const events = await readEvents();
    const event = events.find(item => item.id === req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found.' });
    if (event.attendees.length >= event.capacity) return res.status(409).json({ error: 'This event is full.' });
    if (event.attendees.some(attendee => attendee.email === email)) return res.status(409).json({ error: 'This email is already registered.' });
    event.attendees.push({ id: crypto.randomUUID(), name, email, checkedIn: false, registeredAt: new Date().toISOString() });
    await saveEvents(events);
    res.status(201).json(events);
  } catch (error) { next(error); }
});
app.post('/api/events/:eventId/attendees/:attendeeId/check-in', async (req, res, next) => {
  try {
    const events = await readEvents();
    const event = events.find(item => item.id === req.params.eventId);
    const attendee = event?.attendees.find(item => item.id === req.params.attendeeId);
    if (!attendee) return res.status(404).json({ error: 'Attendee not found.' });
    attendee.checkedIn = true;
    attendee.checkedInAt = new Date().toISOString();
    await saveEvents(events);
    res.json(events);
  } catch (error) { next(error); }
});

app.use(express.static(join(rootDir, 'dist')));
app.get('*', (_, res) => res.sendFile(join(rootDir, 'dist', 'index.html')));
app.use((error, _, res, __) => { console.error(error); res.status(500).json({ error: 'Internal server error.' }); });

app.listen(process.env.PORT || 3001, () => console.log('EventPulse API listening'));
