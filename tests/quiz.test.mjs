import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuestions, grade, pointsFor, publicQuestion, seedFrom, pickDaily, seedToBank, validateBankInput, bankToQuestion, rng, QUESTION_MS, ANSWER_GRACE_MS, ROUND_SIZE, STREAK_BONUS } from '../lib/quiz.ts';
import { QUIZ_SEED } from '../lib/quiz-seed.ts';

const GENRES = ['Драма', 'Инээдмийн', 'Аймшгийн', 'Адал явдал', 'Гэмт хэрэг'];
const DAYS = ['Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан'];
const movies = Array.from({ length: 24 }, (_, i) => ({
  id: `m${i}`,
  title: `Movie ${i}`,
  localTitle: `Кино ${i}`,
  year: 1995 + i,
  genres: [GENRES[i % GENRES.length]],
  description: `Энэ бол ${i} дугаар киноны үйл явдал бөгөөд хангалттай урт тайлбар байна.`,
  imdb: 5 + (i % 10) * 0.4,
  ageRating: ['+12', '+16', '+18'][i % 3],
  poster: `https://example.test/p${i}.jpg`,
  airings: [{ day: DAYS[i % 5], start: `${String(18 + (i % 5)).padStart(2, '0')}:${i % 2 ? '30' : '00'}` }],
}));

test('a seed always builds the same round, and different days differ', () => {
  const a = buildQuestions(movies, seedFrom('bantan-quiz:2026-12-01'));
  const b = buildQuestions(movies, seedFrom('bantan-quiz:2026-12-01'));
  const c = buildQuestions(movies, seedFrom('bantan-quiz:2026-12-02'));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.length, ROUND_SIZE);
});

test('every question has four distinct choices containing the answer, and varied types', () => {
  for (let seed = 1; seed < 40; seed++) {
    const round = buildQuestions(movies, seed);
    const types = new Map();
    for (const q of round) {
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4);
      assert(q.answerIndex >= 0 && q.answerIndex < 4);
      types.set(q.type, (types.get(q.type) ?? 0) + 1);
    }
    // Only the three catalogue types are used now; all of them appear and none dominates.
    assert.equal(types.size, 3, 'plot, poster and Mongolian-title questions');
    assert(Math.max(...types.values()) <= 4, 'no type takes over the round');
  }
});

test('IMDb questions have exactly one clearly highest-rated choice', () => {
  const byName = new Map(movies.map((m) => [m.localTitle, m.imdb]));
  for (let seed = 1; seed < 60; seed++) {
    for (const q of buildQuestions(movies, seed).filter((x) => x.type === 'imdb')) {
      const best = byName.get(q.choices[q.answerIndex]);
      q.choices.forEach((c, i) => { if (i !== q.answerIndex) assert(byName.get(c) <= best - 0.4); });
    }
  }
});

test('the browser copy of a daily question has no answer', () => {
  const q = buildQuestions(movies, 7)[0];
  assert.equal('answerIndex' in publicQuestion(q), false);
});

test('scoring: base, speed bonus, streak bonus from the third in a row', () => {
  assert.equal(pointsFor(false, 0, 5), 0);
  assert.equal(pointsFor(true, 0, 1), 250);
  assert.equal(pointsFor(true, 14500, 1), 100);
  assert.equal(pointsFor(true, 2000, 3), 100 + 130 + STREAK_BONUS);
  const q = { type: 'year', prompt: '?', choices: ['a', 'b', 'c', 'd'], answerIndex: 2 };
  assert.deepEqual(grade(q, 2, 1000, 2), { correct: true, timedOut: false, points: 100 + 140 + STREAK_BONUS, streak: 3 });
  assert.deepEqual(grade(q, 1, 1000, 4), { correct: false, timedOut: false, points: 0, streak: 0 });
});

test('late or missing answers count as timed out', () => {
  const q = { type: 'year', prompt: '?', choices: ['a', 'b', 'c', 'd'], answerIndex: 0 };
  assert.equal(grade(q, null, 500, 0).timedOut, true);
  assert.equal(grade(q, 0, QUESTION_MS + ANSWER_GRACE_MS + 1, 0).correct, false);
  assert.equal(grade(q, 0, QUESTION_MS + 1000, 0).correct, true);
});

test('a tiny catalogue yields fewer questions instead of broken ones', () => {
  const round = buildQuestions(movies.slice(0, 3), 5);
  for (const q of round) assert.equal(new Set(q.choices).size, 4);
  assert.equal(buildQuestions([], 5).length, 0);
});

test('every starter question is valid, with a fact', () => {
  assert.equal(new Set(QUIZ_SEED.map((q) => q.id)).size, QUIZ_SEED.length);
  for (const seed of QUIZ_SEED) {
    const { value, errors } = validateBankInput(seedToBank(seed));
    assert.deepEqual(errors, [], seed.id);
    assert(value && seed.fact, seed.id);
  }
  for (const level of ['easy', 'medium', 'hard']) assert(QUIZ_SEED.filter((q) => q.difficulty === level).length >= 10);
});

test('admin input is checked and cleaned', () => {
  const ok = { prompt: '  Хэн найруулсан бэ?  ', choices: ['A', 'B', 'C', 'D'], answerIndex: 2, difficulty: 'easy', category: 'hollywood', fact: '' };
  assert.equal(validateBankInput(ok).value.prompt, 'Хэн найруулсан бэ?');
  assert.equal(validateBankInput(ok).value.fact, undefined);
  assert(validateBankInput({ ...ok, choices: ['A', 'a', 'C', 'D'] }).errors.length);
  assert(validateBankInput({ ...ok, choices: ['A', 'B', 'C'] }).errors.length);
  assert(validateBankInput({ ...ok, answerIndex: 4 }).errors.length);
  assert(validateBankInput({ ...ok, difficulty: 'insane' }).errors.length);
  assert(validateBankInput({ ...ok, image: 'http://x.test/a.jpg' }).errors.length);
  assert(validateBankInput(null).errors.length);
});

test('daily picks go easy to hard, 3/4/3, skipping inactive and preferring unused questions', () => {
  const bank = QUIZ_SEED.map((s) => ({ ...seedToBank(s), lastUsedDay: null }));
  bank[0] = { ...bank[0], active: false };
  const day = pickDaily(bank, 42);
  assert.deepEqual(day.map((q) => q.difficulty), ['easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'medium', 'hard', 'hard', 'hard']);
  assert(!day.some((q) => q.id === bank[0].id));
  const used = new Set(day.map((q) => q.id));
  const tomorrow = pickDaily(bank.map((b) => (used.has(b.id) ? { ...b, lastUsedDay: '2026-12-01' } : b)), 43);
  assert(!tomorrow.some((q) => used.has(q.id)), 'yesterday’s questions wait their turn');
});

test('serving a bank question shuffles choices but keeps the right answer', () => {
  const b = seedToBank(QUIZ_SEED[0]);
  const positions = new Set();
  for (let s = 1; s < 30; s++) {
    const q = bankToQuestion({ ...b, id: b.id }, rng(s));
    assert.equal(q.choices[q.answerIndex], b.choices[0]);
    positions.add(q.answerIndex);
  }
  assert(positions.size > 1);
});
