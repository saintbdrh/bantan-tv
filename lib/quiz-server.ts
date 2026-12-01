import { randomUUID } from 'crypto';
import { getDb } from '@/lib/db';
import { genreLabel } from '@/lib/genres';
import { getMovies, withPosters } from '@/lib/movies';
import { ulaanbaatarDay } from '@/lib/admin-rules';
import { QUIZ_SEED } from '@/lib/quiz-seed';
import {
  buildQuestions, grade, pickDaily, publicQuestion, seedFrom, seedToBank, QUESTION_MS, ROUND_SIZE,
  type BankInput, type BankQuestion, type BankSeed, type Category, type Difficulty, type PublicQuestion, type Question, type QuizMovie,
} from '@/lib/quiz';
import type { Movie } from '@/types';

/** The fields the catalogue questions need, in the shape lib/quiz.ts expects. */
export function toQuizMovies(movies: Movie[]): QuizMovie[] {
  return movies.map((m) => ({
    id: m.id,
    title: m.title,
    localTitle: m.localTitle,
    year: m.year,
    genres: m.genres.map(genreLabel),
    description: m.description,
    director: m.director,
    cast: m.cast,
    imdb: m.imdb,
    ageRating: m.ageRating,
    poster: m.poster || undefined,
    airings: m.airings?.map((a) => ({ day: a.day, start: a.start })),
  }));
}

export const quizDay = () => ulaanbaatarDay();

// ---------------------------------------------------------------- question bank

type BankRow = {
  id: string; prompt: string; clue: string | null; image: string | null; choices: string; answer_index: number;
  difficulty: Difficulty; category: Category; fact: string | null; active: number; last_used_day: string | null;
  shown: number; correct: number; updated_at: string; updated_by: string | null;
};
export type AdminBankQuestion = BankQuestion & { updatedAt: string; updatedBy: string | null };

const fromRow = (r: BankRow): AdminBankQuestion => ({
  id: r.id,
  prompt: r.prompt,
  clue: r.clue ?? undefined,
  image: r.image ?? undefined,
  choices: JSON.parse(r.choices) as string[],
  answerIndex: r.answer_index,
  difficulty: r.difficulty,
  category: r.category,
  fact: r.fact ?? undefined,
  active: !!r.active,
  lastUsedDay: r.last_used_day,
  shown: r.shown,
  correct: r.correct,
  updatedAt: r.updated_at,
  updatedBy: r.updated_by,
});

const SEEDED_KEY = 'quiz_seeded';

