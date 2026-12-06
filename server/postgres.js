import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { HttpError, validateEvent, validateAttendee } from './store.js';

function mapEvent(row) {
  return {
    id: row.id, name: row.name, date: row.event_date,
    location: row.location, capacity: row.capacity,
    createdAt: new Date(row.created_at).toISOString(), attendees: []
  };
}
function mapAttendee(row) {
  return {
    id: row.attendee_id, name: row.attendee_name, email: row.email,
    checkedIn: row.checked_in,
    registeredAt: new Date(row.registered_at).toISOString(),
    ...(row.checked_in_at ? { checkedInAt: new Date(row.checked_in_at).toISOString() } : {})
  };
}
export function createPostgresStore(connectionString) {
  if (!connectionString) throw new Error('DATABASE_URL is required for PostgreSQL mode.');
  const pool = new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000 });
  async function init() {
    const sql = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
    await pool.query(sql);
  }
  async function list() {
    const { rows } = await pool.query(`
      SELECT e.id, e.name, e.event_date, e.location, e.capacity, e.created_at,
             a.id AS attendee_id, a.name AS attendee_name, a.email,
             a.checked_in, a.registered_at, a.checked_in_at
      FROM events e
      LEFT JOIN attendees a ON a.event_id = e.id
      ORDER BY e.created_at DESC, e.id, a.registered_at ASC, a.id ASC
    `);
    const events = [];
    const seen = new Map();
    for (const row of rows) {
      let event = seen.get(row.id);
      if (!event) {
        event = mapEvent(row);
        seen.set(row.id, event);
        events.push(event);
      }
      if (row.attendee_id) event.attendees.push(mapAttendee(row));
    }
    return events;
  }
  async function transaction(action) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await action(client);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      if (error.code === '23505') throw new HttpError(409, 'Email already registered.');
      if (error.code === '23503') throw new HttpError(404, 'Event not found.');
      throw error;
    } finally {
      client.release();
    }
    return list();
  }
  async function create(payload) {
    const data = validateEvent(payload);
    return transaction(async client => {
      await client.query(
        'INSERT INTO events (id, name, event_date, location, capacity) VALUES ($1, $2, $3, $4, $5)',
        [randomUUID(), data.name, data.date, data.location, data.capacity]
      );
    });
  }
  async function register(eventId, payload) {
    const data = validateAttendee(payload);
    return transaction(async client => {
      // Serialize registration attempts for the same event across all pods/processes.
      const locked = await client.query('SELECT capacity FROM events WHERE id = $1 FOR UPDATE', [eventId]);
      if (!locked.rowCount) throw new HttpError(404, 'Event not found.');
      const duplicate = await client.query(
        'SELECT 1 FROM attendees WHERE event_id = $1 AND lower(email) = $2 LIMIT 1',
        [eventId, data.email]
      );
      if (duplicate.rowCount) throw new HttpError(409, 'Email already registered.');
      const count = await client.query('SELECT count(*)::integer AS total FROM attendees WHERE event_id = $1', [eventId]);
      if (count.rows[0].total >= locked.rows[0].capacity) throw new HttpError(409, 'Event is full.');
      await client.query(
        'INSERT INTO attendees (id, event_id, name, email) VALUES ($1, $2, $3, $4)',
        [randomUUID(), eventId, data.name, data.email]
      );
    });
  }
  async function checkIn(eventId, attendeeId) {
    return transaction(async client => {
      const updated = await client.query(
        'UPDATE attendees SET checked_in = TRUE, checked_in_at = NOW() WHERE event_id = $1 AND id = $2 AND checked_in = FALSE RETURNING id',
        [eventId, attendeeId]
      );
      if (updated.rowCount) return;
      const existing = await client.query('SELECT 1 FROM attendees WHERE event_id = $1 AND id = $2', [eventId, attendeeId]);
      if (!existing.rowCount) throw new HttpError(404, 'Attendee not found.');
    });
  }
  async function close() { await pool.end(); }
  return { init, list, create, register, checkIn, close };
}
