// Movie quiz rules, shared by the browser (practice rounds) and the server
// (daily challenge). Pure: no Next.js or D1 imports, so tests can load it.

export const ROUND_SIZE = 10;
export const QUESTION_MS = 15000;
/** Extra time the server allows for the answer to travel (network, slow phones). */
export const ANSWER_GRACE_MS = 1500;
export const BASE_POINTS = 100;
export const SPEED_POINTS_PER_SECOND = 10;
export const STREAK_FROM = 3;
export const STREAK_BONUS = 50;

export type QuizMovie = {
  id: string;
  title: string;
  localTitle?: string;
  year?: number;
  /** Genre names as shown on the site (Mongolian), main genre first. */
  genres: string[];
  description?: string;
  director?: string;
  cast?: string[];
  imdb?: number;
  ageRating?: string;
  poster?: string;
  /** This week's broadcasts, e.g. { day: 'Мягмар', start: '21:00' }. */
  airings?: { day: string; start: string }[];
};

export type QuestionType = 'bank' | 'year' | 'genre' | 'localTitle' | 'plot' | 'director' | 'cast' | 'imdb' | 'ageRating' | 'airing' | 'poster';

export type Question = {
  type: QuestionType;
  prompt: string;
  clue?: string;
  image?: string;
  choices: string[];
  answerIndex: number;
  /** Question-bank id (for answer statistics). */
  id?: string;
  category?: Category;
  difficulty?: Difficulty;
  /** "Did you know?" line shown after answering. */
  fact?: string;
};

/** What the browser sees during the daily challenge: no answer, no fact. */
export type PublicQuestion = Omit<Question, 'answerIndex' | 'fact' | 'id'>;

export const TYPE_LABELS: Record<QuestionType, string> = {
  bank: 'Кино мэдлэг',
  year: 'Он',
  genre: 'Төрөл',
  localTitle: 'Монгол нэр',
  plot: 'Үйл явдал',
  director: 'Найруулагч',
  cast: 'Жүжигчин',
  imdb: 'IMDb',
  ageRating: 'Насны ангилал',
  airing: 'Bantan TV эфир',
  poster: 'Постер',
};

export function publicQuestion(q: Question): PublicQuestion {
  return { type: q.type, prompt: q.prompt, clue: q.clue, image: q.image, choices: q.choices, category: q.category, difficulty: q.difficulty };
}

// ---------------------------------------------------------------- question bank

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: 'Амархан', medium: 'Дунд', hard: 'Хэцүү' };

export const CATEGORIES = ['hollywood', 'korean', 'asian', 'animation', 'mongolian', 'classic', 'oscars', 'series', 'bantan', 'general'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABELS: Record<Category, string> = {
  hollywood: 'Холливуд',
  korean: 'Солонгос',
  asian: 'Ази',
  animation: 'Хүүхэлдэйн',
  mongolian: 'Монгол',
  classic: 'Сонгодог',
  oscars: 'Оскар',
  series: 'Цуврал',
  bantan: 'Bantan TV',
  general: 'Ерөнхий',
};

/** A question as stored in the bank (and edited on /admin). */
export type BankQuestion = {
  id: string;
  prompt: string;
  clue?: string;
  image?: string;
  choices: string[];
  answerIndex: number;
  difficulty: Difficulty;
  category: Category;
  fact?: string;
  active: boolean;
  lastUsedDay?: string | null;
  shown?: number;
  correct?: number;
};

/** Starter questions: right answer first (lib/quiz-seed.ts). */
export type BankSeed = { id: string; difficulty: Difficulty; category: Category; prompt: string; choices: string[]; fact?: string; clue?: string; image?: string };

export type BankInput = Omit<BankQuestion, 'id' | 'lastUsedDay' | 'shown' | 'correct'>;

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max + 1) : '');