/** Inserts the starter questions the first time the bank is used (never again, even if they are deleted). */
async function ensureSeeded() {
  const db = await getDb();
  const done = await db.prepare('SELECT 1 AS x FROM site_settings WHERE key = ?').bind(SEEDED_KEY).first();
  if (done) return;
  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO quiz_questions (id, prompt, clue, image, choices, answer_index, difficulty, category, fact, active, created_at, updated_at, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'starter') ON CONFLICT(id) DO NOTHING`
  );
  const rows = (QUIZ_SEED as BankSeed[]).map(seedToBank);
  await db.batch([
    ...rows.map((q) => insert.bind(q.id, q.prompt, q.clue ?? null, q.image ?? null, JSON.stringify(q.choices), q.answerIndex, q.difficulty, q.category, q.fact ?? null, now, now)),
    db.prepare(`INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES (?, 'true', ?, 'starter') ON CONFLICT(key) DO NOTHING`).bind(SEEDED_KEY, now),
  ]);
}

export async function listBank(): Promise<AdminBankQuestion[]> {
  await ensureSeeded();
  const db = await getDb();
  const { results } = await db.prepare('SELECT * FROM quiz_questions ORDER BY updated_at DESC').all<BankRow>();
  return results.map(fromRow);
}

export async function createQuestion(input: BankInput, by: string): Promise<AdminBankQuestion> {
  const db = await getDb();
  const id = randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO quiz_questions (id, prompt, clue, image, choices, answer_index, difficulty, category, fact, active, created_at, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, input.prompt, input.clue ?? null, input.image ?? null, JSON.stringify(input.choices), input.answerIndex, input.difficulty, input.category, input.fact ?? null, input.active ? 1 : 0, now, now, by)
    .run();
  return (await getQuestion(id))!;
}

export async function getQuestion(id: string): Promise<AdminBankQuestion | null> {
  const db = await getDb();
  const row = await db.prepare('SELECT * FROM quiz_questions WHERE id = ?').bind(id).first<BankRow>();
  return row ? fromRow(row) : null;
}

/** Edits a question. Changing the answer or wording resets its statistics. */
export async function updateQuestion(id: string, input: BankInput, by: string): Promise<AdminBankQuestion | null> {
  const before = await getQuestion(id);
  if (!before) return null;
  const changed = before.prompt !== input.prompt || before.answerIndex !== input.answerIndex || before.choices.join('\n') !== input.choices.join('\n');
  const db = await getDb();
  await db
    .prepare(
      `UPDATE quiz_questions SET prompt = ?, clue = ?, image = ?, choices = ?, answer_index = ?, difficulty = ?, category = ?, fact = ?, active = ?,
         updated_at = ?, updated_by = ?, shown = CASE WHEN ? THEN 0 ELSE shown END, correct = CASE WHEN ? THEN 0 ELSE correct END
       WHERE id = ?`
    )
    .bind(input.prompt, input.clue ?? null, input.image ?? null, JSON.stringify(input.choices), input.answerIndex, input.difficulty, input.category, input.fact ?? null, input.active ? 1 : 0, new Date().toISOString(), by, changed ? 1 : 0, changed ? 1 : 0, id)
    .run();
  return getQuestion(id);
}

export async function deleteQuestion(id: string): Promise<boolean> {
  const db = await getDb();
  const result = await db.prepare('DELETE FROM quiz_questions WHERE id = ?').bind(id).run();
  return !!result.meta.changes;
}

async function activeBank(): Promise<BankQuestion[]> {
  await ensureSeeded();
  const db = await getDb();
  const { results } = await db.prepare('SELECT * FROM quiz_questions WHERE active = 1').all<BankRow>();
  return results.map(fromRow);
}

async function catalogueQuestions(seed: number, count: number): Promise<Question[]> {
  if (count <= 0) return [];
  return buildQuestions(toQuizMovies(withPosters(await getMovies())), seed, count);
}

// ---------------------------------------------------------------- daily set

/**
 * Today's shared question set: from the bank (easy → hard, least recently used
 * first), topped up with Bantan catalogue questions if the bank is too small.
 * Stored on first use, so later edits to the bank don't change today's quiz.
 */
export async function getDailySet(day: string): Promise<Question[]> {
  const db = await getDb();
  const read = async () => {
    const row = await db.prepare('SELECT questions FROM quiz_daily WHERE day = ?').bind(day).first<{ questions: string }>();
    return row ? (JSON.parse(row.questions) as Question[]) : null;
  };
  const existing = await read();
  if (existing) return existing;
  const seed = seedFrom(`bantan-quiz:${day}`);
  const fromBank = pickDaily(await activeBank(), seed);
  const questions = [...fromBank, ...(await catalogueQuestions(seed, ROUND_SIZE - fromBank.length))].slice(0, ROUND_SIZE);
  if (questions.length < ROUND_SIZE) return questions; // not enough material: don't freeze it for the day
  const stored = await db
    .prepare('INSERT INTO quiz_daily (day, questions, created_at) VALUES (?, ?, ?) ON CONFLICT(day) DO NOTHING')
    .bind(day, JSON.stringify(questions), new Date().toISOString())
    .run();
  const ids = questions.map((q) => q.id).filter((id): id is string => !!id);
  if (stored.meta.changes && ids.length) {
    await db.prepare(`UPDATE quiz_questions SET last_used_day = ? WHERE id IN (${ids.map(() => '?').join(',')})`).bind(day, ...ids).run();
  }
  return (await read()) ?? questions;
}

/** A practice round (answers included, played in the browser). Never contains today's daily questions. */
export async function practiceSet(day: string): Promise<Question[]> {
  const today = new Set((await getDailySet(day)).map((q) => q.id).filter(Boolean));
  const seed = Math.floor(Math.random() * 2 ** 32);
  const bank = (await activeBank()).filter((b) => !today.has(b.id)).map((b) => ({ ...b, lastUsedDay: null }));
  const fromBank = pickDaily(bank, seed);
  return [...fromBank, ...(await catalogueQuestions(seed, ROUND_SIZE - fromBank.length))].slice(0, ROUND_SIZE);
}

// ---------------------------------------------------------------- runs

type RunRow = {
  id: string; current: number; served_at: number | null; score: number; correct: number;
  streak: number; best_streak: number; answers: string; finished_at: number | null;
};

export type RunView = { current: number; total: number; score: number; correct: number; streak: number; bestStreak: number; finished: boolean };
export type ServedQuestion = { index: number; question: PublicQuestion; timeLeftMs: number };

const view = (run: RunRow, total: number): RunView => ({
  current: run.current, total, score: run.score, correct: run.correct, streak: run.streak, bestStreak: run.best_streak, finished: run.finished_at !== null,
});

async function loadRun(userId: string, day: string): Promise<RunRow | null> {
  const db = await getDb();
  return db
    .prepare('SELECT id, current, served_at, score, correct, streak, best_streak, answers, finished_at FROM quiz_runs WHERE user_id = ? AND day = ?')
    .bind(userId, day)
    .first<RunRow>();
}

/** The player's run today (without starting one). */
export async function currentRun(userId: string, day: string, total: number) {
  const run = await loadRun(userId, day);
  if (!run) return { run: null, question: null };
  return { run: view(run, total), question: run.served_at !== null && run.finished_at === null ? await served(run, day) : null };
}

async function served(run: RunRow, day: string): Promise<ServedQuestion | null> {
  const q = (await getDailySet(day))[run.current];
  if (!q || run.served_at === null) return null;
  return { index: run.current, question: publicQuestion(q), timeLeftMs: Math.max(0, QUESTION_MS - (Date.now() - run.served_at)) };
}

/**
 * Starts (or resumes) today's run and shows the current question. The question's
 * clock starts on the server the first time it is shown; a reload does not reset it.
 */
export async function play(userId: string, day: string) {
  const db = await getDb();
  const set = await getDailySet(day);
  if (set.length < ROUND_SIZE) throw new Error('QUIZ_UNAVAILABLE');
  await db
    .prepare('INSERT INTO quiz_runs (id, user_id, day, started_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, day) DO NOTHING')
    .bind(randomUUID(), userId, day, Date.now())
    .run();
  let run = (await loadRun(userId, day))!;
  if (run.finished_at === null && run.served_at === null) {
    await db.prepare('UPDATE quiz_runs SET served_at = ? WHERE id = ? AND served_at IS NULL AND current = ?').bind(Date.now(), run.id, run.current).run();
    run = (await loadRun(userId, day))!;
  }
  return { run: view(run, set.length), question: run.finished_at === null ? await served(run, day) : null };
}

export type AnswerResult = {
  correct: boolean; timedOut: boolean; points: number; answerIndex: number; run: RunView;
  fact?: string;
  /** Share of daily players who got this question right (0–100), when known. */
  rate?: number;
};

/** Grades the answer to the question on screen (choice null = time ran out). */
export async function answer(userId: string, day: string, index: number, choice: number | null): Promise<AnswerResult> {
  const db = await getDb();
  const set = await getDailySet(day);
  const run = await loadRun(userId, day);
  if (!run || run.finished_at !== null || run.served_at === null || run.current !== index) throw new Error('QUIZ_STALE');
  const question = set[index];
  if (!question) throw new Error('QUIZ_STALE');
  const elapsed = Date.now() - run.served_at;
  const result = grade(question, choice, elapsed, run.streak);
  const answers = JSON.parse(run.answers) as unknown[];
  answers.push({ choice, correct: result.correct, points: result.points, ms: elapsed });
  const next = index + 1;
  const finished = next >= set.length ? Date.now() : null;
  const update = await db
    .prepare(
      `UPDATE quiz_runs SET current = ?, served_at = NULL, score = score + ?, correct = correct + ?, streak = ?,
         best_streak = MAX(best_streak, ?), answers = ?, finished_at = ?
       WHERE id = ? AND current = ? AND served_at = ?`
    )
    .bind(next, result.points, result.correct ? 1 : 0, result.streak, result.streak, JSON.stringify(answers), finished, run.id, index, run.served_at)
    .run();
  if (!update.meta.changes) throw new Error('QUIZ_STALE'); // answered twice at once
  let rate: number | undefined;
  if (question.id) {
    const stats = await db
      .prepare('UPDATE quiz_questions SET shown = shown + 1, correct = correct + ? WHERE id = ? RETURNING shown, correct')
      .bind(result.correct ? 1 : 0, question.id)
      .first<{ shown: number; correct: number }>();
    if (stats && stats.shown >= 3) rate = Math.round((stats.correct / stats.shown) * 100);
  }
  const after = (await loadRun(userId, day))!;
  return { correct: result.correct, timedOut: result.timedOut, points: result.points, answerIndex: question.answerIndex, run: view(after, set.length), fact: question.fact, rate };
}

export type QuizLeader = { name: string; score: number; correct: number };

export async function leaders(day: string, userId: string | null) {
  const db = await getDb();
  const top = await db
    .prepare(
      `SELECT u.full_name AS name, r.score, r.correct FROM quiz_runs r JOIN users u ON u.id = r.user_id
       WHERE r.day = ? AND r.finished_at IS NOT NULL ORDER BY r.score DESC, r.finished_at ASC LIMIT 10`
    )
    .bind(day)
    .all<QuizLeader>();
  const players = await db.prepare('SELECT COUNT(*) AS n FROM quiz_runs WHERE day = ? AND finished_at IS NOT NULL').bind(day).first<{ n: number }>();
  let rank: number | null = null;
  if (userId) {
    const mine = await db.prepare('SELECT score, finished_at FROM quiz_runs WHERE day = ? AND user_id = ? AND finished_at IS NOT NULL').bind(day, userId).first<{ score: number; finished_at: number }>();
    if (mine) {
      const ahead = await db
        .prepare('SELECT COUNT(*) AS n FROM quiz_runs WHERE day = ? AND finished_at IS NOT NULL AND (score > ? OR (score = ? AND finished_at < ?))')
        .bind(day, mine.score, mine.score, mine.finished_at)
        .first<{ n: number }>();
      rank = (ahead?.n ?? 0) + 1;
    }
  }
  return { leaders: top.results, players: players?.n ?? 0, rank };
}
