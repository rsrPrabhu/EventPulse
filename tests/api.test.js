import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, validateAttendee, validateEvent } from '../server/store.js';
import { validAdminToken } from '../server/auth.js';

test('event validation rejects malformed dates, capacities, and missing fields', () => {
  assert.throws(() => validateEvent({ name: '', date: 'tomorrow', location: 'Montreal', capacity: 10 }), /Name/);
  assert.throws(() => validateEvent({ name: 'Event', date: 'not-a-date', location: 'Montreal', capacity: 10 }), /date/);
  assert.throws(() => validateEvent({ name: 'Event', date: '2026-12-06', location: 'Montreal', capacity: 0 }), /Capacity/);
  assert.equal(validateEvent({ name: 'Event', date: '2026-12-06', location: 'Montreal', capacity: 2 }).capacity, 2);
});
test('attendee validation normalizes email and rejects invalid addresses', () => {
  assert.equal(validateAttendee({ name: ' Ada ', email: ' ADA@EXAMPLE.COM ' }).email, 'ada@example.com');
  assert.throws(() => validateAttendee({ name: 'Ada', email: 'invalid' }), /email/);
});
test('admin authentication fails closed and compares configured bearer token', () => {
  const secret = 'a'.repeat(40);
  assert.equal(validAdminToken('Bearer ' + secret, secret), true);
  assert.equal(validAdminToken('Bearer wrong', secret), false);
  assert.equal(validAdminToken('Bearer ' + secret, ''), false);
  assert.equal(validAdminToken(null, secret), false);
  assert.equal(validAdminToken('Bearer ' + secret, 'short'), false);
});
test('atomic store serializes registrations, rejects duplicates, and enforces capacity', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'eventpulse-'));
  const file = join(dir, 'events.json');
  try {
    await writeFile(file, '[]\n');
    const store = createStore(file);
    const created = await store.create({ name: 'Meetup', date: '2026-12-10T14:00', location: 'Montreal', capacity: 2 });
    const eventId = created[0].id;
    const outcomes = await Promise.allSettled([
      store.register(eventId, { name: 'Ada', email: 'ada@example.com' }),
      store.register(eventId, { name: 'Grace', email: 'grace@example.com' }),
      store.register(eventId, { name: 'Duplicate', email: 'ADA@EXAMPLE.COM' }),
      store.register(eventId, { name: 'Extra', email: 'extra@example.com' })
    ]);
    assert.equal(outcomes.filter(x => x.status === 'fulfilled').length, 2);
    assert.equal(outcomes.filter(x => x.status === 'rejected').length, 2);
    const current = await store.list();
    assert.equal(current[0].attendees.length, 2);
    const attendeeId = current[0].attendees[0].id;
    await store.checkIn(eventId, attendeeId);
    const firstStamp = (await store.list())[0].attendees[0].checkedInAt;
    await store.checkIn(eventId, attendeeId);
    assert.equal((await store.list())[0].attendees[0].checkedInAt, firstStamp);
    assert.equal(JSON.parse(await readFile(file, 'utf8'))[0].attendees.length, 2);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test('missing event or attendee returns 404 without corrupting persistence', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'eventpulse-'));
  const file = join(dir, 'events.json');
  try {
    await writeFile(file, '[]\n');
    const store = createStore(file);
    await assert.rejects(store.register('missing', { name: 'Ada', email: 'ada@example.com' }), error => error.status === 404);
    await assert.rejects(store.checkIn('missing', 'missing'), error => error.status === 404);
    assert.deepEqual(await store.list(), []);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
