'use client';

import { UIIcon } from '@/components/UIIcon';

import { useState } from 'react';
import { TreeArt } from '@/components/TreeArt';
import { TreeEditorDialog } from '@/components/TreeEditorDialog';
import { TreeTopper } from '@/components/TreeTopper';
import { TreeActionIcon } from '@/components/TreeActionIcon';
import type { TreeAppearance } from '@/lib/trees';

const presets: {name:string;appearance:TreeAppearance}[] = [
  {name:'Алтан ой',appearance:{style:'classic',lights:'warm',topper:'star',twinkle:false,decor:'classic'}},
  {name:'Туйлын туяа',appearance:{style:'blue',lights:'ice',topper:'moon',twinkle:true,decor:'aurora'}},
  {name:'Хааны ордон',appearance:{style:'classic',lights:'warm',topper:'star',twinkle:true,decor:'royal'}},
  {name:'Чихэрлэг баяр',appearance:{style:'classic',lights:'rainbow',topper:'bow',twinkle:true,decor:'candy'}},
  {name:'Мөсөн үлгэр',appearance:{style:'frosted',lights:'ice',topper:'snow',twinkle:false,decor:'frost'}}
];
type Section = 'style' | 'lights' | 'topper';
const sections: {id:Section;label:string}[] = [
  {id:'style',label:'Гацуур'}, {id:'lights',label:'Гэрэл'}, {id:'topper',label:'Орой'}
];
const styleOptions = [
  {id:'classic',label:'Ногоон'}, {id:'frosted',label:'Цастай'}, {id:'blue',label:'Хөх ногоон'}
] as const;
const lightOptions = [
  {id:'warm',label:'Дулаан'}, {id:'rainbow',label:'Олон өнгө'}, {id:'ice',label:'Мөсөн'}, {id:'off',label:'Унтраах'}
] as const;
const topperOptions = [
  {id:'star',label:'Од'}, {id:'snow',label:'Цас'}, {id:'bow',label:'Тууз'}, {id:'moon',label:'Сар'}
] as const;

function sameAppearance(a:TreeAppearance,b:TreeAppearance) {
  return a.style===b.style && a.lights===b.lights && a.topper===b.topper &&
    a.twinkle===b.twinkle && a.decor===b.decor;
}

export function TreeAppearanceControls({appearance,localOnly,busy,onSave}: {
  appearance:TreeAppearance;localOnly:boolean;busy:boolean;
  onSave:(appearance:TreeAppearance)=>Promise<boolean>;
}) {
  const [open,setOpen]=useState(false);
  const [section,setSection]=useState<Section>('style');
  const [draft,setDraft]=useState(appearance);
  const [advanced,setAdvanced]=useState(false);
  const [saveFailed,setSaveFailed]=useState(false);

  function show() {
    setDraft(appearance);setSection('style');setAdvanced(false);setSaveFailed(false);setOpen(true);
  }

  return <>
    <button type="button" className="ghost-button" onClick={show}><TreeActionIcon name="design"/>Загвар</button>
    <TreeEditorDialog open={open} onDismiss={()=>setOpen(false)} label="Гацуурын загвар">
      {open&&<div className="appearance-editor preset-editor">
        <h3>Загвар сонгох</h3>
        <div className={`tree-preset-live tree-preset-${draft.decor}`}>
          <TreeArt community appearance={draft}/>
        </div>
        <div className="tree-preset-grid" role="group" aria-label="Бэлэн загварууд">
          {presets.map(p=><button key={p.name} type="button" aria-pressed={sameAppearance(draft,p.appearance)}
            onClick={()=>setDraft(p.appearance)}>
            <span className={`tree-preset-image tree-preset-${p.appearance.decor}`}>
              <TreeArt mini community appearance={p.appearance}/>
            </span>
            <span className="tree-preset-name">{p.name}</span>
            {sameAppearance(draft,p.appearance)&&<span className="tree-preset-check" aria-hidden="true"><UIIcon name="check" size={15}/></span>}
          </button>)}
        </div>
        <details className="tree-advanced" open={advanced} onToggle={e=>setAdvanced(e.currentTarget.open)}>
          <summary>Өөрөө тохируулах</summary>
          <div className="appearance-tabs" role="group" aria-label="Загварын хэсэг">
            {sections.map(s=><button key={s.id} type="button" aria-pressed={section===s.id}
              onClick={()=>setSection(s.id)}>{s.label}</button>)}
          </div>
          {section==='style'&&<div className="appearance-options">{styleOptions.map(o=>
            <button key={o.id} type="button" aria-pressed={draft.style===o.id}
              onClick={()=>setDraft({...draft,style:o.id})}>{o.label}</button>)}</div>}
          {section==='lights'&&<>
            <div className="appearance-options">{lightOptions.map(o=>
              <button key={o.id} type="button" aria-pressed={draft.lights===o.id}
                onClick={()=>setDraft({...draft,lights:o.id})}>{o.label}</button>)}</div>
            <label className="appearance-toggle"><input type="checkbox" checked={draft.twinkle}
              disabled={draft.lights==='off'} onChange={e=>setDraft({...draft,twinkle:e.target.checked})}/> Анивчих</label>
          </>}
          {section==='topper'&&<div className="appearance-options">{topperOptions.map(o=>
            <button key={o.id} type="button" aria-pressed={draft.topper===o.id}
              onClick={()=>setDraft({...draft,topper:o.id})}>
              <svg viewBox="174 17 52 50" aria-hidden="true"><TreeTopper topper={o.id}/></svg>{o.label}
            </button>)}</div>}
        </details>
        {localOnly&&<p className="appearance-note">Зөвхөн таны дэлгэцэд хадгалагдана.</p>}
        {saveFailed&&<p className="community-error" role="alert">Хадгалж чадсангүй. Дахин оролдоно уу.</p>}
        <button type="button" className="live-button appearance-save" disabled={busy}
          onClick={async()=>{setSaveFailed(false);if(await onSave(draft))setOpen(false);else setSaveFailed(true);}}>
          {busy?'Хадгалж байна…':'Хадгалах'}
        </button>
      </div>}
    </TreeEditorDialog>
  </>;
}
