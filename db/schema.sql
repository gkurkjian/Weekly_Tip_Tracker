-- Weekly Tips database (Neon Postgres).
-- One row per server per day they worked. No row = day off.
-- "me" is the only server for now; the column is there so more servers can be added later.
--
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS tips (
  server_id  text          NOT NULL,
  day        date          NOT NULL,
  amount     numeric(10,2) NOT NULL CHECK (amount >= 0),
  updated_at timestamptz   NOT NULL DEFAULT now(),
  PRIMARY KEY (server_id, day)
);

-- Wrong password attempts, for the login guess limit (app/lib/loginGuard.js).
-- key = hashed internet address + login page. Rows older than a day are deleted.
CREATE TABLE IF NOT EXISTS login_failures (
  key text        NOT NULL,
  at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_failures_key_at ON login_failures (key, at);
