import { TreeDecoration } from '@/components/TreeDecoration';
import type { OrnamentKind, TreeAppearance } from '@/lib/trees';

type Decor = TreeAppearance['decor'];
const motifs: Record<Exclude<Decor,'classic'>,OrnamentKind[]> = {
  aurora:['crystal','comet','globe','ribbon'],
  royal:['lantern','star','bauble','bell'],
  candy:['candy','ribbon','heart','gift'],
  frost:['snow','crystal','globe','comet']
};
const glows = {aurora:'#91b7ff',royal:'#ffc75f',candy:'#ff78bd',frost:'#9deaff'};
const positions = [
  [195,105],[219,142],[173,167],[233,193],[152,214],[208,231],[253,251],
  [134,270],[180,282],[231,298],[273,316],[120,330],[164,343],[214,355],
  [289,370],[103,383],[149,399],[196,410],[248,420],[311,433],
  [86,444],[132,455],[178,463],[230,466],[280,456]
];

/** Reusable ornament symbols keep the scene and preset previews inexpensive. */
export function TreeThemeDecor({decor,prefix,mini=false}:{decor:Decor;prefix:string;mini?:boolean}) {
  if(decor==='classic')return null;
  const kinds=motifs[decor];
  return <g className="tree-theme-decor">
    <defs>
      <radialGradient id={`${prefix}-motif-glow`}>
        <stop stopColor={glows[decor]} stopOpacity=".65"/>
        <stop offset="1" stopColor={glows[decor]} stopOpacity="0"/>
      </radialGradient>
      {kinds.map((kind,i)=><symbol key={kind} id={`${prefix}-motif-${i}`} viewBox="0 0 48 52">
      <TreeDecoration kind={kind}/>
    </symbol>)}</defs>
    {positions.filter((_,i)=>mini?i%2===0:i%3!==1).map(([x,y],i)=>{
      const size=(i%4===0?34:27)*(mini?1.13:1);
      return <g key={i}>
        <circle cx={x} cy={y} r={size*.78} fill={`url(#${prefix}-motif-glow)`}/>
        <use href={`#${prefix}-motif-${i%kinds.length}`}
          x={x-size/2} y={y-size*.58} width={size} height={size*1.08}/>
      </g>;
    })}
  </g>;
}
