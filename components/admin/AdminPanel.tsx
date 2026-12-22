'use client';

/* eslint-disable @next/next/no-img-element -- thumbnails load straight from R2/Drive
   so the admin page does not spend Cloudflare Images transformations. */

import Link from 'next/link';
import { UIIcon } from '@/components/UIIcon';
import { useMemo, useState } from 'react';
import type { AdminUser } from '@/lib/admin';
import type { AdminBookingRow, AdminStats, AdminUserRow, HeroSetting } from '@/lib/admin-data';
import { MAX_HERO_SLIDES } from '@/lib/admin-rules';
import { QuizAdmin } from '@/components/admin/QuizAdmin';

export type AdminMovie = {
  id: string;
  title: string;
  localTitle: string | null;
  year: number | null;
  image: string;
  poster: string;
  trailer: 'r2' | 'drive' | 'youtube' | null;
};

type Props = {
  admin: AdminUser;
  stats: AdminStats;
  users: AdminUserRow[];
  bookings: AdminBookingRow[];
  movies: AdminMovie[];
  hero: HeroSetting;
  autoHeroIds: string[];
};

type Tab = 'overview' | 'hero' | 'quiz' | 'users' | 'bookings';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Тойм' },
  { id: 'hero', label: 'Нүүр трейлер' },
  { id: 'quiz', label: 'Сорил' },
  { id: 'users', label: 'Хэрэглэгчид' },
  { id: 'bookings', label: 'Зар захиалга' },
];

const nf = new Intl.NumberFormat('en-US');
const fmt = (n: number) => nf.format(n);

/** Stored times are UTC, either ISO or "YYYY-MM-DD HH:MM:SS"; shown in Ulaanbaatar time. */
function fmtDate(value: string | null, withTime = true): string {
  if (!value) return '—';
  const iso = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ulaanbaatar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const day = `${get('year')}-${get('month')}-${get('day')}`;
  return withTime ? `${day} ${get('hour')}:${get('minute')}` : day;
}

/** Missing artwork shows as an empty grey box instead of a broken-image icon. */
const hideBroken = (e: React.SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.visibility = 'hidden';
};

const TRAILER_LABEL: Record<NonNullable<AdminMovie['trailer']>, string> = {
  r2: 'R2 видео',
  drive: 'Drive',
  youtube: 'YouTube',
};

export function AdminPanel({ admin, stats, users, bookings, movies, hero, autoHeroIds }: Props) {
  const [tab, setTab] = useState<Tab>('overview');

  return (
    <div className="admin-shell">
      <header className="admin-top">
        <div className="admin-brand">
          <span className="admin-logo">BANTAN</span>
          <span className="admin-badge">ADMIN</span>
          {admin.dev && <span className="admin-badge admin-badge--dev">LOCAL</span>}
        </div>
        <nav className="admin-tabs" aria-label="Админ хэсгүүд">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'is-active' : undefined}
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="admin-who">
          <span title={admin.email}>{admin.fullName}</span>
          <Link href="/" className="ghost-button">Сайт руу ↗</Link>
        </div>
      </header>

      <main className="admin-main">
        {tab === 'overview' && <Overview stats={stats} />}
        {tab === 'hero' && <HeroEditor movies={movies} hero={hero} autoHeroIds={autoHeroIds} />}
        {tab === 'quiz' && <QuizAdmin />}
        {tab === 'users' && <UsersTable users={users} total={stats.accounts.total} />}
        {tab === 'bookings' && <BookingsTable bookings={bookings} />}
      </main>
    </div>
  );
}

// ------------------------------------------------------------------ overview

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="admin-kpi">
      <span className="admin-kpi__label">{label}</span>
      <strong className="admin-kpi__value">{value}</strong>
      {note && <span className="admin-kpi__note">{note}</span>}
    </div>
  );
}

