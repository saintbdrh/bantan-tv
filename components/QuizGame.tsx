'use client';

/* eslint-disable @next/next/no-img-element -- posters load straight from R2/Drive. */

import Link from 'next/link';
import { UIIcon } from '@/components/UIIcon';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buildQuestions, grade, publicQuestion, CATEGORY_LABELS, DIFFICULTY_LABELS, QUESTION_MS, ROUND_SIZE, STREAK_FROM, TYPE_LABELS, type PublicQuestion, type Question, type QuizMovie } from '@/lib/quiz';

type RunState = { current: number; total: number; score: number; correct: number; streak: number; bestStreak: number; finished: boolean };
type Served = { index: number; question: PublicQuestion; timeLeftMs: number };
type Feedback = { choice: number | null; correct: boolean; timedOut: boolean; points: number; answerIndex: number; fact?: string; rate?: number };
type Leader = { name: string; score: number; correct: number };
type Daily = { authenticated: boolean; day: string; available: boolean; leaders: Leader[]; players: number; rank: number | null; run: RunState | null; question: Served | null };
type Mode = 'daily' | 'practice';
type Engine = {
  play(): Promise<{ run: RunState; question: Served | null }>;
  answer(index: number, choice: number | null): Promise<Feedback & { run: RunState }>;
};

async function post<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/quiz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || 'Алдаа гарлаа.');
  return data;
}

/** Daily challenge: the server keeps the answers and the clock. */
const remoteEngine: Engine = {
  play: () => post({ action: 'play' }),
  async answer(index, choice) {
    const r = await post<{ correct: boolean; timedOut: boolean; points: number; answerIndex: number; run: RunState; fact?: string; rate?: number }>({ action: 'answer', index, choice });
    return { ...r, choice };
  },
};

