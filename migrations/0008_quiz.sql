-- Daily movie quiz: one shared question set per Ulaanbaatar day, and one run
-- per player per day. Answers are graded on the server (lib/quiz-server.ts).

CREATE TABLE IF NOT EXISTS quiz_daily (
  day        TEXT PRIMARY KEY,      -- YYYY-MM-DD, Asia/Ulaanbaatar
  questions  TEXT NOT NULL,         -- JSON array of lib/quiz.ts Question (with answers)
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_runs (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id),
  day         TEXT NOT NULL,
  started_at  INTEGER NOT NULL,     -- ms since epoch
  current     INTEGER NOT NULL DEFAULT 0,  -- index of the question being played
  served_at   INTEGER,              -- ms when the current question was shown; NULL between questions
  score       INTEGER NOT NULL DEFAULT 0,
  correct     INTEGER NOT NULL DEFAULT 0,
  streak      INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  answers     TEXT NOT NULL DEFAULT '[]',  -- JSON [{choice, correct, points, ms}]
  finished_at INTEGER,
  UNIQUE (user_id, day)
);
CREATE INDEX IF NOT EXISTS quiz_runs_day_score ON quiz_runs (day, score DESC) WHERE finished_at IS NOT NULL;
