const blocks = [
  [91, 155, 'blue'], [125, 138, 'blue'], [159, 121, 'gold'],
  [57, 172, 'blue'], [91, 172, 'blue'], [125, 155, 'red'], [159, 138, 'gold'],
  [125, 172, 'red'], [159, 155, 'gold'], [159, 104, 'gold'],
] as const;

function Block({ x, y, color }: { x: number; y: number; color: 'blue' | 'red' | 'gold' }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M0 0 19 -10 38 0 19 10Z" fill={`url(#block-${color}-top)`} stroke="#ffffff42" strokeLinejoin="round"/>
    <path d="M0 0 19 10 19 30 0 20Z" fill={`url(#block-${color}-left)`} stroke="#00000038" strokeLinejoin="round"/>
    <path d="M19 10 38 0 38 20 19 30Z" fill={`url(#block-${color}-right)`} stroke="#00000038" strokeLinejoin="round"/>
    <path d="M3 1 19 9 35 1 M20 12 20 27" fill="none" stroke="#ffffff36" strokeWidth="1"/>
  </g>;
}

export function BlocksArtwork() {
  return <svg viewBox="0 0 240 246" className="community-art" aria-hidden="true">
    <defs>
      {([['blue','#64e3ff','#00a7d4','#006a9c'],['red','#ffab70','#f34d2e','#a62020'],['gold','#ffe994','#f8b91e','#b46a0d']] as const).map(([name,light,mid,dark])=><g key={name}>
        <linearGradient id={`block-${name}-top`} x2="1" y2="1"><stop stopColor={light}/><stop offset="1" stopColor={mid}/></linearGradient>
        <linearGradient id={`block-${name}-left`} x2="1" y2="1"><stop stopColor={mid}/><stop offset="1" stopColor={dark}/></linearGradient>
        <linearGradient id={`block-${name}-right`} x2="1" y2="1"><stop stopColor={mid}/><stop offset="1" stopColor={dark}/></linearGradient>
      </g>)}
      <radialGradient id="blocks-halo"><stop stopColor="#f38944" stopOpacity=".27"/><stop offset="1" stopColor="#f38944" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="142" cy="153" rx="99" ry="88" fill="url(#blocks-halo)"/>
    <g fill="none" stroke="#f5b36b" strokeOpacity=".22">
      <path d="m32 198 105 43 96-49M45 189l100 42 78-40M68 182l86 37 62-32"/>
      <path d="m61 203 86-44m-62 55 86-44m-60 55 86-44"/>
    </g>
    <g transform="translate(75 50)"><Block x={0} y={0} color="red"/><Block x={19} y={10} color="red"/><Block x={38} y={20} color="red"/><Block x={19} y={30} color="red"/></g>
    <path d="M111 96v20m10-15v14" stroke="#ffbd79" strokeOpacity=".5" strokeLinecap="round" strokeDasharray="3 5"/>
    {blocks.map(([x,y,color],i)=><Block key={i} x={x} y={y} color={color}/>)}
    <g fill="#ffd193"><path d="m45 94 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><circle cx="202" cy="84" r="2"/><circle cx="53" cy="145" r="1.5"/></g>
  </svg>;
}

const baubles = [[116,76,'#f4c16a'],[133,99,'#e87055'],[102,117,'#f4c16a'],[146,133,'#68c8bb'],[118,143,'#ed765c'],[86,160,'#e87055'],[137,172,'#f4c16a'],[163,184,'#e87055'],[105,190,'#68c8bb']];

export function TreeArtwork() {
  return <svg viewBox="0 0 240 246" className="community-art" aria-hidden="true">
    <defs>
      <linearGradient id="fir-gold" x2=".7" y2="1"><stop stopColor="#fff0b4"/><stop offset=".55" stopColor="#eeb75c"/><stop offset="1" stopColor="#ad652a"/></linearGradient>
      <radialGradient id="fir-halo"><stop stopColor="#85d8a0" stopOpacity=".24"/><stop offset="1" stopColor="#85d8a0" stopOpacity="0"/></radialGradient>
      <radialGradient id="fir-spark"><stop stopColor="#ffe39b" stopOpacity=".8"/><stop offset="1" stopColor="#ffc85f" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="124" cy="135" rx="105" ry="105" fill="url(#fir-halo)"/>
    <ellipse cx="123" cy="218" rx="91" ry="11" fill="#071d19" opacity=".7"/>
    <image href="/images/fir-classic.webp" x="33" y="30" width="180" height="187" className="community-fir-image"/>
    <g fill="none" stroke="#f2c46d" strokeWidth="2" strokeLinecap="round">
      <path d="M105 89q18 12 36 3M94 117q30 18 61 4M80 148q44 23 87 5M64 180q59 23 119 3"/>
    </g>
    {baubles.map(([x,y,c],i)=><g key={i}><circle cx={x} cy={y} r="11" fill="url(#fir-spark)" opacity=".65"/><path d={`M${x} ${Number(y)-5}v-4`} stroke="#e9c475"/><circle cx={x} cy={y} r="5.5" fill={String(c)} stroke="#ffffff55"/><circle cx={Number(x)-1.5} cy={Number(y)-2} r="1.5" fill="#fff4d1" opacity=".8"/></g>)}
    <path d="m123 14 4.7 10 11 1.5-8 7.7 2 11-9.7-5.3-9.7 5.3 2-11-8-7.7 11-1.5Z" fill="url(#fir-gold)" stroke="#fff0b3"/>
    <g fill="#f9db91"><path d="m49 85 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><path d="m193 112 1.5 4.5 4.5 1.5-4.5 1.5-1.5 4.5-1.5-4.5-4.5-1.5 4.5-1.5Z"/><circle cx="178" cy="68" r="2"/></g>
  </svg>;
}
