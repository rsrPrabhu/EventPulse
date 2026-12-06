import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import client from '@prometheus-io/client';
import { createStore, HttpError } from './store.js';
import { createPostgresStore } from './postgres.js';
import { requireAdmin } from './auth.js';

const app = express();
const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const store = process.env.DATABASE_URL
  ? createPostgresStore(process.env.DATABASE_URL)
  : createStore(process.env.EVENTPULSE_DATA_FILE || join(rootDir, 'data', 'events.json'));
const registry = new client.Registry();
client.collectDefaultMetrics({ prefix: 'event_pulse_', register: registry });
const requests = new client.Counter({
  name: 'event_pulse_http_requests_total',
  help: 'API requests', labelNames: ['method', 'route', 'status_code'], registers: [registry]
});
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('X-Frame-Options', 'DENY');
  res.on('finish', () => {
    if (req.path.startsWith('/api/')) {
      requests.inc({ method: req.method, route: req.route?.path || 'unmatched', status_code: String(res.statusCode) });
    }
  });
  next();
});
app.use('/api', express.json({ limit: '16kb' }));
const handle = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(next);

app.get('/api/health', (_, res) => res.json({ status: 'ok', service: 'event-pulse' }));
app.get('/metrics', handle(async (_, res) => {
  res.type(registry.contentType).send(await registry.metrics());
}));
app.use('/api/events', requireAdmin);
app.get('/api/events', handle(async (_, res) => { res.set('Cache-Control', 'no-store').json(await store.list()); }));
app.post('/api/events', handle(async (req, res) => { res.status(201).json(await store.create(req.body)); }));
app.post('/api/events/:id/register', handle(async (req, res) => {
  res.status(201).json(await store.register(req.params.id, req.body));
}));
app.post('/api/events/:eventId/attendees/:attendeeId/check-in', handle(async (req, res) => {
  res.json(await store.checkIn(req.params.eventId, req.params.attendeeId));
}));
app.use('/api', (_, res) => res.status(404).json({ error: 'API route not found.' }));
app.use(express.static(join(rootDir, 'dist')));
app.get('*', (_, res) => res.sendFile(join(rootDir, 'dist', 'index.html')));
app.use((error, _, res, __) => {
  if (error instanceof SyntaxError && error.status === 400) return res.status(400).json({ error: 'Malformed JSON.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large.' });
  if (!(error instanceof HttpError)) console.error('Request failed:', error);
  return res.status(error instanceof HttpError ? error.status : 500).json({
    error: error instanceof HttpError ? error.message : 'Internal server error.'
  });
});

if (process.env.NODE_ENV === 'production' && (!process.env.EVENTPULSE_ADMIN_TOKEN || process.env.EVENTPULSE_ADMIN_TOKEN.length < 32)) {
  console.error('EVENTPULSE_ADMIN_TOKEN (at least 32 characters) must be configured in production.');
  process.exit(1);
}
const port = Number(process.env.PORT || 3001);
if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
try {
  if (store.init) await store.init();
  app.listen(port, () => console.log('EventPulse API listening on port ' + port));
} catch (error) {
  console.error('EventPulse database initialization failed:', error.message);
  process.exit(1);
}
