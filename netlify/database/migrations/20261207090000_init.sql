-- One exhibition per person per year: their year, curated like a museum show.
CREATE TABLE exhibitions (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  owner_hash TEXT NOT NULL,
  artist TEXT NOT NULL,
  year INTEGER NOT NULL,
  title TEXT NOT NULL,
  wall_text TEXT NOT NULL,
  curator_note TEXT NOT NULL DEFAULT '',
  centerpiece INTEGER NOT NULL DEFAULT 0,
  in_lobby BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  visits INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rooms (
  id SERIAL PRIMARY KEY,
  exhibition_id INTEGER NOT NULL REFERENCES exhibitions(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  name TEXT NOT NULL,
  intro TEXT NOT NULL
);

-- Each moment the owner gave becomes a "work" with a placard and art direction.
CREATE TABLE works (
  id SERIAL PRIMARY KEY,
  exhibition_id INTEGER NOT NULL REFERENCES exhibitions(id) ON DELETE CASCADE,
  room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
  position INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  moment TEXT NOT NULL,
  title TEXT NOT NULL,
  medium TEXT NOT NULL,
  placard TEXT NOT NULL,
  palette TEXT NOT NULL,
  motif TEXT NOT NULL,
  mood INTEGER NOT NULL DEFAULT 50
);

CREATE TABLE guestbook (
  id SERIAL PRIMARY KEY,
  exhibition_id INTEGER NOT NULL REFERENCES exhibitions(id) ON DELETE CASCADE,
  work_id INTEGER REFERENCES works(id) ON DELETE CASCADE,
  visitor TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX guestbook_exhibition_idx ON guestbook (exhibition_id, created_at DESC);

CREATE TABLE rate_hits (
  bucket TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
);
