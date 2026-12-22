import { DEFAULT_TREE_APPEARANCE, type TreeAppearance } from '@/lib/trees';
type Point = { x: number; y: number };
const round = (n: number) => Math.round(n * 10) / 10;
const point = (p: Point) => `${round(p.x)} ${round(p.y)}`;
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const along = (a: Point, b: Point, c: Point, t: number): Point => ({
  x: (1-t)**2*a.x + 2*(1-t)*t*b.x + t*t*c.x,
  y: (1-t)**2*a.y + 2*(1-t)*t*b.y + t*t*c.y,
});
const palettes = {
  classic:['#17392d','#204634','#2a513b','#345e43','#426b4c','#527958'],
  frosted:['#254238','#315344','#446756','#668471','#91a694','#bdc9b7'],
  blue:['#173640','#214651','#305764','#3b6873','#50808a','#71a0a4']
};
const lightColors = {
  warm:['#f7d497','#dfb16c'],
  rainbow:['#e57768','#e6bd70','#79c9b4','#8faee1','#ce8eb4'],
  ice:['#c3ebf2','#83b9d1'],
  off:[]
};
const rows = Array.from({length: 16}, (_,i) => 82 + i*24);
const width = (y: number) => Math.min(175, (y-52)*0.45);

/** Shared, deterministic evergreen illustration for the scene and share cards. */
export function TreeFoliage({ prefix, mini = false, appearance = DEFAULT_TREE_APPEARANCE }: {
  prefix: string; mini?: boolean; appearance?: TreeAppearance;
}) {
  const colors=palettes[appearance.style];
  const bulbs=lightColors[appearance.lights];
  const layers = rows.map((y, row) => {
    const shapes: string[] = [];
    const strokes = colors.map(() => '');
    for (const side of [-1, 1]) {
      const seed = row*193 + (side+1)*83;
      const half = width(y)*(0.92+noise(seed)*0.10);
      const tipY = y + noise(seed+1)*6;
      const rootY = y-36 + (noise(seed+8)-0.5)*5;
      // A bough bends out from the trunk and breaks into uneven hanging tips.
      let d = `M200 ${rootY} Q${round(200+side*half*.56)} ${round(y-29)} ${round(200+side*half)} ${round(tipY)}`;
      const teeth = Math.max(3, Math.round(half/13));
      for (let k=teeth; k>=1; k--) {
        const t=k/teeth;
        const x=200+side*half*t;
        const yy=y+7*(1-t) + noise(seed+k*3)*5;
        d+=` Q${round(x-side*3)} ${round(yy+4)} ${round(x-side*half/teeth*.65)} ${round(yy-3)}`;
      }
      d+=` Q200 ${y-2} 200 ${rootY}Z`;
      shapes.push(d);
      // Fine, tapered needles follow the direction of each bough.
      const count=Math.round(half*(mini ? 0.35 : 2.7));
      for(let k=0;k<count;k++) {
        const n=seed*37+k*7;
        const t=noise(n+1);
        const x=200+side*half*t;
        const upper=(1-t)**2*rootY+2*(1-t)*t*(y-29)+t*t*tipY;
        const lower=y+7*(1-t);
        const py=upper+(lower-upper)*noise(n+2);
        const length=3+noise(n+3)*7;
        const dx=side*length*(.55+noise(n+4)*.4);
        const dy=-length*(.15+noise(n+5)*.65);
        const w=.55+noise(n+6)*.75;
        const col=Math.min(5, Math.floor(noise(n+7)*4)+(py<upper+8?2:0));
        strokes[col]+=`M${round(x)} ${round(py)} Q${round(x+dx*.5)} ${round(py+dy*.65-w)} ${round(x+dx)} ${round(py+dy)} Q${round(x+dx*.45)} ${round(py+dy*.35+w)} ${round(x)} ${round(py)}Z `;
      }
    }
    return {shapes,strokes};
  }).reverse();
  return <g>
    <defs>
      <linearGradient id={`${prefix}-bark`} x1="0" x2="1">
        <stop stopColor="#614b36"/><stop offset=".45" stopColor="#927459"/><stop offset="1" stopColor="#483b2d"/>
      </linearGradient>
    </defs>
    <ellipse cx="200" cy="488" rx="148" ry="10" fill="#020b08" opacity=".45"/>
    <path d="M194 432 Q197 463 188 486 Q200 489 212 485 Q203 456 205 432Z" fill={`url(#${prefix}-bark)`}/>
    {layers.map(({shapes,strokes},i) => <g key={i}>
      {shapes.map((d,j)=><path key={j} d={d} fill={colors[i%3===0?2:1]}/>)}
      {strokes.map((d,j)=><path key={j} d={d} fill={colors[j]}/>)}
    </g>)}
    <path d="M200 55 L200 83 M200 73 L194 63 M200 78 L206 65 M200 82 L190 72 M200 84 L211 74" stroke="#467557" strokeWidth="1.6" strokeLinecap="round" fill="none"/>
    {appearance.lights!=='off' && (!appearance.decor || appearance.decor==='classic') && [132, 206, 287, 373, 446].map((y,row) => {
      const span=[35,61,91,125,151][row];
      const a={x:200-span,y:y-9}, b={x:200,y:y+20}, c={x:200+span,y:y-5};
      const count=3+row*2;
      return <g key={y}>
        <path d={`M${point(a)} Q${point(b)} ${point(c)}`} stroke="#796548" strokeWidth="1" fill="none" opacity=".8"/>
        {Array.from({length:count},(_,i)=>{
          const p=along(a,b,c,(i+0.5)/count);
          return <g key={i} className={appearance.twinkle && !mini?'tree-light-twinkle':undefined} style={{animationDelay:`-${(i+row)*0.31}s`}}>
            <circle cx={p.x} cy={p.y+3} r="5" fill={bulbs[(i+row)%bulbs.length]} opacity=".16"/>
            <path d={`M${round(p.x)} ${round(p.y)} v2`} stroke="#9e8455" strokeWidth="1.2"/>
            <ellipse cx={p.x} cy={p.y+3.5} rx="1.8" ry="2.5" fill={bulbs[(i+row)%bulbs.length]}/>
          </g>;
        })}
      </g>;
    })}
  </g>;
}
