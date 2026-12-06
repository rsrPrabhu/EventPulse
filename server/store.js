import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function stringField(value, field, limit = 160) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
    throw new HttpError(400, field + ' must contain 1-' + limit + ' characters.');
  }
  return value.trim();
}
export function validateEvent(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpError(400, 'Invalid event.');
  const name = stringField(input.name, 'Name', 120);
  const date = stringField(input.date, 'Date', 64);
  const location = stringField(input.location, 'Location');
  const capacity = Number(input.capacity);
  if (Number.isNaN(Date.parse(date))) throw new HttpError(400, 'Valid event date required.');
  if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 100000) {
    throw new HttpError(400, 'Capacity must be an integer between 1 and 100000.');
  }
  return { name, date, location, capacity };
}
export function validateAttendee(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpError(400, 'Invalid attendee.');
  const name = stringField(input.name, 'Name', 120);
  const email = stringField(input.email, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Valid email required.');
  return { name, email };
}
export function createStore(path) {
  let queue = Promise.resolve();
  async function read() {
    const events = JSON.parse(await readFile(path, 'utf8'));
    if (!Array.isArray(events)) throw new Error('Invalid events data file.');
    return events;
  }
  async function save(events) {
    await mkdir(dirname(path), { recursive: true });
    const temp = path + '.' + randomUUID() + '.tmp';
    try {
      await writeFile(temp, JSON.stringify(events, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
      await rename(temp, path);
    } finally { await rm(temp, { force: true }).catch(() => {}); }
  }
  function change(fn) {
    const operation = queue.then(async () => {
      const events = await read();
      fn(events);
      await save(events);
      return events;
    });
    queue = operation.then(() => undefined, () => undefined);
    return operation;
  }
  return {
    list: () => queue.then(read),
    create(data) {
      const valid = validateEvent(data);
      return change(events => events.unshift({ id: randomUUID(), ...valid, attendees: [], createdAt: new Date().toISOString() }));
    },
    register(id, data) {
      const valid = validateAttendee(data);
      return change(events => {
        const event = events.find(item => item.id === id);
        if (!event) throw new HttpError(404, 'Event not found.');
        if (event.attendees.some(a => a.email.toLowerCase() === valid.email)) throw new HttpError(409, 'Email already registered.');
        if (event.attendees.length >= event.capacity) throw new HttpError(409, 'Event is full.');
        event.attendees.push({ id: randomUUID(), ...valid, checkedIn: false, registeredAt: new Date().toISOString() });
      });
    },
    checkIn(eventId, attendeeId) {
      return change(events => {
        const event = events.find(item => item.id === eventId);
        if (!event) throw new HttpError(404, 'Event not found.');
        const attendee = event.attendees.find(item => item.id === attendeeId);
        if (!attendee) throw new HttpError(404, 'Attendee not found.');
        if (!attendee.checkedIn) { attendee.checkedIn = true; attendee.checkedInAt = new Date().toISOString(); }
      });
    }
  };
}
