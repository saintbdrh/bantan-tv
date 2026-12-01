'use client';

import { useId } from 'react';
import { COMMUNITY_TREE_SLOTS } from '@/lib/trees';

// The tree drawing behind the ornament buttons. Coordinates use the 400×520
// canvas that TREE_SLOTS / COMMUNITY_TREE_SLOTS are measured against, so the
// silhouette must keep covering those positions (tip near y 58, base near y 470).

type Tier = { top: number; bottom: number; half: number; teeth: number };
const TIERS: Tier[] = [
  { top: 58, bottom: 165, half: 66, teeth: 4 },
  { top: 118, bottom: 238, half: 102, teeth: 5 },
  { top: 185, bottom: 312, half: 132, teeth: 6 },
  { top: 255, bottom: 388, half: 156, teeth: 7 },
  { top: 330, bottom: 455, half: 176, teeth: 8 },
];
const LIGHT_COLORS = ['#ff6b5e', '#ffd45c', '#62d6ff', '#86f5b8', '#ff8fd6'];

const num = (n: number) => Math.round(n * 10) / 10;

/** Tier outline: gently curved sides and drooping branch tips along the bottom. */
function tierPath({ top, bottom, half, teeth }: Tier): string {
  const h = bottom - top;
  let d = `M200 ${top} C${num(200 - half * 0.32)} ${num(top + h * 0.38)} ${num(200 - half * 0.74)} ${num(bottom - h * 0.22)} ${num(200 - half)} ${bottom}`;
  const w = (half * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const x = 200 - half + i * w;
    d += ` Q${num(x + w / 2)} ${bottom + (i % 2 ? 11 : 17)} ${num(x + w)} ${bottom}`;
  }
  return `${d} C${num(200 + half * 0.74)} ${num(bottom - h * 0.22)} ${num(200 + half * 0.32)} ${num(top + h * 0.38)} 200 ${top}Z`;
}

/** Just the drooping bottom edge, for the frosted snow line. */
function tierEdge({ bottom, half, teeth }: Tier): string {
  const w = (half * 2) / teeth;
  let d = `M${num(200 - half)} ${bottom}`;
  for (let i = 0; i < teeth; i++) {
    const x = 200 - half + i * w;
    d += ` Q${num(x + w / 2)} ${bottom + (i % 2 ? 11 : 17)} ${num(x + w)} ${bottom}`;
  }
  return d;
}

/** A garland sagging across a tier, and points along it for the lights. */
function garland(t: Tier) {
  const y = t.bottom - 26;
  const span = t.half * 0.86;
  const from = { x: 200 - span, y: y - 18 };
  const to = { x: 200 + span, y: y - 6 };
  const ctrl = { x: 200, y: y + 34 };
  const at = (s: number) => ({
    x: (1 - s) ** 2 * from.x + 2 * (1 - s) * s * ctrl.x + s * s * to.x,
    y: (1 - s) ** 2 * from.y + 2 * (1 - s) * s * ctrl.y + s * s * to.y,
  });
  return { d: `M${num(from.x)} ${num(from.y)} Q${ctrl.x} ${ctrl.y} ${num(to.x)} ${num(to.y)}`, at };
}

/** Gently falling snow over the scene (CSS animation; still for reduced motion). */
export function Snowfall({ count = 28 }: { count?: number }) {
  return (
    <div className="tree-snow" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const size = 3 + ((i * 7) % 5);
        return (
          <span
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              width: size,
              height: size,
              animationDuration: `${9 + ((i * 13) % 9)}s`,
              animationDelay: `-${(i * 1.7) % 12}s`,
              opacity: 0.35 + ((i * 3) % 5) / 10,
            }}
          />
        );
      })}
    </div>
  );
}

