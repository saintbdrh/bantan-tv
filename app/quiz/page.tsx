import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { QuizGame } from '@/components/QuizGame';
import { getMovies, withPosters } from '@/lib/movies';
import { toQuizMovies } from '@/lib/quiz-server';

export const metadata: Metadata = {
  title: 'Кино сорил · Bantan TV',
  description: 'Өдөр бүр шинэ 10 асуулт. Кино мэдлэгээ сорьж, өдрийн шилдэг болоорой.',
};

export default async function QuizPage() {
  const movies = toQuizMovies(withPosters(await getMovies()));
  return (
    <SiteShell>
      <div className="container community-page">
        <div className="community-heading">
          <p className="eyebrow">BANTAN TV · КИНО СОРИЛ</p>
          <h1>Кино мэдлэгээ <span>сорь.</span></h1>
          <p>Холливудаас Солонгос, анимэ, монгол кино хүртэл. Өдөр бүр шинэ 10 асуулт, хурдан хариулбал илүү оноо.</p>
        </div>
        <QuizGame movies={movies} />
      </div>
    </SiteShell>
  );
}
