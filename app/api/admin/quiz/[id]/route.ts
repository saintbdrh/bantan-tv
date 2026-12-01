import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE, requireAdmin } from '@/lib/admin';
import { validateBankInput } from '@/lib/quiz';
import { deleteQuestion, updateQuestion } from '@/lib/quiz-server';

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400, headers: NO_STORE }); }
  const { value, errors } = validateBankInput(body);
  if (!value) return NextResponse.json({ ok: false, error: errors.join(' ') }, { status: 400, headers: NO_STORE });
  const question = await updateQuestion(id, value, admin.email);
  if (!question) return NextResponse.json({ ok: false, error: 'Асуулт олдсонгүй.' }, { status: 404, headers: NO_STORE });
  return NextResponse.json({ ok: true, question }, { headers: NO_STORE });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  if (!(await deleteQuestion(id))) return NextResponse.json({ ok: false, error: 'Асуулт олдсонгүй.' }, { status: 404, headers: NO_STORE });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
