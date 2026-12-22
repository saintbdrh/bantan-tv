'use client';

import Link from 'next/link';
import { UIIcon } from '@/components/UIIcon';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ORNAMENTS, treeSlots, COMMUNITY_TREE_ID, type Ornament, type OrnamentKind, type Tree } from '@/lib/trees';
import { TreeShareControls } from '@/components/TreeShareControls';
import { Snowfall, TreeArt } from '@/components/TreeArt';
import { TreeCreator } from '@/components/TreeCreator';
import { TreeEditorDialog } from '@/components/TreeEditorDialog';
import { TreeAppearanceControls } from '@/components/TreeAppearanceControls';
import { TreeActionIcon } from '@/components/TreeActionIcon';
import { TreeDecoration } from '@/components/TreeDecoration';
import { TreeDecorationPicker } from '@/components/TreeDecorationPicker';
import { parseTreeAppearance, type TreeAppearance } from '@/lib/trees';

const ornamentLabels: Record<OrnamentKind,string> = {
  bauble:'Бөмбөлөг',gift:'Бэлэг',heart:'Зүрх',bell:'Хонх',snow:'Цас',letter:'Захидал',star:'Од',
  crystal:'Болор',lantern:'Дэнлүү',candy:'Чихэр',comet:'Сүүлт од',globe:'Цасан бөмбөлөг',ribbon:'Тууз'
};

type Data = { trees?: Tree[]; mine?: {id:string}|null; tree?:Tree; ornaments?:Ornament[]; userId:string|null };

