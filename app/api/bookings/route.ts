import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { saveBooking, BookingPayload } from '@/lib/bookings';
import { logSecurityEvent } from '@/lib/events';
import { clientIp } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Нэвтэрсэн байх шаардлагатай.' }, { status: 401 });
  }

  // CSRF guard: reject a cross-site write. If an Origin is present its host must match
  // the request's own host; a missing Origin is allowed (some same-origin/non-browser
  // clients omit it). Host comparison works in dev, staging and prod without config.
  const origin = req.headers.get('origin');
  if (origin) {
    let originHost = '';
    try {
      originHost = new URL(origin).host;
    } catch {
      originHost = '\0'; // unparseable Origin -> never matches -> rejected
    }
    if (originHost !== req.headers.get('host')) {
      return NextResponse.json({ error: 'Cross-site request rejected.' }, { status: 403 });
    }
  }

  let body: Partial<BookingPayload>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const advertiserName = String(body.advertiserName ?? '').trim();
  const advertiserPhone = String(body.advertiserPhone ?? '').trim();
  const advertiserEmail = String(body.advertiserEmail ?? session.email).trim();
  const days = Array.isArray(body.days) ? body.days.map(String) : [];
  const pricingType = body.pricingType === 'peak' ? 'peak' : 'free';

  // Price sanity check. The price is still client-supplied; this only rejects impossible
  // values (negative / non-finite / absurd) and records the attempt, so garbage like a
  // negative total can't be stored. It does NOT catch a plausible-but-wrong price.
  // TODO: compute totalPrice server-side from bantan's real rate card and ignore the
  // client's figure -- that is the authoritative fix for price integrity.
  const PRICE_CEILING = 100_000_000;
  const totalPrice = Number(body.totalPrice ?? 0);
  if (!Number.isFinite(totalPrice) || totalPrice < 0 || totalPrice > PRICE_CEILING) {
    logSecurityEvent(clientIp(req), 'price.tampered', { email: session.email, sent: body.totalPrice });
    return NextResponse.json({ error: 'Үнийн дүн буруу байна.' }, { status: 400 });
  }

  if (!advertiserName || !advertiserPhone || !advertiserEmail) {
    return NextResponse.json(
      { error: 'Захиалагчийн нэр, утас, имэйл заавал бөглөнө үү.' },
      { status: 400 }
    );
  }
  if (!days.length || !body.slotStart || !body.slotEnd) {
    return NextResponse.json({ error: 'Цагийн мэдээлэл дутуу байна.' }, { status: 400 });
  }

  const record = await saveBooking({
    advertiserName,
    advertiserPhone,
    advertiserEmail,
    company: body.company ? String(body.company).trim() : undefined,
    slotId: String(body.slotId ?? ''),
    slotStart: String(body.slotStart),
    slotEnd: String(body.slotEnd),
    pricingType,
    days,
    times: (body.times && typeof body.times === 'object' ? body.times : {}) as Record<string, string>,
    totalPrice,
    tvcFileName: body.tvcFileName ? String(body.tvcFileName) : undefined,
    note: body.note ? String(body.note) : undefined
  });

  return NextResponse.json({
    ok: true,
    id: record.id,
    status: record.status,
    message:
      'Захиалга бүртгэгдлээ. ТВК видео файлыг тусад нь илгээнэ үү — одоогоор зөвхөн файлын нэр хадгалагдана.'
  });
}
