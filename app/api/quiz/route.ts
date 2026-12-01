import { getSession } from '@/lib/auth';
import { ApiError, apiError, limitRequests, privateJson, readBody } from '@/lib/api';
import { answer, currentRun, getDailySet, leaders, play, practiceSet, quizDay } from '@/lib/quiz-server';
import { ROUND_SIZE } from '@/lib/quiz';

/**
 * Today's challenge: leaderboard, and the player's run if they have one.
 * ?practice=1 returns a practice round instead (never today's daily questions).
 */
export async function GET(request: Request) {
  try {
    const day = quizDay();
    if (new URL(request.url).searchParams.get('practice')) return privateJson({ questions: await practiceSet(day) });
    const user = await getSession();
    const set = await getDailySet(day);
    const board = await leaders(day, user?.id ?? null);
    const mine = user ? await currentRun(user.id, day, set.length) : { run: null, question: null };
    return privateJson({ authenticated: !!user, day, available: set.length >= ROUND_SIZE, ...board, ...mine });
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
    const user = await getSession();
    if (!user) throw new ApiError('Өдрийн сорилд оролцохын тулд нэвтэрнэ үү.', 401);
    const day = quizDay();
    await limitRequests('quiz', user.id, 120);
    if (body.action === 'play') return privateJson(await play(user.id, day));
    if (body.action === 'answer') {
      const index = body.index;
      const choice = body.choice;
      if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= ROUND_SIZE) throw new ApiError('Асуултын дугаар буруу.');
      if (choice !== null && (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice > 3)) throw new ApiError('Хариулт буруу.');
      return privateJson(await answer(user.id, day, index, choice as number | null));
    }
    throw new ApiError('Үйлдэл буруу.');
  } catch (error) {
    if (error instanceof Error && error.message === 'QUIZ_STALE') return apiError(new ApiError('Асуулт шинэчлэгдсэн байна. Хуудсаа дахин ачаална уу.', 409));
    if (error instanceof Error && error.message === 'QUIZ_UNAVAILABLE') return apiError(new ApiError('Өнөөдрийн сорил бэлэн болоогүй байна.', 503));
    return apiError(error);
  }
}
