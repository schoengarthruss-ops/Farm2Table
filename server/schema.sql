CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY,
  chef TEXT NOT NULL,
  chef_key TEXT NOT NULL UNIQUE,      -- lower-cased, so "Sam" and "sam" are the same chef
  restaurant TEXT NOT NULL,
  salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  dishes INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 0,
  rating REAL NOT NULL DEFAULT 3,
  reviews INTEGER NOT NULL DEFAULT 0,
  prestige INTEGER NOT NULL DEFAULT 0,  -- times moved to the city
  save TEXT,
  rev INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,  -- set to 1 to take a player off the boards
  premium INTEGER NOT NULL DEFAULT 0, -- shows a badge on the boards
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS players_dishes ON players (hidden, dishes DESC);
CREATE INDEX IF NOT EXISTS players_coins ON players (hidden, coins DESC);
CREATE INDEX IF NOT EXISTS players_rating ON players (hidden, rating DESC);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  player_id INTEGER NOT NULL,
  created INTEGER NOT NULL
);
-- Premium codes (only their fingerprints) and the PCs each one is on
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
-- counters for slowing down PIN guessing and sign-up spam
CREATE TABLE IF NOT EXISTS limits (
  k TEXT NOT NULL,
  slot INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (k, slot)
);
