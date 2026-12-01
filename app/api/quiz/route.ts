import { getSession, sessionClaim } from '@/lib/auth';
import { ApiError, apiError, limitRequests, privateJson, readBody } from '@/lib/api';
import { answer, currentRun, getDailySet, leaders, play, practiceSet, quizDay } from '@/lib/quiz-server';
import { ROUND_SIZE } from '@/lib/quiz';

// The database is far away (Western Europe), so every handler starts all the
// reads it needs at once, using the signed cookie's user id, and only trusts
// the results once the session check (a query of its own) has passed.

/**
 * Today's challenge: leaderboard, and the player's run if they have one.
 * ?practice=1 returns a practice round instead (never today's daily questions).
 */
export async function GET(request: Request) {
  try {
    const day = quizDay();
    if (new URL(request.url).searchParams.get('practice')) return privateJson({ questions: await practiceSet(day) });
    const claim = await sessionClaim();
    const [user, set, board, mine] = await Promise.all([
      claim ? getSession() : null,
      getDailySet(day),
      leaders(day, claim?.id ?? null),
      claim ? currentRun(claim.id, day) : null,
    ]);
    const signedIn = !!user && user.id === claim?.id;
    return privateJson({
      authenticated: signedIn,
      day,
      available: set.length >= ROUND_SIZE,
      ...board,
      rank: signedIn ? board.rank : null,
      ...(signedIn && mine ? mine : { run: null, question: null }),
    });
  } catch (error) {
    return apiError(error);
  }
}

/**
 * { action: 'play' } starts or resumes today's run and shows the current question.
 * { action: 'answer', index, choice } grades it (choice null = time ran out).
 */
export async function POST(request: Request) {
  try {
    const body = await readBody(request);
    const claim = await sessionClaim();
    const signInFirst = () => new ApiError('Өдрийн сорилд оролцохын тулд нэвтэрнэ үү.', 401);
    if (!claim) throw signInFirst();
    const day = quizDay();
    const action = body.action;
    const index = body.index;
    const choice = body.choice;
    if (action !== 'play' && action !== 'answer') throw new ApiError('Үйлдэл буруу.');
    if (action === 'answer') {
      if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= ROUND_SIZE) throw new ApiError('Асуултын дугаар буруу.');
      if (choice !== null && (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice > 3)) throw new ApiError('Хариулт буруу.');
    }
    // Session check and rate limit, run alongside the quiz reads; play/answer write nothing until this passes.
    const verified = Promise.all([
      getSession().then((user) => { if (!user || user.id !== claim.id) throw signInFirst(); }),
      limitRequests('quiz', claim.id, 120),
    ]);
    if (action === 'play') return privateJson(await play(claim.id, day, verified));
    return privateJson(await answer(claim.id, day, index as number, choice as number | null, verified));
  } catch (error) {
    if (error instanceof Error && error.message === 'QUIZ_STALE') return apiError(new ApiError('Асуулт шинэчлэгдсэн байна. Хуудсаа дахин ачаална уу.', 409));
    if (error instanceof Error && error.message === 'QUIZ_UNAVAILABLE') return apiError(new ApiError('Өнөөдрийн сорил бэлэн болоогүй байна.', 503));
    return apiError(error);
  }
}
