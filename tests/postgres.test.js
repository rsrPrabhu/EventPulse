import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresStore } from '../server/postgres.js';

const url = process.env.TEST_DATABASE_URL;
const integration = url ? test : test.skip;

integration('PostgreSQL migrations, registration races, deduplication, and check-in persistence', async () => {
  const first = createPostgresStore(url);
  const second = createPostgresStore(url);
  try {
    await first.init();
    await second.init(); // migrations are repeatable
    const name = 'CI Event ' + Date.now() + '-' + Math.random().toString(36).slice(2);
    const created = await first.create({ name, date: '2026-12-10T18:00', location: 'Montreal', capacity: 2 });
    const eventId = created.find(e => e.name === name)?.id;
    assert.ok(eventId, 'new event was returned');
    const results = await Promise.allSettled([
      first.register(eventId, { name: 'Ada', email: 'ADA@example.com' }),
      second.register(eventId, { name: 'Grace', email: 'grace@example.com' }),
      first.register(eventId, { name: 'Repeat', email: 'ada@EXAMPLE.com' }),
      second.register(eventId, { name: 'Beyond capacity', email: 'extra@example.com' })
    ]);
    assert.equal(results.filter(x => x.status === 'fulfilled').length, 2);
    assert.equal(results.filter(x => x.status === 'rejected').length, 2);
    const stored = (await second.list()).find(e => e.id === eventId);
    assert.equal(stored.attendees.length, 2);
    assert.equal(new Set(stored.attendees.map(a => a.email)).size, 2);
    const attendeeId = stored.attendees[0].id;
    await first.checkIn(eventId, attendeeId);
    const checked = (await second.list()).find(e => e.id === eventId).attendees.find(a => a.id === attendeeId);
    assert.equal(checked.checkedIn, true);
    assert.ok(checked.checkedInAt);
    await second.checkIn(eventId, attendeeId);
    const repeated = (await first.list()).find(e => e.id === eventId).attendees.find(a => a.id === attendeeId);
    assert.equal(repeated.checkedInAt, checked.checkedInAt);
    await assert.rejects(first.register('00000000-0000-0000-0000-000000000000', { name: 'Nobody', email: 'nobody@example.com' }), e => e.status === 404);
    await assert.rejects(first.checkIn(eventId, '00000000-0000-0000-0000-000000000000'), e => e.status === 404);
  } finally {
    await first.close();
    await second.close();
  }
});