/** Practice round: same rules, played in the browser, nothing saved. */
function localEngine(questions: Question[]): Engine {
  const run: RunState = { current: 0, total: questions.length, score: 0, correct: 0, streak: 0, bestStreak: 0, finished: false };
  let servedAt: number | null = null;
  return {
    async play() {
      if (run.finished) return { run: { ...run }, question: null };
      if (servedAt === null) servedAt = Date.now();
      return { run: { ...run }, question: { index: run.current, question: publicQuestion(questions[run.current]), timeLeftMs: Math.max(0, QUESTION_MS - (Date.now() - servedAt)) } };
    },
    async answer(index, choice) {
      const q = questions[index];
      const g = grade(q, choice, Date.now() - (servedAt ?? Date.now()), run.streak);
      run.score += g.points;
      run.correct += g.correct ? 1 : 0;
      run.streak = g.streak;
      run.bestStreak = Math.max(run.bestStreak, g.streak);
      run.current = index + 1;
      run.finished = run.current >= run.total;
      servedAt = null;
      return { choice, correct: g.correct, timedOut: g.timedOut, points: g.points, answerIndex: q.answerIndex, fact: q.fact, run: { ...run } };
    },
  };
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function QuizGame({ movies }: { movies: QuizMovie[] }) {
  const [daily, setDaily] = useState<Daily | null>(null);
  const [loadError, setLoadError] = useState('');
  const [mode, setMode] = useState<Mode | null>(null);
  const [run, setRun] = useState<RunState | null>(null);
  const [served, setServed] = useState<Served | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [leftMs, setLeftMs] = useState(QUESTION_MS);
  const [copied, setCopied] = useState(false);
  const engine = useRef<Engine | null>(null);
  const deadline = useRef(0);
  const answering = useRef(false);

  const loadDaily = useCallback(async () => {
    const response = await fetch('/api/quiz', { cache: 'no-store' });
    const data = (await response.json()) as Daily & { error?: string };
    if (!response.ok) throw new Error(data.error);
    setDaily(data);
    return data;
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/quiz', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const data = (await response.json()) as Daily & { error?: string };
        if (!response.ok) throw new Error(data.error);
        setDaily(data);
      })
      .catch((e) => { if (e.name !== 'AbortError') setLoadError('Өдрийн сорилын мэдээллийг ачаалж чадсангүй.'); });
    return () => controller.abort();
  }, []);

  const show = useCallback((next: { run: RunState; question: Served | null }) => {
    setRun(next.run);
    setServed(next.question);
    setFeedback(null);
    setPicked(null);
    answering.current = false;
    if (next.question) {
      deadline.current = performance.now() + next.question.timeLeftMs;
      setLeftMs(next.question.timeLeftMs);
    }
  }, []);

  const begin = useCallback(async (m: Mode) => {
    setError('');
    setBusy(true);
    try {
      if (m === 'daily') engine.current = remoteEngine;
      else {
        // Practice comes from the question bank; the catalogue is the offline fallback.
        let questions: Question[] = [];
        try {
          const response = await fetch('/api/quiz?practice=1', { cache: 'no-store' });
          if (response.ok) questions = ((await response.json()) as { questions: Question[] }).questions;
        } catch { /* fall back below */ }
        if (questions.length < 4) questions = buildQuestions(movies, crypto.getRandomValues(new Uint32Array(1))[0]);
        if (questions.length < 4) throw new Error('Асуулт бэлдэж чадсангүй. Дараа дахин оролдоно уу.');
        engine.current = localEngine(questions);
      }
      setMode(m);
      show(await engine.current.play());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Эхлүүлж чадсангүй.');
      setMode(null);
    } finally {
      setBusy(false);
    }
  }, [movies, show]);

  const choose = useCallback(async (choice: number | null) => {
    if (!engine.current || !served || feedback || answering.current) return;
    answering.current = true;
    setPicked(choice);
    setBusy(true);
    try {
      const result = await engine.current.answer(served.index, choice);
      setFeedback({ choice, correct: result.correct, timedOut: result.timedOut, points: result.points, answerIndex: result.answerIndex, fact: result.fact, rate: result.rate });
      setRun(result.run);
      if (result.run.finished && mode === 'daily') void loadDaily().catch(() => {});
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Хариултыг илгээж чадсангүй.');
      setPicked(null);
      answering.current = false;
    } finally {
      setBusy(false);
    }
  }, [served, feedback, mode, loadDaily]);

  const next = useCallback(async () => {
    if (!engine.current || !run) return;
    if (run.finished) { setServed(null); setFeedback(null); return; }
    setBusy(true);
    try { show(await engine.current.play()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Алдаа гарлаа.'); }
    finally { setBusy(false); }
  }, [run, show]);

  // Countdown; when it runs out the question counts as unanswered.
  useEffect(() => {
    if (!served || feedback) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, deadline.current - performance.now());
      setLeftMs(left);
      if (left <= 0) { window.clearInterval(timer); void choose(null); }
    }, 100);
    return () => window.clearInterval(timer);
  }, [served, feedback, choose]);

  // 1–4 answer, Enter goes on.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (served && !feedback && /^[1-4]$/.test(e.key)) { const i = Number(e.key) - 1; if (i < served.question.choices.length) void choose(i); }
      if (feedback && e.key === 'Enter') { e.preventDefault(); void next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [served, feedback, choose, next]);

  const exit = () => { setMode(null); setRun(null); setServed(null); setFeedback(null); setError(''); setCopied(false); };

  const share = async () => {
    if (!run) return;
    const label = mode === 'daily' && daily ? `өдрийн сорил ${daily.day}` : 'кино сорил';
    const text = `Bantan TV ${label}: ${run.correct}/${run.total} зөв · ${run.score.toLocaleString()} оноо${run.bestStreak >= STREAK_FROM ? ` · ${run.bestStreak} дараалан` : ''}\nТа хэдийг авах вэ? https://www.bantan.tv/quiz`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopied(true); }
    } catch { /* share sheet closed */ }
  };

  const dailyRun = daily?.run;
  const playing = mode && run && !(run.finished && !served);
  const results = mode && run?.finished && !served;
  const q = served?.question;
  const share01 = leftMs / QUESTION_MS;

  return (
    <div className="quiz-layout">
      <section className="community-panel quiz-panel" aria-live="polite">
        {!mode && (
          <div className="quiz-menu">
            <article className="quiz-mode quiz-mode--daily">
              <p className="eyebrow">ӨДРИЙН СОРИЛ · {daily?.day ?? '…'}</p>
              <h2>Өнөөдрийн 10 асуулт</h2>
              <p>Холливуд, солонгос, анимэ, монгол кино — амархнаас хэцүү рүү 10 асуулт. Хүн бүрт ижил, нэг л удаа оролцоно.</p>
              {loadError ? <p className="community-error">{loadError}</p>
                : !daily ? <p className="community-muted">Ачаалж байна…</p>
                : !daily.available ? <p className="community-muted">Өнөөдрийн сорил бэлдэгдэж байна. Дасгалаар тоглоорой.</p>
                : !daily.authenticated ? <Link className="live-button" href="/login?next=/quiz">Нэвтэрч оролцох</Link>
                : dailyRun?.finished ? <div className="quiz-done"><strong>{dailyRun.score.toLocaleString()} оноо</strong><span>{dailyRun.correct}/{dailyRun.total} зөв{daily.rank ? ` · ${daily.rank}-р байр` : ''}</span><span className="community-muted">Маргааш шинэ асуулт гарна.</span></div>
                : <button type="button" className="live-button" disabled={busy} onClick={() => void begin('daily')}>{dailyRun ? `Үргэлжлүүлэх (${dailyRun.current + 1}/${dailyRun.total})` : 'Сорилыг эхлүүлэх'}</button>}
            </article>
            <article className="quiz-mode">
              <p className="eyebrow">ДАСГАЛ</p>
              <h2>Чөлөөт тоглолт</h2>
              <p>Санамсаргүй 10 асуулт, хугацаатай. Хэдэн ч удаа тоглож болно. Оноо хадгалагдахгүй.</p>
              <button type="button" className="ghost-button" disabled={busy} onClick={() => void begin('practice')}>Дасгал тоглох</button>
            </article>
            <ul className="quiz-rules">
              <li><strong>15 сек</strong> асуулт бүрт</li>
              <li><strong>+100</strong> зөв хариулт</li>
              <li><strong>+10/сек</strong> үлдсэн секунд бүрт</li>
              <li><strong>+50</strong> {STREAK_FROM} ба түүнээс дээш дараалан</li>
            </ul>
          </div>
        )}

        {playing && q && served && run && (
          <div className="quiz-play">
            <div className="quiz-top">
              <span className="quiz-chip">{mode === 'daily' ? 'Өдрийн сорил' : 'Дасгал'}</span>
              <span>Асуулт <strong>{served.index + 1}</strong>/{run.total}</span>
              <span>Оноо <strong key={run.score} className="quiz-pop">{run.score.toLocaleString()}</strong></span>
              {run.streak >= 2 && <span className="quiz-streak"><UIIcon name="trend" size={15}/> {run.streak}</span>}
            </div>
            <div className="quiz-progress" aria-hidden="true">{Array.from({ length: run.total }, (_, i) => <span key={i} className={i < served.index ? 'done' : i === served.index ? 'now' : ''} />)}</div>
            <div className={`quiz-timer${share01 < 0.3 && !feedback ? ' is-low' : ''}`} role="timer" aria-label={`${Math.ceil(leftMs / 1000)} секунд үлдлээ`}>
              <span style={{ transform: `scaleX(${share01})` }} />
              <b>{Math.ceil(leftMs / 1000)}</b>
            </div>
            <p className="quiz-type">
              {q.category ? CATEGORY_LABELS[q.category] : TYPE_LABELS[q.type]}
              {q.difficulty && <span className={`quiz-level quiz-level--${q.difficulty}`}>{DIFFICULTY_LABELS[q.difficulty]}</span>}
            </p>
            <h2 className="quiz-prompt">{q.prompt}</h2>
            {q.clue && <p className="quiz-clue">{q.clue}</p>}
            {q.image && <div className={`quiz-image${feedback ? ' is-revealed' : ''}`}><img src={q.image} alt="Аль кино болохыг таагаарай" /></div>}
            <div className="quiz-choices">
              {q.choices.map((choice, i) => {
                const state = feedback ? (i === feedback.answerIndex ? ' is-correct' : i === feedback.choice ? ' is-wrong' : ' is-dim') : picked === i ? ' is-picked' : '';
                return (
                  <button key={i} type="button" className={`quiz-choice${state}`} disabled={!!feedback || busy} onClick={() => void choose(i)}>
                    <span className="quiz-letter">{LETTERS[i]}</span>
                    <span>{choice}</span>
                  </button>
                );
              })}
            </div>
            {feedback && (
              <div className={`quiz-feedback${feedback.correct ? ' is-correct' : ''}`} role="status">
                <strong>{feedback.correct ? (run.streak >= STREAK_FROM ? `${run.streak} дараалан!` : 'Зөв!') : feedback.timedOut ? 'Хугацаа дууслаа' : 'Буруу'}</strong>
                <span>{feedback.correct ? `+${feedback.points} оноо` : `Зөв хариулт: ${q.choices[feedback.answerIndex]}`}</span>
                {typeof feedback.rate === 'number' && <span className="quiz-rate">Тоглогчдын {feedback.rate}% зөв хариулсан</span>}
                {feedback.fact && <p className="quiz-fact"><b>Мэдсэн үү?</b> {feedback.fact}</p>}
                <button type="button" className="live-button" onClick={() => void next()} disabled={busy}>{busy ? 'Ачаалж байна…' : run.finished ? 'Дүнгээ харах' : 'Дараагийн асуулт →'}</button>
              </div>
            )}
          </div>
        )}

        {results && run && (
          <div className="quiz-results">
            <p className="eyebrow">{mode === 'daily' ? 'ӨДРИЙН СОРИЛ ДУУСЛАА' : 'ДАСГАЛ ДУУСЛАА'}</p>
            <strong className="quiz-final">{run.score.toLocaleString()}</strong>
            <p>оноо · {run.correct}/{run.total} зөв · шилдэг цуваа {run.bestStreak}</p>
            <p className="quiz-verdict">{run.correct >= 9 ? 'Жинхэнэ кино мастер!' : run.correct >= 7 ? 'Гайхалтай! Кино сайн мэддэг юм байна.' : run.correct >= 4 ? 'Сайн байна. Дахиад нэг оролдоод үзээрэй!' : 'Bantan TV-г илүү их үзэх цаг боллоо'}</p>
            {mode === 'daily' && daily?.rank && <p className="quiz-rank">Өнөөдөр {daily.players} тоглогчоос <strong>{daily.rank}-р</strong> байр</p>}
            <div className="community-actions">
              <button type="button" className="live-button" onClick={() => void share()}>{copied ? 'Хуулагдлаа' : 'Дүнгээ хуваалцах'}</button>
              <button type="button" className="ghost-button" onClick={() => void begin('practice')} disabled={busy}>Дасгал тоглох</button>
              <button type="button" className="ghost-button" onClick={exit}>Цэс рүү</button>
            </div>
          </div>
        )}

        {error && <p className="community-error" role="alert">{error}</p>}
        {mode && !results && <button type="button" className="quiz-exit" onClick={exit}>← Цэс рүү</button>}
      </section>

      <aside className="community-panel leaderboard">
        <p className="eyebrow">ӨНӨӨДРИЙН ШИЛДЭГ</p>
        <h2>Сорилын самбар</h2>
        {daily?.rank && <div className="personal-best"><span>Таны байр</span><strong>{daily.rank}</strong></div>}
        {daily?.leaders.length ? (
          <ol>{daily.leaders.map((l, i) => <li key={`${l.name}-${i}`}><span className="rank-number">{String(i + 1).padStart(2, '0')}</span><span>{l.name}<small className="quiz-leader-sub">{l.correct}/{ROUND_SIZE} зөв</small></span><strong>{l.score.toLocaleString()}</strong></li>)}</ol>
        ) : <p className="community-muted">Өнөөдрийн анхны оролцогч болоорой.</p>}
        <p className="community-muted">{daily ? `${daily.players} хүн оролцсон. ` : ''}Самбар өдөр бүр шинэчлэгдэнэ.</p>
      </aside>
    </div>
  );
}
