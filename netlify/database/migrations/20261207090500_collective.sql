-- Cached "Collective Wing": AI reading of every public (lobby) exhibition.
CREATE TABLE collective (
  id SERIAL PRIMARY KEY,
  year INTEGER NOT NULL,
  body JSONB NOT NULL,
  show_count INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
