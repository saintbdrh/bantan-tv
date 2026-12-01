import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { isAdminEmail } from '@/lib/admin-rules';

export type AdminUser = { email: string; fullName: string; dev?: boolean };

/**
 * The signed-in admin, or null. Admins are verified accounts whose email is in
 * ADMIN_EMAILS (Worker variable, comma-separated). For local work without an
 * account, ADMIN_DEV=1 in .env.local opens the page — honoured only by `next dev`.
 */
export async function getAdmin(): Promise<AdminUser | null> {
  if (process.env.NODE_ENV === 'development' && process.env.ADMIN_DEV === '1') {
    return { email: 'dev@localhost', fullName: 'Local admin', dev: true };
  }
  const user = await getSession();
  if (!user || !isAdminEmail(user.email, process.env.ADMIN_EMAILS)) return null;
  return { email: user.email, fullName: user.fullName };
}

/**
 * For admin API routes: the admin, or a 401/403 response to return as-is.
 * Changes must come from this site (Origin check) so another site cannot
 * submit them with the admin's cookie.
 */
export async function requireAdmin(req: NextRequest): Promise<AdminUser | NextResponse> {
  if (req.method !== 'GET') {
    const origin = req.headers.get('origin');
    if (!origin || origin !== req.nextUrl.origin) {
      return NextResponse.json({ error: 'Зөвшөөрөгдөөгүй хүсэлт.' }, { status: 403 });
    }
  }
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Админ эрх шаардлагатай.' }, { status: 401 });
  }
  return admin;
}

export const NO_STORE = { 'Cache-Control': 'private, no-store' };
