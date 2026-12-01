'use client';

/* eslint-disable @next/next/no-img-element -- admin preview of a pasted image link. */

import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, CATEGORY_LABELS, DIFFICULTIES, DIFFICULTY_LABELS, type BankQuestion, type Category, type Difficulty, type Question } from '@/lib/quiz';

type Row = BankQuestion & { updatedAt: string; updatedBy: string | null };
type Draft = { id: string | null; prompt: string; clue: string; image: string; fact: string; choices: string[]; answerIndex: number; difficulty: Difficulty; category: Category; active: boolean };

const EMPTY: Draft = { id: null, prompt: '', clue: '', image: '', fact: '', choices: ['', '', '', ''], answerIndex: 0, difficulty: 'medium', category: 'hollywood', active: true };
const LETTERS = ['A', 'B', 'C', 'D'];

const rate = (q: Row) => (q.shown && q.shown >= 3 ? Math.round(((q.correct ?? 0) / q.shown) * 100) : null);

export function QuizAdmin() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [today, setToday] = useState<Question[]>([]);
  const [day, setDay] = useState('');
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<Difficulty | ''>('');
  const [category, setCategory] = useState<Category | ''>('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [showToday, setShowToday] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/quiz', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const data = (await response.json()) as { ok: boolean; questions: Row[]; today: Question[]; day: string; error?: string };
        if (!response.ok || !data.ok) throw new Error(data.error);
        setRows(data.questions);
        setToday(data.today);
        setDay(data.day);
      })
      .catch((e) => { if (e.name !== 'AbortError') setLoadError('Асуултуудыг ачаалж чадсангүй.'); });
    return () => controller.abort();
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter((r) =>
      (!level || r.difficulty === level) &&
      (!category || r.category === category) &&
      (!q || `${r.prompt} ${r.choices.join(' ')} ${r.fact ?? ''}`.toLowerCase().includes(q)));
  }, [rows, query, level, category]);

  const counts = useMemo(() => {
    const active = (rows ?? []).filter((r) => r.active);
    return { total: rows?.length ?? 0, active: active.length, ...Object.fromEntries(DIFFICULTIES.map((d) => [d, active.filter((r) => r.difficulty === d).length])) } as Record<string, number>;
  }, [rows]);

  const edit = (r: Row) => {
    setMessage(null);
    setDraft({ id: r.id, prompt: r.prompt, clue: r.clue ?? '', image: r.image ?? '', fact: r.fact ?? '', choices: r.choices.slice(), answerIndex: r.answerIndex, difficulty: r.difficulty, category: r.category, active: r.active });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  async function save() {
    if (!draft) return;
    setBusy(true);
    setMessage(null);
    try {
      const { id, ...body } = draft;
      const response = await fetch(id ? `/api/admin/quiz/${encodeURIComponent(id)}` : '/api/admin/quiz', {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { ok: boolean; question?: Row; error?: string };
      if (!response.ok || !data.ok || !data.question) throw new Error(data.error || 'Хадгалж чадсангүй.');
      const saved = data.question;
      setRows((list) => [saved, ...(list ?? []).filter((r) => r.id !== saved.id)]);
      setDraft(null);
      setMessage({ kind: 'ok', text: id ? 'Асуулт шинэчлэгдлээ.' : 'Шинэ асуулт нэмэгдлээ. Удахгүй өдрийн сорилд орно.' });
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : 'Хадгалж чадсангүй.' });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!draft?.id || !window.confirm('Энэ асуултыг бүр мөсөн устгах уу? Түр нуух бол «Идэвхтэй»-г болиулна уу.')) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/quiz/${encodeURIComponent(draft.id)}`, { method: 'DELETE' });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error || 'Устгаж чадсангүй.');
      setRows((list) => (list ?? []).filter((r) => r.id !== draft.id));
      setDraft(null);
      setMessage({ kind: 'ok', text: 'Асуулт устгагдлаа.' });
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : 'Устгаж чадсангүй.' });
    } finally {
      setBusy(false);
    }
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  return (
    <div className="admin-stack">
      <div className="admin-heading">
        <p className="eyebrow">Кино сорил</p>
        <h1>Асуултын сан</h1>
        <p className="admin-muted">
          Өдрийн сорил өдөр бүр эндээс 3 амархан, 4 дунд, 3 хэцүү асуултыг (удаан гараагүйгээс нь) авна.
          {rows && ` Идэвхтэй ${counts.active}/${counts.total} · амархан ${counts.easy} · дунд ${counts.medium} · хэцүү ${counts.hard}.`}
        </p>
      </div>

      {loadError && <p className="admin-error">{loadError}</p>}
      {message && <p className={message.kind === 'ok' ? 'admin-ok' : 'admin-error'} role="status">{message.text}</p>}

      {draft && (
        <section className="admin-card quiz-editor">
          <div className="admin-card__head">
            <h2>{draft.id ? 'Асуулт засах' : 'Шинэ асуулт'}</h2>
            <span className="admin-muted">Зөв хариултын өмнөх дугуйг сонгоно уу</span>
          </div>
          <label className="quiz-field">
            <span>Асуулт</span>
            <textarea className="admin-input" rows={2} maxLength={300} value={draft.prompt} onChange={(e) => set('prompt', e.target.value)} placeholder="«Титаник» (1997) киног хэн найруулсан бэ?" />
          </label>
          <div className="quiz-answers">
            {draft.choices.map((choice, i) => (
              <label key={i} className={`quiz-answer${draft.answerIndex === i ? ' is-right' : ''}`}>
                <input type="radio" name="quiz-right" checked={draft.answerIndex === i} onChange={() => set('answerIndex', i)} aria-label={`${LETTERS[i]} зөв хариулт`} />
                <span className="quiz-answer__letter">{LETTERS[i]}</span>
                <input className="admin-input" maxLength={120} value={choice} onChange={(e) => set('choices', draft.choices.map((c, j) => (j === i ? e.target.value : c)))} placeholder={i === draft.answerIndex ? 'Зөв хариулт' : 'Буруу хариулт'} />
              </label>
            ))}
          </div>
          <div className="quiz-editor__row">
            <div className="quiz-field">
              <span>Хүндийн зэрэг</span>
              <div className="quiz-segment" role="radiogroup" aria-label="Хүндийн зэрэг">
                {DIFFICULTIES.map((d) => (
                  <button key={d} type="button" role="radio" aria-checked={draft.difficulty === d} className={draft.difficulty === d ? `is-on quiz-level--${d}` : ''} onClick={() => set('difficulty', d)}>{DIFFICULTY_LABELS[d]}</button>
                ))}
              </div>
            </div>
            <label className="quiz-field">
              <span>Ангилал</span>
              <select className="admin-input" value={draft.category} onChange={(e) => set('category', e.target.value as Category)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </label>
            <label className="admin-check quiz-active">
              <input type="checkbox" checked={draft.active} onChange={(e) => set('active', e.target.checked)} /> Идэвхтэй
            </label>
          </div>
          <label className="quiz-field">
            <span>Мэдсэн үү? <em>(хариулсны дараа гарна, заавал биш)</em></span>
            <textarea className="admin-input" rows={2} maxLength={300} value={draft.fact} onChange={(e) => set('fact', e.target.value)} placeholder="Камерон дараа нь «Аватар» киногоороо өөрийнхөө рекордыг эвдсэн." />
          </label>
          <details className="quiz-more" open={!!(draft.clue || draft.image)}>
            <summary>Нэмэлт: тайлбар, зураг</summary>
            <label className="quiz-field">
              <span>Тайлбар / ишлэл <em>(асуултын доор гарна)</em></span>
              <textarea className="admin-input" rows={2} maxLength={400} value={draft.clue} onChange={(e) => set('clue', e.target.value)} />
            </label>
            <label className="quiz-field">
              <span>Зургийн холбоос <em>(https://…, бүдгэрч харагдаад хариулсны дараа тодорно)</em></span>
              <input className="admin-input" maxLength={500} value={draft.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" />
            </label>
            {/^https:\/\//.test(draft.image) && <img className="quiz-editor__preview" src={draft.image} alt="Урьдчилан харах" />}
          </details>
          <div className="admin-actions">
            <button type="button" className="live-button" disabled={busy} onClick={() => void save()}>{busy ? 'Хадгалж байна…' : 'Хадгалах'}</button>
            <button type="button" className="ghost-button" disabled={busy} onClick={() => setDraft(null)}>Болих</button>
            {draft.id && <button type="button" className="admin-link-button" disabled={busy} onClick={() => void remove()}>Устгах</button>}
          </div>
        </section>
      )}

      <section className="admin-card">
        <div className="admin-filters">
          <input type="search" className="admin-input" placeholder="Асуулт, хариултаар хайх…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Асуулт хайх" />
          <select className="admin-input quiz-filter" value={level} onChange={(e) => setLevel(e.target.value as Difficulty | '')} aria-label="Хүндийн зэрэг">
            <option value="">Бүх түвшин</option>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABELS[d]}</option>)}
          </select>
          <select className="admin-input quiz-filter" value={category} onChange={(e) => setCategory(e.target.value as Category | '')} aria-label="Ангилал">
            <option value="">Бүх ангилал</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
          </select>
          <button type="button" className="live-button" onClick={() => { setMessage(null); setDraft({ ...EMPTY, choices: ['', '', '', ''] }); }}>+ Шинэ асуулт</button>
        </div>
        {!rows && !loadError && <p className="admin-empty">Ачаалж байна…</p>}
        {rows && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Асуулт</th><th>Зөв хариулт</th><th>Түвшин</th><th>Ангилал</th><th className="num">Зөв %</th><th>Сүүлд</th><th /></tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const pct = rate(r);
                  return (
                    <tr key={r.id} className={r.active ? undefined : 'quiz-row--off'}>
                      <td>{r.prompt}{!r.active && <span className="admin-sub">Идэвхгүй</span>}</td>
                      <td>{r.choices[r.answerIndex]}</td>
                      <td><span className={`quiz-level quiz-level--${r.difficulty}`}>{DIFFICULTY_LABELS[r.difficulty]}</span></td>
                      <td>{CATEGORY_LABELS[r.category]}</td>
                      <td className="num" title={`${r.correct ?? 0}/${r.shown ?? 0}`}>{pct === null ? '—' : `${pct}%`}</td>
                      <td>{r.lastUsedDay ?? '—'}</td>
                      <td><button type="button" className="admin-add" onClick={() => edit(r)}>Засах</button></td>
                    </tr>
                  );
                })}
                {!shown.length && <tr><td colSpan={7} className="admin-empty">Асуулт олдсонгүй.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-muted quiz-hint">«Зөв %» нь өдрийн сорилд 3-аас дээш хүн хариулсны дараа гарна. 90%-иас дээш бол хэт амархан, 20%-иас доош бол хэт хэцүү гэсэн үг.</p>
      </section>

      <section className="admin-card">
        <div className="admin-card__head">
          <h2>Өнөөдрийн сорил {day && <span className="admin-muted">· {day}</span>}</h2>
          <button type="button" className="admin-link-button" onClick={() => setShowToday((v) => !v)}>{showToday ? 'Нуух' : 'Харах (хариулттай)'}</button>
        </div>
        {showToday && (today.length ? (
          <ol className="quiz-today">
            {today.map((q, i) => (
              <li key={i}>
                <span>{q.prompt}</span>
                <strong>{q.choices[q.answerIndex]}</strong>
                {q.difficulty && <span className={`quiz-level quiz-level--${q.difficulty}`}>{DIFFICULTY_LABELS[q.difficulty]}</span>}
              </li>
            ))}
          </ol>
        ) : <p className="admin-empty">Өнөөдрийн сорил бэлэн болоогүй байна.</p>)}
        <p className="admin-muted">Өнөөдрийн асуултууд өглөө анх нээгдэхэд тогтдог. Одоо засвар хийвэл маргаашийн сорилоос эхлэн нөлөөлнө.</p>
      </section>
    </div>
  );
}
