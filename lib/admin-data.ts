import { getDb } from '@/lib/db';
import { cleanHeroIds, ulaanbaatarDay } from '@/lib/admin-rules';

const HERO_KEY = 'hero_movie_ids';

/**
 * Movie ids chosen on the admin page for the home hero, in order. Empty when
 * nothing is chosen (the home page then picks trailers automatically) or when
 * the settings table does not exist yet (migration 0007 not applied).
 */
export async function getHeroMovieIds(): Promise<string[]> {
  try {
    const db = await getDb();
    const row = await db.prepare('SELECT value FROM site_settings WHERE key = ?').bind(HERO_KEY).first<{ value: string }>();
    return row ? cleanHeroIds(JSON.parse(row.value)) : [];
  } catch (err) {
    console.error('Hero settings unavailable; using automatic trailers.', err);
    return [];
  }
}

export type HeroSetting = { ids: string[]; updatedAt: string | null; updatedBy: string | null };

export async function getHeroSetting(): Promise<HeroSetting> {
  const db = await getDb();
  const row = await db
    .prepare('SELECT value, updated_at, updated_by FROM site_settings WHERE key = ?')
    .bind(HERO_KEY)
    .first<{ value: string; updated_at: string; updated_by: string | null }>();
  if (!row) return { ids: [], updatedAt: null, updatedBy: null };
  return { ids: cleanHeroIds(JSON.parse(row.value)), updatedAt: row.updated_at, updatedBy: row.updated_by };
}

/** Saves the hero choice; an empty list goes back to automatic. */
export async function saveHeroMovieIds(ids: string[], by: string): Promise<HeroSetting> {
  const db = await getDb();
  const clean = cleanHeroIds(ids);
  if (!clean.length) {
    await db.prepare('DELETE FROM site_settings WHERE key = ?').bind(HERO_KEY).run();
    return { ids: [], updatedAt: null, updatedBy: null };
  }
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`
    )
    .bind(HERO_KEY, JSON.stringify(clean), now, by)
    .run();
  return { ids: clean, updatedAt: now, updatedBy: by };
}

// ---------------------------------------------------------------- page views

export async function recordPageView(path: string, newVisitor: boolean): Promise<void> {
  const db = await getDb();
  const visitors = newVisitor ? 1 : 0;
  await db
    .prepare(
      `INSERT INTO page_views_daily (day, path, views, visitors) VALUES (?, ?, 1, ?)
       ON CONFLICT(day, path) DO UPDATE SET views = views + 1, visitors = visitors + excluded.visitors`
    )
    .bind(ulaanbaatarDay(), path, visitors)
    .run();
}

// ---------------------------------------------------------------- statistics

export type DayCount = { day: string; count: number };

export type AdminStats = {
  accounts: { total: number; verified: number; last7: number; last30: number; perDay: DayCount[] };
  traffic: {
    available: boolean;
    today: { views: number; visitors: number };
    last7: { views: number; visitors: number };
    last30: { views: number; visitors: number };
    perDay: { day: string; views: number; visitors: number }[];
    topPages: { path: string; views: number }[];
  };
  community: {
    tetrisGames: number;
    tetrisPlayers: number;
    bestScore: number;
    trees: number;
    ornaments: number;
    communityOrnaments: number;
  };
  bookings: { total: number; pending: number; last30: number };
};

/** The last `n` Ulaanbaatar days, oldest first. */
function lastDays(n: number): string[] {
  const days: string[] = [];
  const now = Date.now();
  for (let i = n - 1; i >= 0; i--) days.push(ulaanbaatarDay(new Date(now - i * 86400000)));
  return days;
}

const num = (value: unknown) => Number(value ?? 0) || 0;

export async function getAdminStats(): Promise<AdminStats> {
  const db = await getDb();
  const days30 = lastDays(30);
  const from30 = days30[0];
  const from7 = days30[23];
  const today = days30[29];
  // Account times are stored in UTC; +8 hours turns them into Ulaanbaatar days.
  const ubDate = "date(created_at, '+8 hours')";

  const [accounts, signups, tetris, trees, ornaments, community, bookings] = await db.batch([
    db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(email_verified_at IS NOT NULL) AS verified,
                SUM(${ubDate} >= ?) AS last7,
                SUM(${ubDate} >= ?) AS last30
         FROM users`
      )
      .bind(from7, from30),
    db.prepare(`SELECT ${ubDate} AS day, COUNT(*) AS count FROM users WHERE ${ubDate} >= ? GROUP BY day`).bind(from30),
    db.prepare(
      'SELECT COUNT(*) AS games, COUNT(DISTINCT user_id) AS players, MAX(score) AS best FROM tetris_runs WHERE completed_at IS NOT NULL'
    ),
    db.prepare('SELECT COUNT(*) AS count FROM trees'),
    db.prepare('SELECT COUNT(*) AS count FROM tree_ornaments'),
    db.prepare('SELECT COUNT(*) AS count FROM community_tree_ornaments'),
    db
      .prepare(
        `SELECT COUNT(*) AS total, SUM(status = 'pending') AS pending, SUM(${ubDate} >= ?) AS last30 FROM bookings`
      )
      .bind(from30),
  ]);

  const a = accounts.results[0] as Record<string, unknown>;
  const signupMap = new Map((signups.results as { day: string; count: number }[]).map((r) => [r.day, num(r.count)]));
  const t = tetris.results[0] as Record<string, unknown>;
  const b = bookings.results[0] as Record<string, unknown>;

  let traffic: AdminStats['traffic'] = {
    available: false,
    today: { views: 0, visitors: 0 },
    last7: { views: 0, visitors: 0 },
    last30: { views: 0, visitors: 0 },
    perDay: days30.map((day) => ({ day, views: 0, visitors: 0 })),
    topPages: [],
  };
  try {
    const [perDay, top] = await db.batch([
      db
        .prepare(
          'SELECT day, SUM(views) AS views, SUM(visitors) AS visitors FROM page_views_daily WHERE day >= ? GROUP BY day'
        )
        .bind(from30),
      db
        .prepare(
          'SELECT path, SUM(views) AS views FROM page_views_daily WHERE day >= ? GROUP BY path ORDER BY views DESC LIMIT 10'
        )
        .bind(from30),
    ]);
    const byDay = new Map(
      (perDay.results as { day: string; views: number; visitors: number }[]).map((r) => [r.day, r])
    );
    const series = days30.map((day) => ({ day, views: num(byDay.get(day)?.views), visitors: num(byDay.get(day)?.visitors) }));
    const sum = (from: string) =>
      series
        .filter((d) => d.day >= from)
        .reduce((acc, d) => ({ views: acc.views + d.views, visitors: acc.visitors + d.visitors }), { views: 0, visitors: 0 });
    traffic = {
      available: true,
      today: sum(today),
      last7: sum(from7),
      last30: sum(from30),
      perDay: series,
      topPages: (top.results as { path: string; views: number }[]).map((r) => ({ path: r.path, views: num(r.views) })),
    };
  } catch (err) {
    console.error('Page view table unavailable (apply migration 0007).', err);
  }

  return {
    accounts: {
      total: num(a.total),
      verified: num(a.verified),
      last7: num(a.last7),
      last30: num(a.last30),
      perDay: days30.map((day) => ({ day, count: signupMap.get(day) ?? 0 })),
    },
    traffic,
    community: {
      tetrisGames: num(t.games),
      tetrisPlayers: num(t.players),
      bestScore: num(t.best),
      trees: num((trees.results[0] as Record<string, unknown>).count),
      ornaments: num((ornaments.results[0] as Record<string, unknown>).count),
      communityOrnaments: num((community.results[0] as Record<string, unknown>).count),
    },
    bookings: { total: num(b.total), pending: num(b.pending), last30: num(b.last30) },
  };
}

