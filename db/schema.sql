-- EventPulse PostgreSQL schema. Safe to apply repeatedly.
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY,
  name VARCHAR(120) NOT NULL CHECK (length(trim(name)) > 0),
  event_date TEXT NOT NULL CHECK (length(trim(event_date)) > 0),
  location VARCHAR(160) NOT NULL CHECK (length(trim(location)) > 0),
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 100000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendees (
  id UUID PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL CHECK (length(trim(name)) > 0),
  email VARCHAR(254) NOT NULL CHECK (length(trim(email)) > 0),
  checked_in BOOLEAN NOT NULL DEFAULT FALSE,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  checked_in_at TIMESTAMPTZ,
  CONSTRAINT attendees_checked_at_consistency CHECK (checked_in = (checked_in_at IS NOT NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS attendees_event_email_unique ON attendees (event_id, lower(email));
CREATE INDEX IF NOT EXISTS attendees_event_id_idx ON attendees (event_id);
CREATE INDEX IF NOT EXISTS events_created_at_idx ON events (created_at DESC, id);