export function TreeArt({ community = false, mini = false }: { community?: boolean; mini?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `${name}-${uid}`;
  const lights = TIERS.flatMap((tier, row) => {
    const g = garland(tier);
    const count = 3 + row;
    return Array.from({ length: count }, (_, i) => ({ ...g.at((i + 0.5) / count), color: LIGHT_COLORS[(i + row * 2) % LIGHT_COLORS.length], delay: ((i * 7 + row * 3) % 10) * 0.23 }));
  });

  return (
    <svg viewBox="0 0 400 520" className={`tree-art${mini ? ' tree-art--mini' : ''}`} aria-hidden="true">
      <defs>
        <linearGradient id={id('needles')} x1="0" x2="1" y1="0" y2="0.4">
          <stop offset="0" stopColor="#2f9c74" />
          <stop offset="0.45" stopColor="#1c7457" />
          <stop offset="1" stopColor="#0a3a2e" />
        </linearGradient>
        <linearGradient id={id('shade')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#03140f" stopOpacity="0.55" />
          <stop offset="0.35" stopColor="#03140f" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id('halo')}>
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.75" />
          <stop offset="0.4" stopColor="#ffcf6b" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ffcf6b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('ground')} cy="0.35">
          <stop offset="0" stopColor="#eaf7f4" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#bfe3dc" stopOpacity="0.16" />
          <stop offset="1" stopColor="#bfe3dc" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('trunk')} x1="0" x2="1">
          <stop offset="0" stopColor="#9a6544" />
          <stop offset="1" stopColor="#4d2c1c" />
        </linearGradient>
        <filter id={id('depth')} x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#010806" floodOpacity="0.55" />
        </filter>
        <filter id={id('glow')} x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      {/* Star glow, snowy ground, trunk */}
      <circle cx="200" cy="46" r="70" fill={`url(#${id('halo')})`} className="tree-halo" />
      {!mini && (
        <g className="tree-rays" stroke="#ffe7a3" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <line key={i} x1={num(200 + Math.cos(a) * 26)} y1={num(46 + Math.sin(a) * 26)} x2={num(200 + Math.cos(a) * (i % 2 ? 46 : 60))} y2={num(46 + Math.sin(a) * (i % 2 ? 46 : 60))} />;
          })}
        </g>
      )}
      <ellipse cx="200" cy="492" rx="196" ry="30" fill={`url(#${id('ground')})`} />
      <rect x="185" y="440" width="30" height="50" rx="5" fill={`url(#${id('trunk')})`} />

      {/* Tiers from the bottom up, so each casts a shadow on the one below */}
      {TIERS.slice().reverse().map((tier, i) => (
        <g key={i} filter={`url(#${id('depth')})`}>
          <path d={tierPath(tier)} fill={`url(#${id('needles')})`} />
          <path d={tierPath(tier)} fill={`url(#${id('shade')})`} />
          <path d={tierEdge(tier)} fill="none" stroke="#eef9f5" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}

      {/* Needle highlights on the lit side */}
      <g stroke="#7fe0b4" strokeOpacity="0.22" strokeWidth="2" strokeLinecap="round" fill="none">
        {TIERS.map((t, i) => (
          <path key={i} d={`M${num(200 - t.half * 0.18)} ${t.top + 34} Q${num(200 - t.half * 0.5)} ${num(t.top + (t.bottom - t.top) * 0.6)} ${num(200 - t.half * 0.78)} ${t.bottom - 6}`} />
        ))}
      </g>

      {/* Gold bead garlands */}
      <g fill="none" stroke="#f1c768" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="0.1 9">
        {TIERS.map((t, i) => <path key={i} d={garland(t).d} />)}
      </g>

      {community && (
        <g>
          {COMMUNITY_TREE_SLOTS.filter((_, index) => index > 0 && index % 5 === 0).map((point, index) => (
            <g key={index}>
              <circle cx={point.x * 4} cy={point.y * 5.2} r="4" fill={['#e0665a', '#e8c46e', '#7fcbb2'][index % 3]} />
              <circle cx={point.x * 4 - 1.3} cy={point.y * 5.2 - 1.4} r="1.2" fill="#fff" fillOpacity="0.7" />
            </g>
          ))}
        </g>
      )}

      {/* Twinkling lights */}
      {!mini && (
        <g filter={`url(#${id('glow')})`} opacity="0.75">
          {lights.map((l, i) => <circle key={i} cx={num(l.x)} cy={num(l.y + 5)} r="7" fill={l.color} className="tree-light" style={{ animationDelay: `${l.delay}s` }} />)}
        </g>
      )}
      <g>
        {lights.map((l, i) => (
          <g key={i} className={mini ? undefined : 'tree-light'} style={mini ? undefined : { animationDelay: `${l.delay}s` }}>
            <rect x={num(l.x - 1.6)} y={num(l.y - 1)} width="3.2" height="3" rx="0.6" fill="#3b4a40" />
            <ellipse cx={num(l.x)} cy={num(l.y + 5)} rx="3.4" ry="4.4" fill={l.color} />
            <ellipse cx={num(l.x - 1)} cy={num(l.y + 3.6)} rx="1" ry="1.5" fill="#fff" fillOpacity="0.75" />
          </g>
        ))}
      </g>

      {/* Presents */}
      {!mini && (
        <g>
          <g transform="translate(112 470)">
            <rect width="54" height="38" rx="3" fill="#c8413b" />
            <rect x="23" width="8" height="38" fill="#f6d27a" />
            <rect y="13" width="54" height="7" fill="#f6d27a" />
            <path d="M27 0c-9-12-22-6-14 0zM27 0c9-12 22-6 14 0z" fill="none" stroke="#f6d27a" strokeWidth="3" />
          </g>
          <g transform="translate(226 476)">
            <rect width="44" height="32" rx="3" fill="#2f6fb8" />
            <rect x="18" width="7" height="32" fill="#f2f2f2" />
            <rect y="11" width="44" height="6" fill="#f2f2f2" />
            <path d="M21.5 0c-7-10-18-5-11 0zM21.5 0c7-10 18-5 11 0z" fill="none" stroke="#f2f2f2" strokeWidth="2.6" />
          </g>
          <g transform="translate(272 484)">
            <rect width="34" height="24" rx="3" fill="#e2b34c" />
            <rect x="14" width="6" height="24" fill="#b33a5b" />
            <rect y="8" width="34" height="5" fill="#b33a5b" />
          </g>
        </g>
      )}
    </svg>
  );
}
