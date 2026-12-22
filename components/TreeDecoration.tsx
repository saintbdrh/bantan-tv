'use client';

import { useId } from 'react';
import type { OrnamentKind } from '@/lib/trees';

export function TreeDecoration({kind}:{kind:OrnamentKind}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  return <svg viewBox="0 0 48 52" width="48" height="52" aria-hidden="true" className="tree-decoration-art">
    <defs>
      <radialGradient id={`${id}-red`} cx="28%" cy="22%" r="80%">
        <stop stopColor="#ffb19c"/><stop offset=".34" stopColor="#db4a42"/><stop offset="1" stopColor="#781c30"/>
      </radialGradient>
      <linearGradient id={`${id}-gold`} x1="0" x2="1" y1="0" y2="1">
        <stop stopColor="#fff0b2"/><stop offset=".4" stopColor="#e1ad55"/><stop offset="1" stopColor="#95602a"/>
      </linearGradient>
      <linearGradient id={`${id}-prism`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#d9ffff"/><stop offset=".28" stopColor="#62dfec"/>
        <stop offset=".58" stopColor="#8882f5"/><stop offset=".82" stopColor="#e67bd4"/><stop offset="1" stopColor="#624ab7"/>
      </linearGradient>
      <radialGradient id={`${id}-violet`} cx="28%" cy="23%" r="78%">
        <stop stopColor="#f2ceff"/><stop offset=".32" stopColor="#a868ed"/><stop offset=".7" stopColor="#613cb5"/><stop offset="1" stopColor="#2c195c"/>
      </radialGradient>
    </defs>
    {kind==='bauble'&&<>
      <path d="M21 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="#e8be78" strokeWidth="1.5"/>
      <rect x="19" y="10" width="10" height="6" rx="2" fill={`url(#${id}-gold)`}/>
      <circle cx="24" cy="31" r="16" fill={`url(#${id}-red)`}/>
      <ellipse cx="17" cy="24" rx="3" ry="5" transform="rotate(32 17 24)" fill="#fff1d8" opacity=".7"/>
    </>}
    {kind==='gift'&&<>
      <rect x="7" y="21" width="34" height="25" rx="3" fill={`url(#${id}-red)`}/>
      <rect x="5" y="16" width="38" height="8" rx="2" fill="#e76554"/>
      <path d="M21 16h6v30h-6z" fill={`url(#${id}-gold)`}/>
      <path d="M24 16C8 15 9 4 15 6c5 1 9 10 9 10Zm0 0C40 15 39 4 33 6c-5 1-9 10-9 10Z"
        stroke="#edc47b" strokeWidth="3" fill="none"/>
    </>}
    {kind==='heart'&&<path d="M24 45C18 39 4 29 5 18 6 7 19 6 24 17 29 6 42 7 43 18c1 11-13 21-19 27Z"
      fill={`url(#${id}-red)`} stroke="#ffb49c" strokeWidth="1"/>}
    {kind==='bell'&&<>
      <path d="M11 36c7-7 4-23 13-25 9 2 6 18 13 25l3 4H8Z" fill={`url(#${id}-gold)`}/>
      <circle cx="24" cy="44" r="4" fill="#e4b463"/><path d="M21 10a3 3 0 0 1 6 0" fill="none" stroke="#f4ce87" strokeWidth="2"/>
    </>}
    {kind==='snow'&&<g stroke="#c6edff" strokeWidth="2.6" strokeLinecap="round">
      {[0,60,120].map(a=><path key={a} transform={`rotate(${a} 24 26)`}
        d="M24 7v38m-6-31 6 6 6-6m-12 24 6-6 6 6"/>)}
    </g>}
    {kind==='letter'&&<>
      <rect x="5" y="13" width="38" height="29" rx="4" fill="#f1d9b1"/>
      <path d="m7 16 17 14 17-14" fill="none" stroke="#b78955" strokeWidth="1.7"/>
      <circle cx="24" cy="30" r="5" fill={`url(#${id}-red)`}/>
    </>}
    {kind==='star'&&<path d="m24 5 5 14 15 1-12 9 4 15-12-9-12 9 4-15L4 20l15-1Z"
      fill={`url(#${id}-gold)`} stroke="#ffe4a2" strokeWidth="1"/>}
    {kind==='crystal'&&<g stroke="#d2fbff" strokeWidth="1" strokeLinejoin="round">
      <path d="M24 3 37 17 33 36 24 50 14 36 11 17Z" fill={`url(#${id}-prism)`}/>
      <path d="m24 3-5 16 5 31 6-31Z" fill="#b4f8ff" opacity=".6"/>
      <path d="m11 17 8 2 5-16 6 16 7-2M14 36l5-17m11 0 3 17" fill="none"/>
    </g>}
    {kind==='lantern'&&<g>
      <path d="M19 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#f8d88d" strokeWidth="2"/>
      <path d="m13 14 4-5h14l4 5-3 4H16Z M14 39h20l-3 6H17Z" fill={`url(#${id}-gold)`}/>
      <path d="M16 17h16l3 11-4 12H17l-4-12Z" fill="#ffac46" stroke="#ffe9a4" strokeWidth="1.5"/>
      <path d="M20 18v21m8-21v21" stroke="#a96730" strokeWidth="2"/>
      <path d="M24 22c-6 8-5 13 0 14 5-1 6-6 0-14Z" fill="#fff4b4"/>
      <path d="M24 45v5" stroke="#f3c775" strokeWidth="2"/>
    </g>}
    {kind==='candy'&&<g>
      <path d="m24 29 3 20" stroke="#e6c998" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="23" cy="19" r="15" fill={`url(#${id}-red)`} stroke="#ffd7ae"/>
      <path d="M23 19c-2-8 10-8 10 1 0 8-12 12-19 4-6-7 0-17 10-18" fill="none" stroke="#fff0d4" strokeWidth="3.4" strokeLinecap="round"/>
      <ellipse cx="15" cy="11" rx="3" ry="2" fill="#fff" opacity=".65"/>
    </g>}
    {kind==='comet'&&<g>
      <path d="M4 44Q16 19 42 5 27 21 25 34L13 45Z" fill={`url(#${id}-prism)`}/>
      <path d="M6 39Q17 23 36 12M10 44q9-13 24-22" fill="none" stroke="#c5fcff" strokeWidth="2"/>
      <path d="m16 25 4 8 10 1-7 6 1 10-8-5-9 4 3-10-6-7 10 1Z" fill={`url(#${id}-gold)`} stroke="#fff1ab"/>
    </g>}
    {kind==='globe'&&<g>
      <circle cx="24" cy="23" r="17" fill={`url(#${id}-violet)`} stroke="#e5c6ff" strokeWidth="1.4"/>
      <path d="M11 30q8-7 15 0 8-6 12-1-3 10-14 11-10-1-13-10Z" fill="#abecff" opacity=".7"/>
      <path d="m23 15 2 4 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z" fill="#f9dc85"/>
      <ellipse cx="14" cy="15" rx="3" ry="6" transform="rotate(30 14 15)" fill="#fff" opacity=".65"/>
      <path d="M14 40h20l3 7H11Z" fill={`url(#${id}-gold)`}/>
    </g>}
    {kind==='ribbon'&&<g>
      <path d="M22 23 9 48l10-5 5 5 4-22 7 22 5-7 6 3-15-24Z" fill={`url(#${id}-violet)`}/>
      <path d="M23 22C2 4 2 9 5 22c3 9 12 8 18 1Zm2 0C46 4 46 9 43 22c-3 9-12 8-18 1Z" fill={`url(#${id}-prism)`} stroke="#d2b7ff" strokeWidth="1.3"/>
      <path d="m10 16 11 6m17-6-11 6" stroke="#f6d6ff" strokeWidth="2"/>
      <rect x="19" y="17" width="10" height="12" rx="4" fill={`url(#${id}-gold)`}/>
    </g>}
  </svg>;
}
