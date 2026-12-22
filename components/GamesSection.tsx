'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { canOptimize } from '@/lib/images';
import { Movie } from '@/types';
import { GameArtwork, GameCategoryIcon } from '@/components/GameArtwork';
import { UIIcon } from '@/components/UIIcon';

type GameMovie = Pick<Movie, 'id' | 'title' | 'localTitle' | 'description' | 'year' | 'genres' | 'poster' | 'backdrop'>;

function shuffle<T>(items: T[]): T[] {
  const shuffled = items.slice();
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function pickMovie(movies: GameMovie[]): GameMovie | null {
  return movies.length ? movies[Math.floor(Math.random() * movies.length)] : null;
}

function pickChoices(movies: GameMovie[], answer: GameMovie): GameMovie[] {
  return shuffle([
    answer,
    ...shuffle(movies.filter((movie) => movie.id !== answer.id)).slice(0, 3),
  ]);
}

/** The quiz lives on /quiz (daily challenge, practice rounds, leaderboard). */
function QuizTeaser() {
  return (
    <article className="game-card quiz-teaser game-card--quiz">
      <div className="game-card-content">
      <div className="game-card-top">
        <span className="game-icon"><GameCategoryIcon kind="quiz"/></span>
        <span className="game-count">ӨДРИЙН СОРИЛ</span>
      </div>
      <h3 className="game-card-title">Кино мэдлэгээ сорь</h3>
      <p className="game-card-copy">Өдөр бүр шинэ 10 асуултад хариулж, киноны мэдлэгээрээ өрсөлдөөрэй.</p>
      <ul className="quiz-teaser-points">
        <li><UIIcon name="clock" size={14}/>15 сек</li>
        <li><UIIcon name="trend" size={14}/>Цувааны бонус</li>
        <li><UIIcon name="trophy" size={14}/>Өдрийн самбар</li>
      </ul>
      <div className="quiz-teaser-actions">
        <Link href="/quiz" className="game-action">Өнөөдрийн сорил →</Link>
        <Link href="/quiz" className="quiz-teaser-link">Дасгал тоглох</Link>
      </div>
      </div>
      <div className="game-card-art"><GameArtwork kind="quiz"/></div>
    </article>
  );
}

function PosterGame({ movies }: { movies: GameMovie[] }) {
  const posterMovies = movies.filter((movie) => movie.poster || movie.backdrop);
  const [target, setTarget] = useState<GameMovie | null>(null);
  const [choices, setChoices] = useState<GameMovie[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const image = target?.poster || target?.backdrop || '';

  const start = () => {
    const next = pickMovie(posterMovies);
    setTarget(next);
    setChoices(next ? pickChoices(posterMovies, next) : []);
    setSelected(null);
  };

  const answer = (movieId: string) => {
    if (!target || selected !== null) return;
    setSelected(movieId);
    setAnswered((count) => count + 1);
    if (movieId === target.id) setScore((count) => count + 1);
  };

  return (
    <article className={`game-card game-card--poster${target?' game-card--playing':''}`}>
      <div className="game-card-content">
      <div className="game-card-top">
        <span className="game-icon"><GameCategoryIcon kind="poster"/></span>
        <span className="game-count">ПОСТЕРООС ТАА</span>
      </div>
      <h3 className="game-card-title">Ямар кино вэ?</h3>
      <p className="game-card-copy">Постерыг хараад зөв киног сонгоорой.</p>
      {target && <p className="game-score" aria-live="polite">Оноо: {score} / {answered}</p>}
      </div>
      {!target && <div className="game-card-art"><GameArtwork kind="poster"/></div>}

      {target ? (
        <div className="game-question">
          <div className={`game-poster${selected !== null ? ' is-revealed' : ''}`}>
            {image ? (
              <Image
                src={image}
                alt="Ямар кино болохыг таагаарай"
                fill
                sizes="(max-width: 700px) 80vw, 360px"
                unoptimized={!canOptimize(image)}
              />
            ) : <span>Постер олдсонгүй</span>}
          </div>
          <div className="game-choices">
            {choices.map((movie) => (
              <button
                type="button"
                className={`game-choice${selected !== null && movie.id === target.id ? ' is-correct' : ''}${selected === movie.id && movie.id !== target.id ? ' is-wrong' : ''}`}
                key={movie.id}
                onClick={() => answer(movie.id)}
                disabled={selected !== null}
              >
                {movie.title}
              </button>
            ))}
          </div>
          {selected !== null && (
            <div className="game-result" role="status">
              {selected === target.id ? 'Зөв таалаа!' : `Зөв хариулт: ${target.title}`}
            </div>
          )}
          {selected !== null && (
            <button type="button" className="game-action" onClick={start}>Дахин тоглох</button>
          )}
        </div>
      ) : (
        <button type="button" className="game-action game-start" onClick={start} disabled={!posterMovies.length}>
          {posterMovies.length ? 'Тоглож эхлэх' : 'Постер алга байна'}
        </button>
      )}
    </article>
  );
}

export function GamesSection({ movies }: { movies: GameMovie[] }) {
  return (
    <section className="section movie-games-section" id="games">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="eyebrow">BANTAN TV GAMES</p>
            <h2 className="section-title">Кинотой тоглоё</h2>
          </div>
        </div>
        <div className="games-grid">
          <QuizTeaser />
          <PosterGame movies={movies} />
        </div>
      </div>
    </section>
  );
}
