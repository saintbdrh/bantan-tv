import type { TreeAppearance } from '@/lib/trees';

/** Drawn in a 48 by 48 box centered at the tree tip. */
export function TreeTopper({ topper }: { topper: TreeAppearance['topper'] }) {
  return <g transform="translate(200 42)" aria-hidden="true">
    {topper==='star' && <g strokeLinejoin="round">
      <path d="M0 -23 L5.7 -7.4 22 -7.1 9 3.4 14 20 0 10 -14 20 -9 3.4 -22 -7.1 -5.7 -7.4Z"
        fill="#d49b39" stroke="#ffe2a1" strokeWidth="1.2"/>
      <path d="M0 -23 0 0 -5.7 -7.4Z M0 0 22 -7.1 5.7 -7.4Z M0 0 14 20 9 3.4Z M0 0 -14 20 0 10Z M0 0 -22 -7.1 -9 3.4Z"
        fill="#f6ce72"/>
      <path d="M0 -23 0 0 -5.7 -7.4Z M0 0 -22 -7.1 -5.7 -7.4Z" fill="#ffe5a0"/>
    </g>}
    {topper==='snow' && <g stroke="#d9edf0" strokeWidth="2.7" strokeLinecap="round">
      {[0,60,120].map(a=><g key={a} transform={`rotate(${a})`}>
        <path d="M0 -20V20 M-6 -13L0 -8 6 -13 M-6 13L0 8 6 13"/>
      </g>)}
    </g>}
    {topper==='bow' && <g fill="#a94c42" stroke="#e29b80" strokeWidth="1.4" strokeLinejoin="round">
      <path d="M-2 0 Q-28 -24 -22 -3 Q-24 10 -2 2 Q-7 13 -13 20 L-3 16 2 5Z"/>
      <path d="M2 0 Q28 -24 22 -3 Q24 10 2 2 Q7 13 13 20 L3 16 -2 5Z"/>
      <rect x="-5" y="-5" width="10" height="11" rx="3" fill="#cc7257"/>
    </g>}
    {topper==='moon' && <path d="M8 -21 A21 21 0 1 0 19 12 A18 18 0 0 1 8 -21Z"
      fill="#e5bd72" stroke="#f6dca8" strokeWidth="1.4"/>}
  </g>;
}
