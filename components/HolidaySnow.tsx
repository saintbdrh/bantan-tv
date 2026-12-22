'use client';

import { UIIcon } from '@/components/UIIcon';

import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';

export function HolidaySnow() {
  const [enabled,setEnabled]=useState(false);
  const [hidden,setHidden]=useState(false);
  const pathname=usePathname();
  useEffect(()=>{
    const visibility=()=>setHidden(document.hidden);
    const frame=requestAnimationFrame(()=>{try {setEnabled(localStorage.getItem('bantan-holiday-snow')!=='off');}catch{setEnabled(true);}visibility();});
    document.addEventListener('visibilitychange',visibility);
    return()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);};
  },[]);
  // Keep the playfield and dedicated viewing pages free of falling decoration.
  if(pathname.startsWith('/games') || pathname.startsWith('/quiz') || pathname.startsWith('/watch/') || pathname.startsWith('/movie/') || pathname.startsWith('/admin') || pathname.startsWith('/trees/'))return null;
  function toggle(){const next=!enabled;setEnabled(next);try{localStorage.setItem('bantan-holiday-snow',next?'on':'off');}catch{/* The toggle still works for this visit. */}}
  return <>
    {enabled&&<div className={`holiday-snow ${hidden?'holiday-snow-paused':''}`} aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{left:`${(i*47+9)%100}%`,width:i%4===0?4:2,height:i%4===0?4:2,animationDuration:`${18+i%7*2}s`,animationDelay:`-${i*1.7}s`,opacity:i%4===0?.45:.24}}/>)}</div>}
    <button type="button" className="holiday-snow-toggle" aria-pressed={enabled} onClick={toggle} aria-label={enabled?'Цасны хөдөлгөөн унтраах':'Цасны хөдөлгөөн асаах'}><UIIcon name="snow" size={15}/><span>{enabled?'Цас унтраах':'Цас асаах'}</span></button>
  </>;
}