function BarChart({
  title,
  data,
  unit,
}: {
  title: string;
  data: { day: string; value: number; detail?: string }[];
  unit: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <section className="admin-card">
      <div className="admin-card__head">
        <h2>{title}</h2>
        <span className="admin-muted">30 хоногт {fmt(total)} {unit}</span>
      </div>
      <div className="admin-chart" role="img" aria-label={`${title}: сүүлийн 30 хоногт нийт ${total} ${unit}`}>
        {data.map((d, i) => (
          <div key={d.day} className="admin-chart__col" title={`${d.day}: ${fmt(d.value)} ${unit}${d.detail ? ` · ${d.detail}` : ''}`}>
            <div className="admin-chart__bar" style={{ height: `${(d.value / max) * 100}%` }} data-empty={d.value === 0 || undefined} />
            <span className="admin-chart__x">{i % 5 === 4 || i === data.length - 1 ? d.day.slice(5) : ''}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Overview({ stats }: { stats: AdminStats }) {
  const { accounts, traffic, community, bookings } = stats;
  const unverified = accounts.total - accounts.verified;
  return (
    <div className="admin-stack">
      <div className="admin-heading">
        <p className="eyebrow">Тойм</p>
        <h1>Сайтын үзүүлэлт</h1>
        <p className="admin-muted">Өдрүүд Улаанбаатарын цагаар.</p>
      </div>

      <div className="admin-kpis">
        <Kpi
          label="Нийт бүртгэл"
          value={fmt(accounts.total)}
          note={`${fmt(accounts.verified)} баталгаажсан${unverified ? ` · ${fmt(unverified)} дутуу` : ''}`}
        />
        <Kpi label="Шинэ бүртгэл · 7 хоног" value={fmt(accounts.last7)} note={`30 хоногт ${fmt(accounts.last30)}`} />
        <Kpi
          label="Өнөөдрийн зочин"
          value={traffic.available ? fmt(traffic.today.visitors) : '—'}
          note={traffic.available ? `${fmt(traffic.today.views)} хуудас үзсэн` : 'Migration 0007 хэрэгтэй'}
        />
        <Kpi
          label="Хуудас үзэлт · 30 хоног"
          value={traffic.available ? fmt(traffic.last30.views) : '—'}
          note={traffic.available ? `7 хоногт ${fmt(traffic.last7.views)}` : undefined}
        />
      </div>

      <div className="admin-grid-2">
        <BarChart
          title="Шинэ бүртгэл"
          unit="бүртгэл"
          data={accounts.perDay.map((d) => ({ day: d.day, value: d.count }))}
        />
        <BarChart
          title="Хуудас үзэлт"
          unit="үзэлт"
          data={traffic.perDay.map((d) => ({ day: d.day, value: d.views, detail: `${fmt(d.visitors)} зочин` }))}
        />
      </div>

      <div className="admin-grid-2">
        <section className="admin-card">
          <div className="admin-card__head">
            <h2>Их үзсэн хуудас</h2>
            <span className="admin-muted">30 хоног</span>
          </div>
          {traffic.topPages.length ? (
            <ol className="admin-toplist">
              {traffic.topPages.map((p) => (
                <li key={p.path}>
                  <a href={p.path} target="_blank" rel="noreferrer">{p.path}</a>
                  <span>{fmt(p.views)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="admin-empty">Одоохондоо үзэлт бүртгэгдээгүй. Сайтаар зочлох бүрт энд тоологдоно.</p>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-card__head">
            <h2>Идэвх</h2>
          </div>
          <dl className="admin-facts">
            <div><dt>Тетрис тоглолт</dt><dd>{fmt(community.tetrisGames)}</dd></div>
            <div><dt>Тетрис тоглогч</dt><dd>{fmt(community.tetrisPlayers)}</dd></div>
            <div><dt>Шилдэг оноо</dt><dd>{fmt(community.bestScore)}</dd></div>
            <div><dt>Гацуур</dt><dd>{fmt(community.trees)}</dd></div>
            <div><dt>Чимэглэл (хувийн гацуур)</dt><dd>{fmt(community.ornaments)}</dd></div>
            <div><dt>Чимэглэл (нийтийн гацуур)</dt><dd>{fmt(community.communityOrnaments)}</dd></div>
            <div><dt>Зар захиалга</dt><dd>{fmt(bookings.total)}{bookings.pending ? ` · ${fmt(bookings.pending)} хүлээгдэж буй` : ''}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ hero

function HeroEditor({ movies, hero, autoHeroIds }: { movies: AdminMovie[]; hero: HeroSetting; autoHeroIds: string[] }) {
  const byId = useMemo(() => new Map(movies.map((m) => [m.id, m])), [movies]);
  const [saved, setSaved] = useState<HeroSetting>(hero);
  const isAuto = saved.ids.length === 0;
  const [selected, setSelected] = useState<string[]>(isAuto ? autoHeroIds : hero.ids);
  const [query, setQuery] = useState('');
  const [trailersOnly, setTrailersOnly] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const baseline = isAuto ? autoHeroIds : saved.ids;
  const dirty = selected.join('|') !== baseline.join('|');
  const missing = saved.ids.filter((id) => !byId.has(id));

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return movies.filter((m) => {
      if (trailersOnly && !m.trailer) return false;
      if (!q) return true;
      return `${m.title} ${m.localTitle ?? ''} ${m.id}`.toLowerCase().includes(q);
    });
  }, [movies, query, trailersOnly]);

  const move = (index: number, dir: -1 | 1) => {
    setSelected((list) => {
      const next = list.slice();
      const target = index + dir;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  async function save(ids: string[]) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/hero', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; hero?: HeroSetting };
      if (!res.ok || !data.ok || !data.hero) throw new Error(data.error || 'Хадгалж чадсангүй.');
      setSaved(data.hero);
      setSelected(data.hero.ids.length ? data.hero.ids : autoHeroIds);
      setMessage({
        kind: 'ok',
        text: data.hero.ids.length
          ? 'Хадгаллаа. Нүүр хуудас дараагийн ачааллаас шинэ дарааллаар гарна.'
          : 'Автомат сонголт руу буцлаа.',
      });
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Хадгалж чадсангүй.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-stack">
      <div className="admin-heading">
        <p className="eyebrow">Нүүр трейлер</p>
        <h1>Нүүр хуудасны слайд</h1>
        <p className="admin-muted">
          {isAuto
            ? 'Одоо автомат: трейлертэй кинонууд, R2 видеотой нь эхэндээ. Гараар өөрчилж хадгалбал таны сонголт гарна.'
            : `Гараар сонгосон · ${fmtDate(saved.updatedAt)}${saved.updatedBy ? ` · ${saved.updatedBy}` : ''}`}
        </p>
      </div>

      {missing.length > 0 && (
        <p className="admin-alert">
          Сонгосон {missing.length} кино сайтад олдохгүй байна ({missing.join(', ')}). Нүүр хуудас тэдгээрийг алгасна.
        </p>
      )}

      <div className="admin-hero">
        <section className="admin-card admin-hero__chosen">
          <div className="admin-card__head">
            <h2>Дараалал ({selected.length}/{MAX_HERO_SLIDES})</h2>
            {isAuto && !dirty && <span className="admin-pill">Автомат</span>}
          </div>
          {selected.length === 0 ? (
            <p className="admin-empty">Слайд сонгоогүй. Хадгалбал автомат сонголт гарна.</p>
          ) : (
            <ol className="admin-slides">
              {selected.map((id, index) => {
                const movie = byId.get(id);
                return (
                  <li key={id} className="admin-slide">
                    <span className="admin-slide__n">{index + 1}</span>
                    {movie?.image ? (
                      <span className="admin-slide__frame"><img src={movie.image} alt="" className="admin-slide__img" loading="lazy" onError={hideBroken} /></span>
                    ) : (
                      <span className="admin-slide__img admin-slide__img--none" />
                    )}
                    <div className="admin-slide__text">
                      <strong>{movie?.localTitle || movie?.title || id}</strong>
                      <span>
                        {movie ? movie.title : 'Олдсонгүй'}
                        {movie?.trailer ? ` · ${TRAILER_LABEL[movie.trailer]}` : ' · трейлергүй (зураг)'}
                      </span>
                    </div>
                    <div className="admin-slide__actions">
                      <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Дээш">↑</button>
                      <button type="button" onClick={() => move(index, 1)} disabled={index === selected.length - 1} aria-label="Доош">↓</button>
                      <button
                        type="button"
                        onClick={() => setSelected((list) => list.filter((x) => x !== id))}
                        aria-label="Хасах"
                      >
                        <UIIcon name="close" size={16}/>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="admin-actions">
            <button type="button" className="live-button" disabled={busy || !dirty || !selected.length} onClick={() => save(selected)}>
              {busy ? 'Хадгалж байна…' : 'Хадгалах'}
            </button>
            {dirty && (
              <button type="button" className="ghost-button" disabled={busy} onClick={() => setSelected(baseline)}>
                Болих
              </button>
            )}
            {!isAuto && (
              <button type="button" className="admin-link-button" disabled={busy} onClick={() => save([])}>
                Автомат руу буцаах
              </button>
            )}
          </div>
          {message && (
            <p className={message.kind === 'ok' ? 'admin-ok' : 'admin-error'} role="status">
              {message.text}
            </p>
          )}
        </section>

        <section className="admin-card admin-hero__library">
          <div className="admin-card__head">
            <h2>Кино сан</h2>
            <span className="admin-muted">{fmt(results.length)} кино</span>
          </div>
          <div className="admin-filters">
            <input
              type="search"
              className="admin-input"
              placeholder="Нэрээр хайх…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Кино хайх"
            />
            <label className="admin-check">
              <input type="checkbox" checked={trailersOnly} onChange={(e) => setTrailersOnly(e.target.checked)} />
              Зөвхөн трейлертэй
            </label>
          </div>
          <ul className="admin-library">
            {results.map((m) => {
              const chosen = selected.includes(m.id);
              const full = selected.length >= MAX_HERO_SLIDES;
              return (
                <li key={m.id}>
                  <span className="admin-library__frame">{m.poster && <img src={m.poster} alt="" loading="lazy" onError={hideBroken} />}</span>
                  <div className="admin-library__text">
                    <strong>{m.localTitle || m.title}</strong>
                    <span>
                      {m.title}
                      {m.year ? ` · ${m.year}` : ''}
                    </span>
                    <span className={`admin-tag${m.trailer ? '' : ' admin-tag--off'}`}>
                      {m.trailer ? TRAILER_LABEL[m.trailer] : 'Трейлергүй'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="admin-add"
                    disabled={chosen || full}
                    onClick={() => setSelected((list) => [...list, m.id])}
                    title={full ? `Хамгийн ихдээ ${MAX_HERO_SLIDES} слайд` : undefined}
                  >
                    {chosen ? 'Нэмсэн' : '+ Нэмэх'}
                  </button>
                </li>
              );
            })}
            {!results.length && <li className="admin-empty">Тохирох кино алга.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ users

function UsersTable({ users, total }: { users: AdminUserRow[]; total: number }) {
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? users.filter((u) => `${u.fullName} ${u.email}`.toLowerCase().includes(q)) : users;
  }, [users, query]);

  return (
    <div className="admin-stack">
      <div className="admin-heading">
        <p className="eyebrow">Хэрэглэгчид</p>
        <h1>Бүртгэлүүд</h1>
        <p className="admin-muted">
          Нийт {fmt(total)}
          {users.length < total ? ` · сүүлийн ${fmt(users.length)} нь харагдаж байна` : ''}
        </p>
      </div>
      <section className="admin-card">
        <div className="admin-filters">
          <input
            type="search"
            className="admin-input"
            placeholder="Нэр эсвэл имэйлээр хайх…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Хэрэглэгч хайх"
          />
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Нэр</th>
                <th>Имэйл</th>
                <th>Бүртгүүлсэн</th>
                <th>Төлөв</th>
                <th className="num">Тетрис</th>
                <th className="num">Шилдэг</th>
                <th>Гацуур</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => (
                <tr key={u.id}>
                  <td>{u.fullName}</td>
                  <td className="admin-mono">{u.email}</td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td>
                    <span className={`admin-tag${u.verified ? ' admin-tag--ok' : ' admin-tag--off'}`}>
                      {u.verified ? 'Баталгаажсан' : 'Дутуу'}
                    </span>
                  </td>
                  <td className="num">{fmt(u.games)}</td>
                  <td className="num">{u.bestScore ? fmt(u.bestScore) : '—'}</td>
                  <td>{u.hasTree ? 'Тийм' : '—'}</td>
                </tr>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan={7} className="admin-empty">Хэрэглэгч олдсонгүй.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ bookings

const BOOKING_STATUS: Record<string, string> = {
  pending: 'Хүлээгдэж буй',
  forwarded: 'Илгээсэн',
  error: 'Алдаа',
};

function BookingsTable({ bookings }: { bookings: AdminBookingRow[] }) {
  return (
    <div className="admin-stack">
      <div className="admin-heading">
        <p className="eyebrow">Зар захиалга</p>
        <h1>Сурталчилгааны захиалга</h1>
        <p className="admin-muted">/advertise хуудаснаас ирсэн сүүлийн {fmt(bookings.length)} захиалга.</p>
      </div>
      <section className="admin-card">
        {bookings.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Огноо</th>
                  <th>Захиалагч</th>
                  <th>Холбоо барих</th>
                  <th>Цаг</th>
                  <th>Өдөр</th>
                  <th className="num">Үнэ</th>
                  <th>Төлөв</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td>{fmtDate(b.createdAt)}</td>
                    <td>
                      {b.advertiserName}
                      {b.company && <span className="admin-sub">{b.company}</span>}
                      {b.note && <span className="admin-sub">“{b.note}”</span>}
                    </td>
                    <td>
                      <a href={`tel:${b.advertiserPhone}`}>{b.advertiserPhone}</a>
                      <span className="admin-sub admin-mono">{b.advertiserEmail}</span>
                    </td>
                    <td>
                      {b.slotStart}–{b.slotEnd}
                      <span className="admin-sub">{b.pricingType === 'peak' ? 'Оргил цаг' : 'Энгийн'}</span>
                    </td>
                    <td>{b.days.join(', ') || '—'}</td>
                    <td className="num">{fmt(b.totalPrice)}₮</td>
                    <td>
                      <span className={`admin-tag${b.status === 'error' ? ' admin-tag--off' : b.status === 'forwarded' ? ' admin-tag--ok' : ''}`}>
                        {BOOKING_STATUS[b.status] ?? b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="admin-empty">Захиалга ирээгүй байна.</p>
        )}
      </section>
    </div>
  );
}
