-- Quiz question bank: movie trivia written by the Bantan TV team on /admin
-- (starter questions from lib/quiz-seed.ts are inserted once by the server).

CREATE TABLE IF NOT EXISTS quiz_questions (
  id            TEXT PRIMARY KEY,
  prompt        TEXT NOT NULL,
  clue          TEXT,
  image         TEXT,
  choices       TEXT NOT NULL,             -- JSON array of 4 strings
  answer_index  INTEGER NOT NULL,          -- 0–3, position in choices
  difficulty    TEXT NOT NULL,             -- easy | medium | hard
  category      TEXT NOT NULL,             -- see CATEGORIES in lib/quiz.ts
  fact          TEXT,                      -- "Мэдсэн үү?" line shown after answering
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  updated_by    TEXT,
  last_used_day TEXT,                      -- last daily challenge it appeared in
  shown         INTEGER NOT NULL DEFAULT 0, -- daily answers received
  correct       INTEGER NOT NULL DEFAULT 0  -- of which right
);
CREATE INDEX IF NOT EXISTS quiz_questions_pick ON quiz_questions (active, difficulty, last_used_day);
