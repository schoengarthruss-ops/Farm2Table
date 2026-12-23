-- Run once on a database made before 1.8.0, before deploying the matching worker.js.
ALTER TABLE players ADD COLUMN prestige INTEGER NOT NULL DEFAULT 0;
