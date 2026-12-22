export function GameArtwork({kind}:{kind:'quiz'|'poster'}) {
  if(kind==='quiz') return <svg className="game-art" viewBox="0 0 220 190" aria-hidden="true">
    <defs>
      <linearGradient id="quiz-board" x2=".8" y2="1"><stop stopColor="#543127"/><stop offset="1" stopColor="#211a20"/></linearGradient>
      <linearGradient id="quiz-stripe" x2="1" y2="1"><stop stopColor="#ffdb86"/><stop offset="1" stopColor="#e87940"/></linearGradient>
      <radialGradient id="quiz-glow"><stop stopColor="#e99843" stopOpacity=".32"/><stop offset="1" stopColor="#e99843" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="115" cy="100" rx="102" ry="87" fill="url(#quiz-glow)"/>
    <g transform="rotate(-10 112 100)">
      <rect x="42" y="68" width="145" height="91" rx="10" fill="#100e15" opacity=".45" transform="translate(3 6)"/>
      <rect x="42" y="64" width="145" height="91" rx="9" fill="url(#quiz-board)" stroke="#b87953" strokeWidth="1.5"/>
      <path d="M52 80h124M55 133h70m-70 8h43" stroke="#eab579" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round"/>
      <path d="M56 93h48m-48 8h32" stroke="#f8ddbb" strokeOpacity=".65" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="151" cy="113" r="18" fill="#f0aa56" fillOpacity=".16" stroke="#efb86b"/>
      <path d="M145 107c0-8 13-9 13-1 0 5-7 5-7 10m0 5h.1" fill="none" stroke="#ffdb91" strokeWidth="3.5" strokeLinecap="round"/>
      <g transform="rotate(-9 44 62)">
        <rect x="42" y="42" width="145" height="24" rx="4" fill="#3e2926" stroke="#b87953"/>
        {[0,1,2,3,4].map(i=><path key={i} d={`M${46+i*28} 43h15l-12 22H${34+i*28}Z`} fill="url(#quiz-stripe)"/>)}
      </g>
      <circle cx="49" cy="65" r="3" fill="#f7c781"/>
    </g>
    <g fill="#ffd38b"><path d="m192 33 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><circle cx="26" cy="91" r="2"/><circle cx="187" cy="158" r="2"/></g>
  </svg>;
  return <svg className="game-art" viewBox="0 0 220 190" aria-hidden="true">
    <defs>
      <linearGradient id="poster-edge" x2="1" y2="1"><stop stopColor="#b9e6ee"/><stop offset="1" stopColor="#5a8baf"/></linearGradient>
      <linearGradient id="poster-sky" x2=".65" y2="1"><stop stopColor="#9379bb"/><stop offset=".5" stopColor="#476b9c"/><stop offset="1" stopColor="#182d4c"/></linearGradient>
      <radialGradient id="poster-glow"><stop stopColor="#70bddb" stopOpacity=".3"/><stop offset="1" stopColor="#70bddb" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="112" cy="103" rx="103" ry="84" fill="url(#poster-glow)"/>
    <g transform="rotate(15 130 94)"><rect x="83" y="23" width="83" height="128" rx="7" fill="#253c5b" stroke="#7aabc5"/><path d="M91 36h65v97H91Z" fill="#406184"/><path d="m92 117 22-39 18 19 13-28 12 48Z" fill="#293e5f"/></g>
    <g transform="rotate(-10 100 99)">
      <rect x="57" y="32" width="89" height="133" rx="7" fill="#101828" opacity=".5" transform="translate(3 5)"/>
      <rect x="55" y="29" width="89" height="133" rx="7" fill="url(#poster-edge)"/>
      <rect x="59" y="33" width="81" height="111" rx="4" fill="url(#poster-sky)"/>
      <circle cx="107" cy="65" r="16" fill="#ffc886"/>
      <path d="m59 118 22-37 17 24 13-19 29 39v19H59Z" fill="#263858"/>
      <path d="m59 131 27-27 18 18 16-13 20 22v13H59Z" fill="#17273d"/>
      <path d="M73 151h52" stroke="#315574" strokeWidth="3" strokeLinecap="round"/>
    </g>
    <g fill="#a6ddee"><path d="m177 98 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><circle cx="37" cy="55" r="2"/><circle cx="164" cy="163" r="2"/></g>
  </svg>;
}

export function GameCategoryIcon({kind}:{kind:'quiz'|'poster'}) {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind==='quiz' ? <><path d="M4 9h16v11H4zM4 9l-1-4 15-3 1 4Z"/><path d="m8 4 3 3m3-4 3 3M8 13h8"/></> : <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="m7 16 4-5 3 3 2-2 3 4"/><circle cx="15" cy="8" r="1.5"/></>}
  </svg>;
}
