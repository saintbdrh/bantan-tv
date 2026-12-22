'use client';

import { useId } from 'react';
import { DEFAULT_TREE_APPEARANCE, type TreeAppearance } from '@/lib/trees';
import { TreeTopper } from '@/components/TreeTopper';
import { TreeSceneFoliage } from '@/components/TreeSceneFoliage';
import { TreeThemeDecor } from '@/components/TreeThemeDecor';
import { TreeThemeGarlands } from '@/components/TreeThemeGarlands';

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

export function TreeArt({ community = false, mini = false, appearance = DEFAULT_TREE_APPEARANCE, topperOccupied = false }: {
  community?: boolean; mini?: boolean; appearance?: TreeAppearance; topperOccupied?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return <svg viewBox="0 0 400 520" className={`tree-art${mini ? ' tree-art--mini' : ''}`} aria-hidden="true">
    <TreeSceneFoliage prefix={`tree-${uid}`} appearance={appearance} />
    <TreeThemeGarlands decor={appearance.decor ?? 'classic'} lights={appearance.lights} twinkle={appearance.twinkle} prefix={`garland-${uid}`}/>
    {!topperOccupied && <TreeTopper topper={appearance.topper}/>}
    <TreeThemeDecor decor={appearance.decor ?? 'classic'} prefix={`theme-${uid}`} mini={mini}/>
    {(community || !mini) && (!appearance.decor || appearance.decor==='classic') && <g>
      <defs>{[['#ffb0a1','#a21e2b','#581722'],['#ffe6a7','#c58a32','#715021']].map((colors,i)=>
        <radialGradient key={i} id={`orn-${uid}-${i}`} cx="30%" cy="26%" r="75%">
          <stop stopColor={colors[0]}/><stop offset=".42" stopColor={colors[1]}/><stop offset="1" stopColor={colors[2]}/>
        </radialGradient>)}</defs>
      {[[192,110],[218,143],[175,169],[230,192],[155,218],[207,232],[250,252],
        [137,269],[182,282],[228,297],[271,315],[123,328],[166,340],[215,354],
        [285,367],[104,382],[150,397],[196,408],[250,416],[307,431],[88,443],
        [132,452],[180,461],[230,464],[278,455]].map(([x,y],i)=><g key={i}>
        <path d={`M${x} ${y-8}v3`} stroke="#c7a565" strokeWidth=".9"/>
        <rect x={x-2} y={y-6} width="4" height="3" rx=".8" fill="#dfb56a"/>
        <circle cx={x} cy={y+1} r={i%3===0?6:5} fill={`url(#orn-${uid}-${i%2})`}/>
        <ellipse cx={x-1.8} cy={y-1} rx="1.1" ry="1.8" fill="#fff4d7" opacity=".65"/>
      </g>)}
    </g>}
  </svg>;
}
