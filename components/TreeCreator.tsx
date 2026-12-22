'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { TreeArt } from '@/components/TreeArt';

const draftKey = 'bantan-tree-name-draft';

export function TreeCreator({ signedIn, busy, onCreate }: {
  signedIn: boolean;
  busy: boolean;
  onCreate: (title: string) => void;
}) {
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
    try {
      const draft = sessionStorage.getItem(draftKey);
      if (draft) { setTitle(draft); setStep(2); }
    } catch { /* The creator remains available without browser storage. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function review() {
    if (!title.trim()) return;
    try { sessionStorage.setItem(draftKey, title.trim()); } catch { /* Optional draft. */ }
    setStep(2);
  }

  if (step === 0) return <div className="tree-creator">
    <span className="tree-creator-free">Үнэгүй</span>
    <p>Нэрээ өгөөд, найзууддаа холбоосоо илгээн гацуураа хамт чимэглээрэй.</p>
    <button type="button" className="live-button" onClick={() => setStep(1)}>Гацуураа үүсгэх →</button>
  </div>;

  return <div className="tree-creator">
    <div className="tree-creator-steps" aria-label={`Алхам ${step} / 2`}>
      <span className="active"/><span className={step === 2 ? 'active' : ''}/>
    </div>
    {step === 1 ? <form onSubmit={event => { event.preventDefault(); review(); }}>
      <label htmlFor="tree-creator-name">Гацуурын нэр</label>
      <input id="tree-creator-name" autoFocus maxLength={60} required value={title}
        onChange={event => setTitle(event.target.value)} placeholder="Манай шинэ жилийн гацуур"/>
      <button className="live-button" disabled={!title.trim()}>Үргэлжлүүлэх →</button>
    </form> : <>
      <div className="tree-creator-review"><div><TreeArt mini/></div><strong>{title}</strong></div>
      {signedIn ? <button type="button" className="live-button" disabled={busy} onClick={() => {
        try { sessionStorage.removeItem(draftKey); } catch { /* Optional draft. */ }
        onCreate(title.trim());
      }}>{busy ? 'Үүсгэж байна…' : 'Гацуураа бүтээх'}</button>
      : <Link className="live-button" href="/login?next=/trees">Нэвтэрч үргэлжлүүлэх →</Link>}
    </>}
    <button type="button" className="tree-creator-back" onClick={() => setStep(step-1)}>← Буцах</button>
  </div>;
}