/** Checks a question from the admin form. Returns the cleaned value or the problems, in Mongolian. */
export function validateBankInput(input: unknown): { value?: BankInput; errors: string[] } {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const errors: string[] = [];
  const prompt = text(body.prompt, 300);
  const clue = text(body.clue, 400);
  const image = text(body.image, 500);
  const fact = text(body.fact, 300);
  const choices = Array.isArray(body.choices) ? body.choices.map((c) => text(c, 120)) : [];
  const answerIndex = typeof body.answerIndex === 'number' ? body.answerIndex : -1;
  const difficulty = body.difficulty as Difficulty;
  const category = body.category as Category;

  if (prompt.length < 5) errors.push('Асуулт хамгийн багадаа 5 тэмдэгт байна.');
  if (prompt.length > 300) errors.push('Асуулт 300 тэмдэгтээс урт байна.');
  if (clue.length > 400) errors.push('Тайлбар 400 тэмдэгтээс урт байна.');
  if (fact.length > 300) errors.push('«Мэдсэн үү?» 300 тэмдэгтээс урт байна.');
  if (choices.length !== 4 || choices.some((c) => !c)) errors.push('Дөрвөн хариулт бүгд бөглөгдсөн байх ёстой.');
  else if (choices.some((c) => c.length > 120)) errors.push('Хариулт бүр 120 тэмдэгтээс богино байна.');
  else if (new Set(choices.map((c) => c.toLowerCase())).size !== 4) errors.push('Хариултууд давхардахгүй байх ёстой.');
  if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) errors.push('Зөв хариултыг сонгоно уу.');
  if (!DIFFICULTIES.includes(difficulty)) errors.push('Хүндийн зэргийг сонгоно уу.');
  if (!CATEGORIES.includes(category)) errors.push('Ангиллыг сонгоно уу.');
  if (image && !/^https:\/\/[^\s]+$/i.test(image)) errors.push('Зургийн холбоос https:// -ээр эхэлнэ.');
  if (errors.length) return { errors };
  return {
    errors,
    value: { prompt, clue: clue || undefined, image: image || undefined, fact: fact || undefined, choices, answerIndex, difficulty, category, active: body.active !== false },
  };
}

/** A bank question ready to play: choices shuffled (deterministically for the seed). */
export function bankToQuestion(b: Pick<BankQuestion, 'id' | 'prompt' | 'clue' | 'image' | 'choices' | 'answerIndex' | 'difficulty' | 'category' | 'fact'>, random: () => number): Question {
  const order = shuffle([0, 1, 2, 3], random);
  return {
    type: 'bank',
    id: b.id,
    prompt: b.prompt,
    clue: b.clue,
    image: b.image,
    choices: order.map((i) => b.choices[i]),
    answerIndex: order.indexOf(b.answerIndex),
    difficulty: b.difficulty,
    category: b.category,
    fact: b.fact,
  };
}

/** Easy → hard: three easy, four medium, three hard. */
export const DAILY_PLAN: [Difficulty, number][] = [['easy', 3], ['medium', 4], ['hard', 3]];

/**
 * The day's questions from the bank: least recently used first (so questions
 * rotate), in an easy-to-hard order. Missing difficulties are filled from the rest.
 */
export function pickDaily(bank: BankQuestion[], seed: number, count = ROUND_SIZE): Question[] {
  const random = rng(seed);
  const pool = shuffle(bank.filter((b) => b.active), random).sort((a, b) => (a.lastUsedDay ?? '').localeCompare(b.lastUsedDay ?? ''));
  const taken = new Set<string>();
  const picked: BankQuestion[] = [];
  for (const [difficulty, n] of DAILY_PLAN) {
    for (const b of pool) {
      if (picked.filter((p) => p.difficulty === difficulty).length >= n) break;
      if (b.difficulty === difficulty && !taken.has(b.id)) { picked.push(b); taken.add(b.id); }
    }
  }
  for (const b of pool) {
    if (picked.length >= count) break;
    if (!taken.has(b.id)) { picked.push(b); taken.add(b.id); }
  }
  const rank = (d: Difficulty) => DIFFICULTIES.indexOf(d);
  return picked
    .slice(0, count)
    .sort((a, b) => rank(a.difficulty) - rank(b.difficulty))
    .map((b) => bankToQuestion(b, random));
}

/** Seed rows in bank form (right answer first). */
export function seedToBank(seed: BankSeed): BankInput & { id: string } {
  return { id: seed.id, prompt: seed.prompt, clue: seed.clue, image: seed.image, choices: seed.choices, answerIndex: 0, difficulty: seed.difficulty, category: seed.category, fact: seed.fact, active: true };
}

