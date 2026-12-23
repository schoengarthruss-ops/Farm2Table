-- For a database made before 2.1.0. Run once.
ALTER TABLE players ADD COLUMN premium INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS codes (
  code_hash TEXT PRIMARY KEY,
  tail TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  revoked INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS code_devices (
  code_hash TEXT NOT NULL,
  device TEXT NOT NULL,
  player_id INTEGER,
  added INTEGER NOT NULL,
  PRIMARY KEY (code_hash, device)
);
