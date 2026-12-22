type IconName = 'clock'|'trend'|'trophy'|'clapper'|'mail'|'tree'|'snow'|'edit'|'star'|'check'|'menu'|'close'|'sparkle'|'search';

export function UIIcon({name, size=20}:{name:IconName;size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {name==='clock'&&<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>}
    {name==='trend'&&<><path d="m3 17 6-6 4 4 8-9M15 6h6v6"/></>}
    {name==='trophy'&&<><path d="M8 3h8v6a4 4 0 0 1-8 0V3ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 13v5m-5 3h10m-8-3h6"/></>}
    {name==='clapper'&&<><path d="M3 9h18v11H3zM3 9l-1-4 17-3 1 4ZM7 4l3 3m3-4 3 3M7 14h10"/></>}
    {name==='mail'&&<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>}
    {name==='tree'&&<><path d="m12 2 5 7h-3l5 7h-5v6h-4v-6H5l5-7H7z"/></>}
    {name==='snow'&&<><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/></>}
    {name==='edit'&&<><path d="m4 16-1 5 5-1L20 8l-4-4zM13 7l4 4"/></>}
    {name==='star'&&<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>}
    {name==='check'&&<path d="m4 12 5 5L20 6"/>}
    {name==='menu'&&<path d="M3 6h18M3 12h18M3 18h18"/>}
    {name==='close'&&<path d="m5 5 14 14M19 5 5 19"/>}
    {name==='sparkle'&&<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>}
    {name==='search'&&<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></>}
  </svg>;
}