// ---------------------------------------------------------------- lists

export type AdminUserRow = {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  verified: boolean;
  games: number;
  bestScore: number;
  hasTree: boolean;
};

export async function listUsers(limit = 500): Promise<AdminUserRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.created_at, u.email_verified_at,
              (SELECT COUNT(*) FROM tetris_runs r WHERE r.user_id = u.id AND r.completed_at IS NOT NULL) AS games,
              (SELECT MAX(score) FROM tetris_runs r WHERE r.user_id = u.id AND r.completed_at IS NOT NULL) AS best,
              EXISTS (SELECT 1 FROM trees t WHERE t.user_id = u.id) AS has_tree
       FROM users u ORDER BY u.created_at DESC LIMIT ?`
    )
    .bind(limit)
    .all<Record<string, unknown>>();
  return results.map((r) => ({
    id: String(r.id),
    fullName: String(r.full_name),
    email: String(r.email),
    createdAt: String(r.created_at),
    verified: !!r.email_verified_at,
    games: num(r.games),
    bestScore: num(r.best),
    hasTree: !!num(r.has_tree),
  }));
}

export type AdminBookingRow = {
  id: string;
  createdAt: string;
  status: string;
  advertiserName: string;
  advertiserPhone: string;
  advertiserEmail: string;
  company: string | null;
  slotStart: string;
  slotEnd: string;
  pricingType: string;
  days: string[];
  totalPrice: number;
  note: string | null;
};

export async function listBookings(limit = 100): Promise<AdminBookingRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT id, created_at, status, advertiser_name, advertiser_phone, advertiser_email, company,
              slot_start, slot_end, pricing_type, days, total_price, note
       FROM bookings ORDER BY created_at DESC LIMIT ?`
    )
    .bind(limit)
    .all<Record<string, unknown>>();
  return results.map((r) => {
    let days: string[] = [];
    try {
      const parsed = JSON.parse(String(r.days));
      if (Array.isArray(parsed)) days = parsed.map(String);
    } catch {
      /* keep empty */
    }
    return {
      id: String(r.id),
      createdAt: String(r.created_at),
      status: String(r.status),
      advertiserName: String(r.advertiser_name),
      advertiserPhone: String(r.advertiser_phone),
      advertiserEmail: String(r.advertiser_email),
      company: r.company ? String(r.company) : null,
      slotStart: String(r.slot_start),
      slotEnd: String(r.slot_end),
      pricingType: String(r.pricing_type),
      days,
      totalPrice: num(r.total_price),
      note: r.note ? String(r.note) : null,
    };
  });
}
