import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE, requireAdmin } from '@/lib/admin';
import { getHeroSetting, saveHeroMovieIds } from '@/lib/admin-data';
import { cleanHeroIds } from '@/lib/admin-rules';
import { getMovies } from '@/lib/movies';

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  return NextResponse.json({ ok: true, hero: await getHeroSetting() }, { headers: NO_STORE });
}

/** Body: { ids: string[] } in slide order; an empty list returns the hero to automatic. */
export async function PUT(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  let body: { ids?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400, headers: NO_STORE });
  }
  const ids = cleanHeroIds(body.ids);
  if (ids.length) {
    // Only titles the site actually has (renamed or removed folders drop out).
    const known = new Set((await getMovies()).map((m) => m.id));
    const unknown = ids.filter((id) => !known.has(id));
    if (unknown.length) {
      return NextResponse.json(
        { ok: false, error: `Кино олдсонгүй: ${unknown.join(', ')}` },
        { status: 400, headers: NO_STORE }
      );
    }
  }
  const hero = await saveHeroMovieIds(ids, admin.email);
  return NextResponse.json({ ok: true, hero }, { headers: NO_STORE });
}