export function ChristmasTrees({ id, embedded=false }: {id?:string;embedded?:boolean}) {
  const router=useRouter();
  const [data,setData]=useState<Data|null>(null);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [renaming,setRenaming]=useState(false);
  const [newTitle,setNewTitle]=useState('');
  const [localAppearance,setLocalAppearance]=useState<TreeAppearance|null>(null);
  const [selected,setSelected]=useState<number|null>(null);
  const [kind,setKind]=useState<OrnamentKind>('crystal');
  const [message,setMessage]=useState('');
  const [loading,setLoading]=useState(true);
  const load=useCallback(async()=>{
    const response=await fetch(`/api/trees${id?`?id=${encodeURIComponent(id)}`:''}`,{cache:'no-store'});
    const body=await response.json() as Data & {error?:string};
    if (!response.ok) throw new Error(body.error);
    setData(body);setLoading(false);
  },[id]);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(`/api/trees${id?`?id=${encodeURIComponent(id)}`:''}`,{cache:'no-store',signal:controller.signal}).then(async response=>{
      const body=await response.json() as Data & {error?:string};
      if(!response.ok)throw new Error(body.error);
      setData(body);setLoading(false);
    }).catch(error=>{if(error.name!=='AbortError'){setError(error.message);setLoading(false);}});
    return()=>controller.abort();
  },[id]);

  useEffect(()=>{
    if(!notice)return;
    const timer=window.setTimeout(()=>setNotice(''),6000);
    return ()=>window.clearTimeout(timer);
  },[notice]);

  async function mutate(body:Record<string,unknown>) {
    setBusy(true);setError('');setNotice('');
    try {
      const response=await fetch('/api/trees',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const result=await response.json() as {id?:string;error?:string};
      if(!response.ok) throw new Error(result.error);
      if(body.action==='create') { router.push(`/trees/${result.id}`);return; }
      await load();
      if(body.action==='rename') { setRenaming(false);setNotice('Гацуурын нэр шинэчлэгдлээ.');return; }
      setMessage('');setSelected(null);
      setNotice(body.action==='remove'?'Чимэглэлийг авлаа.':'Таны чимэглэл, мэндчилгээ нэмэгдлээ!');
    } catch(error) {setError(error instanceof Error?error.message:'Алдаа гарлаа.');}
    finally {setBusy(false);}
  }

  const community=id===COMMUNITY_TREE_ID;
  const slots=treeSlots(id ?? '');
  const ornament=data?.ornaments?.find(item=>item.slot===selected);
  const mine=data?.userId && data?.tree?.user_id===data.userId;
  const localOnly=community || !mine;
  const appearance=localAppearance ?? parseTreeAppearance(data?.tree?.appearance);
  const treeId=data?.tree?.id;

  useEffect(()=>{
    if(!id || !treeId)return;
    const frame=requestAnimationFrame(()=>{
      try {
        const saved=localOnly?localStorage.getItem(`bantan-tree-appearance-${id}`):null;
        setLocalAppearance(saved?parseTreeAppearance(saved):null);
      } catch { setLocalAppearance(null); }
    });
    return ()=>cancelAnimationFrame(frame);
  },[id,localOnly,treeId]);

  async function saveAppearance(next:TreeAppearance) {
    if(localOnly) {
      try { localStorage.setItem(`bantan-tree-appearance-${id}`,JSON.stringify(next)); } catch { return false; }
      setLocalAppearance(next);
      setNotice('Загвар шинэчлэгдлээ.');
      return true;
    }
    setBusy(true);setError('');
    try {
      const response=await fetch('/api/trees',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'appearance',treeId:id,appearance:next})});
      const result=await response.json() as {error?:string};
      if(!response.ok)throw new Error(result.error);
      await load();setLocalAppearance(null);setNotice('Загвар хадгалагдлаа.');
      return true;
    } catch { return false; } finally {setBusy(false);}
  }

  function startDecoration() {
    let slot=slots.findIndex((_,index)=>index>0 && !data?.ornaments?.some(item=>item.slot===index));
    if(slot<0 && !data?.ornaments?.some(item=>item.slot===0))slot=0;
    if(slot<0)return;
    setSelected(slot);setKind(slot===0?'star':'crystal');setError('');setMessage('');
  }

  function selectTreePosition(event: React.MouseEvent<HTMLButtonElement>) {
    if(event.detail===0){startDecoration();return;}
    const canvas=event.currentTarget.parentElement?.getBoundingClientRect();
    if(!canvas)return;
    const x=(event.clientX-canvas.left)/canvas.width*100;
    const y=(event.clientY-canvas.top)/canvas.height*100;
    let closest=-1;
    let distance=Infinity;
    slots.forEach((slot,index)=>{
      if(index===0 || data?.ornaments?.some(item=>item.slot===index))return;
      const d=((slot.x-x)*canvas.width)**2+((slot.y-y)*canvas.height)**2;
      if(d<distance){distance=d;closest=index;}
    });
    if(closest<0){startDecoration();return;}
    setSelected(closest);setKind('crystal');setMessage('');setError('');
  }

  function rememberSelection() {
    try {
      sessionStorage.setItem('bantan-tree-decoration-draft', JSON.stringify({id,slot:selected,kind,message}));
    } catch { /* Login still works when storage is unavailable. */ }
  }

  useEffect(()=>{
    if(!id || !data?.userId)return;
    const frame=requestAnimationFrame(()=>{
      try {
        const saved=sessionStorage.getItem('bantan-tree-decoration-draft');
        if(!saved)return;
        const draft=JSON.parse(saved) as {id:string;slot:number;kind:OrnamentKind;message:string};
        if(draft.id!==id)return;
        sessionStorage.removeItem('bantan-tree-decoration-draft');
        if(!Number.isInteger(draft.slot) || !treeSlots(id)[draft.slot] ||
          data.ornaments?.some(item=>item.slot===draft.slot) || !(draft.kind in ORNAMENTS))return;
        setSelected(draft.slot);setKind(draft.kind);setMessage(String(draft.message ?? '').slice(0,240));
      } catch { /* Ignore an unavailable or malformed draft. */ }
    });
    return ()=>cancelAnimationFrame(frame);
  },[id,data?.userId,data?.ornaments]);

  return <>
    {loading && <p role="status">Гацуурыг ачаалж байна…</p>}
    {error && selected===null && <div className="community-error" role="alert">{error} {!data && <button className="ghost-button" onClick={()=>{setError('');void load().catch(e=>setError(e.message));}}>Дахин ачаалах</button>}</div>}
    <p className={id&&notice?'community-status tree-status-toast':'community-status'} role="status">{notice}</p>
    {!id && data && <>
      <section className="official-tree-section" aria-label="Bantan TV-ийн их гацуур"><ChristmasTrees id={COMMUNITY_TREE_ID} embedded/></section>
      <div className="tree-welcome community-panel"><div><h2>Өөрийн гацуур</h2><p>Гацуураа бүтээгээд найзуудтайгаа хуваалцаарай.</p></div><div className="tree-create">{data.mine?<Link className="live-button" href={`/trees/${data.mine.id}`}>Миний гацуур →</Link>:<TreeCreator signedIn={!!data.userId} busy={busy} onCreate={title=>void mutate({action:'create',title})}/>}</div><span className="tree-welcome-icon" aria-hidden="true"><UIIcon name="sparkle" size={150}/></span></div>
      <div className="section-header"><h2 className="section-title">Гацуурын төгөл</h2><span className="community-muted">Шинэ 30 гацуур</span></div>
      {data.trees?.length?<div className="tree-gallery">{data.trees.map(tree=><Link className="tree-preview community-panel" href={`/trees/${tree.id}`} key={tree.id}><div className="mini-tree" aria-hidden="true"><TreeArt mini appearance={parseTreeAppearance(tree.appearance)}/></div><h3>{tree.title}</h3><p>{tree.name}</p><span className="tree-count">{tree.count} / 25 чимэглэл</span><span className="tree-visit">Мэндчилгээ үлдээх ↗</span></Link>)}</div>:<div className="community-panel tree-empty"><span aria-hidden="true"><UIIcon name="tree" size={48}/></span><h3>Эхний гацуурыг та бүтээгээрэй.</h3><p className="community-muted">Энд найзуудын тань гацуур нэмэгдэнэ.</p></div>}
    </>}
    {id && data?.tree && <div className="tree-experience">
      <div className="tree-detail-heading"><div>{!embedded&&<Link href="/trees" className="tree-scene-back" aria-label="Гацуурын төгөл рүү буцах">←</Link>}{renaming?<form className="tree-rename" onSubmit={event=>{event.preventDefault();void mutate({action:'rename',treeId:id,title:newTitle});}}><input aria-label="Гацуурын нэр" maxLength={60} required autoFocus value={newTitle} onChange={event=>setNewTitle(event.target.value)} onKeyDown={event=>{if(event.key==='Escape')setRenaming(false);}}/><button className="live-button" disabled={busy || !newTitle.trim() || newTitle.trim()===data.tree.title}>{busy?'Хадгалж байна…':'Хадгалах'}</button><button type="button" className="ghost-button" disabled={busy} onClick={()=>setRenaming(false)}>Болих</button></form>:<div className="tree-title-row"><h2>{data.tree.title}</h2>{mine && !community && <button type="button" className="ghost-button tree-rename-button" onClick={()=>{setNewTitle(data.tree?.title ?? '');setRenaming(true);setNotice('');}}><UIIcon name="edit" size={15}/> Нэр засах</button>}</div>}{!community&&<p>{data.tree.name} · {data.ornaments?.length ?? 0} чимэглэл</p>}</div></div>
      <div className={`tree-detail-layout ${community?'official-tree-layout':''}`}><div className={`christmas-scene scene-painting ${community?"official-tree-scene":""}`}><Snowfall/><div className={community?"official-tree-scroll":"personal-tree-scroll"}><div className="tree-canvas"><TreeArt community={community} appearance={appearance} topperOccupied={!!data.ornaments?.some(item=>item.slot===0)}/>
      {<button type="button" className="tree-place-target" aria-label="Гацуур дээр чимэглэл байрлуулах" onClick={selectTreePosition}/>}
      {slots.map((position,slot)=>{
        const item=data.ornaments?.find(o=>o.slot===slot);
        if(!item && slot!==0 && selected!==slot)return null;
        return <button key={slot} type="button" className={`ornament-slot ${slot===0?'tree-star':''} ${item?'occupied':''} ${selected===slot?'selected':''}`} style={{left:`${position.x}%`,top:`${position.y}%`}} aria-label={item?`${item.name}: ${item.message || ORNAMENTS[item.kind]}`:slot===0?'Оройн од өлгөх':`${slot} дугаар байрлалд чимэглэл өлгөх`} aria-pressed={selected===slot} onClick={()=>{setSelected(slot);setKind(slot===0?'star':'crystal');setMessage('');setError('');}}>{item?<TreeDecoration kind={item.kind}/>:selected===slot?<TreeDecoration kind={kind}/>:null}</button>;
      })}</div></div><div className="tree-scene-dock"><div className="tree-heading-actions">{<button type="button" className="live-button" disabled={busy || data.ornaments?.length===slots.length} onClick={startDecoration}><TreeActionIcon name="gift"/>Чимэглэх</button>}<TreeAppearanceControls appearance={appearance} localOnly={localOnly} busy={busy} onSave={saveAppearance}/><TreeShareControls appearance={localOnly?parseTreeAppearance(data.tree.appearance):appearance} id={id} title={data.tree.title} ornaments={(data.ornaments ?? []).map(({slot,kind})=>({slot,kind}))}/></div></div></div>
      <TreeEditorDialog variant="decoration" open={selected!==null} onDismiss={()=>{setSelected(null);setError('');}}>
      <aside className="tree-decoration-editor">
        <h3>{ornament?'Мэндчилгээ':'Чимэглэл'}</h3>
        {error&&<p className="community-error" role="alert">{error}</p>}
        {ornament?<div className="ornament-message">
          <span className="ornament-large"><TreeDecoration kind={ornament.kind}/></span>
          <blockquote>{ornament.message || 'Шинэ жилийн мэнд!'}</blockquote><p>— {ornament.name}</p>
          {data.userId && (mine || ornament.author_id===data.userId) &&
            <button className="ghost-button" disabled={busy} onClick={()=>void mutate({action:'remove',treeId:id,ornamentId:ornament.id})}>Чимэглэлийг авах</button>}
        </div>:selected!==null&&<form onSubmit={event=>{
          event.preventDefault();void mutate({action:'decorate',treeId:id,slot:selected,kind,message});
        }}>
          {selected!==0&&<TreeDecorationPicker kind={kind} labels={ornamentLabels} onChange={setKind}/>}
          <details className="tree-wish-details" open={message.length>0?true:undefined}>
            <summary>Мэндчилгээ нэмэх</summary>
            <label className="visually-hidden" htmlFor="tree-wish">Мэндчилгээ</label>
            <textarea id="tree-wish" maxLength={240} rows={3} value={message}
              onChange={event=>setMessage(event.target.value)} placeholder="Мэндчилгээ бичих…"/>
            <small>Таны нэр, мэндчилгээ нийтэд харагдана.</small>
          </details>
          {data.userId?<button className="live-button" disabled={busy}>{busy?'Өлгөж байна…':'Өлгөх'}</button>:
            <Link className="live-button" onClick={rememberSelection} href={`/login?next=/trees/${id}`}>Нэвтэрч өлгөх</Link>}
        </form>}
      </aside>
      </TreeEditorDialog></div>
    </div>}
  </>;
}
