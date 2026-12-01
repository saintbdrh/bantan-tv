import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE, requireAdmin } from '@/lib/admin';
import { validateBankInput } from '@/lib/quiz';
import { createQuestion, getDailySet, listBank, quizDay } from '@/lib/quiz-server';

/** The question bank, and today's daily set (admins may see the answers). */
export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const [questions, today] = await Promise.all([listBank(), getDailySet(quizDay())]);
  return NextResponse.json({ ok: true, questions, today, day: quizDay() }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400, headers: NO_STORE }); }
  const { value, errors } = validateBankInput(body);
  if (!value) return NextResponse.json({ ok: false, error: errors.join(' ') }, { status: 400, headers: NO_STORE });
  const question = await createQuestion(value, admin.email);
  return NextResponse.json({ ok: true, question }, { headers: NO_STORE });
}
