'use client';

import { useState } from 'react';
import { TreeDecoration } from '@/components/TreeDecoration';
import type { OrnamentKind } from '@/lib/trees';

const featured:OrnamentKind[]=['crystal','lantern','candy','comet','globe','ribbon'];
const classics:OrnamentKind[]=['bauble','gift','heart','bell','snow','letter'];

export function TreeDecorationPicker({kind,labels,onChange}:{
  kind:OrnamentKind;labels:Record<OrnamentKind,string>;onChange:(kind:OrnamentKind)=>void;
}) {
  const [showClassic,setShowClassic]=useState(()=>classics.includes(kind));
  function option(k:OrnamentKind) {
    return <button key={k} type="button" aria-label={labels[k]} aria-pressed={kind===k} onClick={()=>onChange(k)}>
      <TreeDecoration kind={k}/><span>{labels[k]}</span>
    </button>;
  }
  return <div className="tree-decoration-choices">
    <div className="tree-decoration-picker" role="group" aria-label="Чимэглэл сонгох">{featured.map(option)}</div>
    <button type="button" className="tree-more-decor" aria-expanded={showClassic}
      onClick={()=>setShowClassic(!showClassic)}>{showClassic?'Хураах':'Бусад чимэглэл'}</button>
    {showClassic&&<div className="tree-decoration-picker" role="group" aria-label="Бусад чимэглэл">{classics.map(option)}</div>}
  </div>;
}
