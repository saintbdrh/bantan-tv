import type { TreeAppearance } from '@/lib/trees';

const palettes = {
  aurora:['#72fff0','#8c8aff','#e998ff'],
  royal:['#fff1a5','#f4b744','#b96a24'],
  candy:['#ff83b3','#fff0be','#ff4e86'],
  frost:['#e4ffff','#7cdbff','#70aaff']
};

export function TreeThemeGarlands({decor,lights,prefix,twinkle=false}:{decor:TreeAppearance['decor'];lights:TreeAppearance['lights'];prefix:string;twinkle?:boolean}) {
  if(decor==='classic'||lights==='off')return null;
  const defaultLights={aurora:'ice',royal:'warm',candy:'rainbow',frost:'ice'} as const;
  const colors=lights===defaultLights[decor]?palettes[decor]:
    lights==='ice'?palettes.frost:lights==='rainbow'?palettes.candy:palettes.royal;
  return <g>
    <defs>
      <linearGradient id={`${prefix}-ribbon`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor={colors[0]}/><stop offset=".48" stopColor={colors[1]}/><stop offset="1" stopColor={colors[2]}/>
      </linearGradient>
      <radialGradient id={`${prefix}-shine`}>
        <stop stopColor={colors[0]}/><stop offset=".25" stopColor={colors[1]} stopOpacity=".7"/>
        <stop offset="1" stopColor={colors[1]} stopOpacity="0"/>
      </radialGradient>
    </defs>
    {[115,176,241,307,376,447].map((y,row)=>{
      const span=[25,47,73,101,131,157][row];
      const d=`M${200-span} ${y-8} Q200 ${y+26} ${200+span} ${y-15}`;
      return <g key={y}>
        <path d={d} fill="none" stroke={colors[1]} strokeWidth={decor==='frost'?2:7} opacity=".22"/>
        <path d={d} fill="none" stroke={`url(#${prefix}-ribbon)`}
          strokeWidth={decor==='royal'?4:decor==='frost'?1.4:3.2} strokeLinecap="round"/>
        {decor==='candy'&&<path d={d} fill="none" stroke="#fff4d0" strokeWidth="1.5" strokeDasharray="4 5"/>}
        {Array.from({length:4+row*2},(_,i)=>{
          const t=(i+.5)/(4+row*2);
          const x=200-span+2*span*t;
          const py=(1-t)**2*(y-8)+2*(1-t)*t*(y+26)+t*t*(y-15);
          return <g key={i} className={twinkle?'tree-light-twinkle':undefined} style={{animationDelay:`-${(row+i)*.31}s`}}>
            <circle cx={x} cy={py+2} r="9" fill={`url(#${prefix}-shine)`}/>
            {decor==='frost'?<path d={`M${x-1.4} ${py}l1.4 ${5+(i%3)*2} 1.4 -${5+(i%3)*2}Z`} fill={colors[0]}/>:
              <circle cx={x} cy={py+2} r="1.8" fill={i%2?colors[0]:'#fff4d3'}/>}
          </g>;
        })}
      </g>;
    })}
  </g>;
}
