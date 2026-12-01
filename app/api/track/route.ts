import { NextRequest, NextResponse } from 'next/server';
import { recordPageView } from '@/lib/admin-data';
import { isBotUserAgent, normalizeTrackPath, ulaanbaatarDay } from '@/lib/admin-rules';

// Browsers counted once per Ulaanbaatar day: the cookie holds the day they were last counted.
const SEEN_COOKIE = 'bantan_seen';

/**
 * Page-view beacon sent by components/PageViewTracker.tsx. Stores only a daily
 * count per page (no IP, account or browser details). Never fails the page.
 */
export async function POST(req: NextRequest) {
  const done = new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  const origin = req.headers.get('origin');
  if ((origin && origin !== req.nextUrl.origin) || isBotUserAgent(req.headers.get('user-agent'))) return done;

  let path: string | null = null;
  try {
    path = normalizeTrackPath(((await req.json()) as { path?: unknown }).path);
  } catch {
    return done;
  }
  if (!path) return done;

  const today = ulaanbaatarDay();
  const newVisitor = req.cookies.get(SEEN_COOKIE)?.value !== today;
  try {
    await recordPageView(path, newVisitor);
  } catch (err) {
    console.error('Page view not recorded', err);
    return done;
  }
  if (newVisitor) {
    done.cookies.set(SEEN_COOKIE, today, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 2 * 24 * 60 * 60,
    });
  }
  return done;
}