/** Small seeded generator (mulberry32): the same seed always builds the same quiz. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable numeric seed for a string such as a day ("2026-12-01"). */
export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const unique = (values: (string | undefined)[]) =>
  Array.from(new Set(values.map((v) => v?.trim()).filter((v): v is string => !!v)));

export const displayName = (m: QuizMovie) => m.localTitle?.trim() || m.title;

/** Four choices (answer + 3 distractors), or null when there are not enough distractors. */
function choicesWith(answer: string, distractors: (string | undefined)[], random: () => number): { choices: string[]; answerIndex: number } | null {
  const pool = unique(distractors).filter((d) => d.toLowerCase() !== answer.toLowerCase());
  if (pool.length < 3) return null;
  const choices = shuffle([answer, ...shuffle(pool, random).slice(0, 3)], random);
  return { choices, answerIndex: choices.indexOf(answer) };
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

type Maker = (m: QuizMovie, all: QuizMovie[], random: () => number) => Question | null;

const MAKERS: Record<QuestionType, Maker> = {
  bank: () => null, // bank questions come from the database, not the catalogue
  year(m, _all, random) {
    if (!m.year) return null;
    // Nearby years make it a real question; generated so small catalogues still work.
    const offsets = shuffle([-6, -4, -3, -2, -1, 1, 2, 3, 4, 5], random).slice(0, 3);
    const picked = choicesWith(String(m.year), offsets.map((o) => String(m.year! + o)), random);
    return picked && { type: 'year', prompt: `«${displayName(m)}» хэдэн онд гарсан бэ?`, ...picked };
  },
  genre(m, all, random) {
    const main = m.genres[0];
    if (!main) return null;
    const others = unique(all.flatMap((x) => x.genres)).filter((g) => !m.genres.includes(g));
    const picked = choicesWith(main, others, random);
    return picked && { type: 'genre', prompt: `«${displayName(m)}» ямар төрлийн кино вэ?`, ...picked };
  },
  localTitle(m, all, random) {
    if (!m.localTitle || m.localTitle.trim().toLowerCase() === m.title.trim().toLowerCase()) return null;
    const picked = choicesWith(m.localTitle, all.filter((x) => x.id !== m.id).map((x) => x.localTitle), random);
    return picked && { type: 'localTitle', prompt: `"${m.title}" киноны монгол нэр аль нь вэ?`, ...picked };
  },
  plot(m, all, random) {
    if (!m.description || m.description.length < 40) return null;
    const picked = choicesWith(displayName(m), all.filter((x) => x.id !== m.id).map(displayName), random);
    return picked && { type: 'plot', prompt: 'Энэ үйл явдал аль кинонд гардаг вэ?', clue: clip(m.description, 240), ...picked };
  },
  director(m, all, random) {
    if (!m.director) return null;
    const picked = choicesWith(m.director, all.map((x) => x.director), random);
    return picked && { type: 'director', prompt: `«${displayName(m)}» киног хэн найруулсан бэ?`, ...picked };
  },
  cast(m, all, random) {
    const actor = m.cast?.find(Boolean);
    if (!actor) return null;
    const without = all.filter((x) => x.id !== m.id && !x.cast?.some((c) => c.toLowerCase() === actor.toLowerCase()));
    const picked = choicesWith(displayName(m), without.map(displayName), random);
    return picked && { type: 'cast', prompt: `${actor} аль кинонд тоглосон бэ?`, ...picked };
  },
  imdb(m, all, random) {
    if (!m.imdb) return null;
    // Three clearly lower-rated films, so there is exactly one right answer.
    const lower = shuffle(all.filter((x) => x.id !== m.id && x.imdb && x.imdb <= m.imdb! - 0.4), random).slice(0, 3);
    if (lower.length < 3) return null;
    const picked = choicesWith(displayName(m), lower.map(displayName), random);
    return picked && { type: 'imdb', prompt: 'Аль кино IMDb-д хамгийн өндөр үнэлгээтэй вэ?', ...picked };
  },
  ageRating(m, all, random) {
    if (!m.ageRating) return null;
    const picked = choicesWith(m.ageRating, [...all.map((x) => x.ageRating), '0+', '+12', '+16', '+18'], random);
    return picked && { type: 'ageRating', prompt: `«${displayName(m)}» насны ямар ангилалтай вэ?`, ...picked };
  },
  airing(m, all, random) {
    const own = m.airings?.[0];
    if (!own) return null;
    const label = (a: { day: string; start: string }) => `${a.day} ${a.start}`;
    const mine = new Set(m.airings!.map(label));
    const others = all.flatMap((x) => x.airings ?? []).map(label).filter((l) => !mine.has(l));
    const picked = choicesWith(label(own), others, random);
    return picked && { type: 'airing', prompt: `«${displayName(m)}» энэ долоо хоногт Bantan TV-ээр хэзээ гарах вэ?`, ...picked };
  },
  poster(m, all, random) {
    if (!m.poster) return null;
    const picked = choicesWith(displayName(m), all.filter((x) => x.id !== m.id).map(displayName), random);
    return picked && { type: 'poster', prompt: 'Энэ постер аль киных вэ?', image: m.poster, ...picked };
  },
};

const MAX_PER_TYPE = 2;

/**
 * A round of questions from the catalogue: varied types (at most two of each),
 * a different film for each question where possible. Deterministic for a seed.
 */
/** Catalogue question types that play well (the others were too easy or pure guesses). */
export const CATALOGUE_TYPES: QuestionType[] = ['plot', 'poster', 'localTitle'];

export function buildQuestions(movies: QuizMovie[], seed: number, count = ROUND_SIZE, types: QuestionType[] = CATALOGUE_TYPES): Question[] {
  const random = rng(seed);
  const candidates = shuffle(movies.flatMap((m) => types.map((type) => ({ m, type }))), random);
  const out: Question[] = [];
  const perType = new Map<QuestionType, number>();
  const usedMovies = new Set<string>();
  const usedPrompts = new Set<string>();
  // Passes from strict to loose: varied types and films first, then a fair share
  // per type, then anything (only reached by very small catalogues).
  const fairShare = Math.ceil(count / Math.max(1, types.length));
  const passes = [
    { cap: MAX_PER_TYPE, uniqueFilm: true },
    { cap: fairShare, uniqueFilm: false },
    { cap: Infinity, uniqueFilm: false },
  ];
  for (const { cap, uniqueFilm } of passes) {
    for (const { m, type } of candidates) {
      if (out.length >= count) break;
      if ((perType.get(type) ?? 0) >= cap || (uniqueFilm && usedMovies.has(m.id))) continue;
      const q = MAKERS[type](m, movies, random);
      const key = q && `${q.prompt}|${q.clue ?? ''}|${q.image ?? ''}`;
      if (!q || !key || usedPrompts.has(key)) continue;
      out.push(q);
      usedPrompts.add(key);
      usedMovies.add(m.id);
      perType.set(type, (perType.get(type) ?? 0) + 1);
    }
  }
  return out;
}

/** Points for one right answer: base + speed bonus + streak bonus (from the third in a row). */
export function pointsFor(correct: boolean, elapsedMs: number, streak: number): number {
  if (!correct) return 0;
  const left = Math.max(0, QUESTION_MS - Math.max(0, elapsedMs));
  return BASE_POINTS + Math.floor(left / 1000) * SPEED_POINTS_PER_SECOND + (streak >= STREAK_FROM ? STREAK_BONUS : 0);
}

export type Grade = { correct: boolean; timedOut: boolean; points: number; streak: number };

/** Grades an answer (choice null = time ran out). `streak` is the streak before this answer. */
export function grade(question: Question, choice: number | null, elapsedMs: number, streak: number): Grade {
  const timedOut = choice === null || elapsedMs > QUESTION_MS + ANSWER_GRACE_MS;
  const correct = !timedOut && choice === question.answerIndex;
  const nextStreak = correct ? streak + 1 : 0;
  return { correct, timedOut, points: pointsFor(correct, elapsedMs, nextStreak), streak: nextStreak };
}
