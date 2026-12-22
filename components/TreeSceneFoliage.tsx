import type { TreeAppearance } from '@/lib/trees';

const bulbs = {
  warm:['#ffe0a0','#ffc46d','#fff0c5'],
  rainbow:['#ff7870','#ffd57c','#7be5b4','#83caff','#ef95cd'],
  ice:['#c6f1ff','#91d9ff','#e3f8ff'],
  off:[]
};

/** The scene uses a single local texture for the needles and a small SVG for lights. */
export function TreeSceneFoliage({appearance, prefix}:{appearance:TreeAppearance;prefix:string}) {
  const colors=appearance.decor && appearance.decor!=='classic'?[]:bulbs[appearance.lights];
  return <g>
    <image href={`/images/fir-${appearance.style}.webp`} x="0" y="0" width="400" height="520"/>
    <defs>{colors.map((color,i)=><radialGradient key={color} id={`${prefix}-glow-${i}`}>
      <stop stopColor={color} stopOpacity=".85"/><stop offset=".3" stopColor={color} stopOpacity=".32"/>
      <stop offset="1" stopColor={color} stopOpacity="0"/>
    </radialGradient>)}</defs>
    {colors.length>0&&[112,172,238,305,375,445].map((y,row)=>{
      const span=[23,46,71,99,130,156][row];
      const count=4+row*2;
      return <g key={y}>
        <path d={`M${200-span} ${y-5} Q200 ${y+21} ${200+span} ${y-3}`}
          fill="none" stroke="#a68a55" strokeWidth=".65" opacity=".65"/>
        {Array.from({length:count},(_,i)=>{
          const t=(i+.45)/count;
          const x=200-span+2*span*t;
          const py=(1-t)**2*(y-5)+2*(1-t)*t*(y+21)+t*t*(y-3)+2;
          const c=(i+row)%colors.length;
          return <g key={i} className={appearance.twinkle?'tree-light-twinkle':undefined}
            style={{animationDelay:`-${(i+row)*.37}s`}}>
            <circle cx={x} cy={py} r="8" fill={`url(#${prefix}-glow-${c})`}/>
            <ellipse cx={x} cy={py} rx="1.7" ry="2.2" fill={colors[c]}/>
            <circle cx={x-.4} cy={py-.7} r=".8" fill="#fff8e6"/>
          </g>;
        })}
      </g>;
    })}
  </g>;
}
