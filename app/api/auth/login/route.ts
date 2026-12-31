import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, loginUser, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { authInput } from '@/lib/auth-input';
import { apiError } from '@/lib/api';
import { isLocked, recordFailure, clearKey, clientIp } from '@/lib/ratelimit';
import { logSecurityEvent } from '@/lib/events';

export async function POST(req: NextRequest) {
  try {
  const body = await authInput(req);

  // Brute-force guard: throttle this IP's repeated failures against an account. Record the
  // lockout for the detector; a correct password still waits out the window.
  const email = String(body.email ?? '');
  const ip = clientIp(req);
  const key = `login:${ip}:${email.trim().toLowerCase()}`;
  if (isLocked(key, 5)) {
    logSecurityEvent(ip, 'auth.lockout', { email: email.trim().toLowerCase(), route: 'login' });
    return NextResponse.json({ error: 'Хэт олон оролдлого. Түр хүлээнэ үү.' }, { status: 429 });
  }

  const result = await loginUser(email, String(body.password ?? ''));
  if (result.error || !result.user) {
    recordFailure(key);
    return NextResponse.json({ error: result.error ?? 'Алдаа' }, { status: 401 });
  }
  clearKey(key);

  if (result.needsVerification) return NextResponse.json({error:'Бүртгэлээ эхлээд баталгаажуулна уу. Бүртгүүлэх хэсэгт имэйл, нууц үгээ оруулаад үргэлжлүүлнэ үү.'},{status:403});

  const res = NextResponse.json({ ok: true, user: result.user });
  res.cookies.set(SESSION_COOKIE, createSessionToken(result.user), sessionCookieOptions());
  return res;
  } catch(error) { return apiError(error); }
}
