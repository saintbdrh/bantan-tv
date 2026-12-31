import { NextRequest, NextResponse } from 'next/server';
import { registerUser } from '@/lib/auth';
import { authInput } from '@/lib/auth-input';
import { apiError } from '@/lib/api';
import { beginVerification } from '@/lib/email-verification';
import { emailSettings } from '@/lib/email';
import { isLocked, recordFailure, clearKey, clientIp } from '@/lib/ratelimit';
import { logSecurityEvent } from '@/lib/events';

export async function POST(req: NextRequest) {
  try {
  const body = await authInput(req, true);
  await emailSettings();

  // Enumeration guard: registration still reveals a taken email, but a burst from one IP
  // (how accounts get enumerated) is throttled and recorded for the detector.
  const ip = clientIp(req);
  const key = `register:${ip}`;
  if (isLocked(key, 5)) {
    logSecurityEvent(ip, 'auth.lockout', { route: 'register' });
    return NextResponse.json({ error: 'Хэт олон оролдлого. Түр хүлээнэ үү.' }, { status: 429 });
  }

  const result = await registerUser(
    String(body.fullName ?? ''),
    String(body.email ?? ''),
    String(body.password ?? '')
  );
  if (result.error || !result.user) {
    recordFailure(key);
    return NextResponse.json({ error: result.error ?? 'Алдаа' }, { status: 400 });
  }
  clearKey(key);

  return NextResponse.json(await beginVerification(result.user), {status:202,headers:{'Cache-Control':'no-store'}});
  } catch(error) { return apiError(error); }
}
