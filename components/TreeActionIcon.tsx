export function TreeActionIcon({name}:{name:'gift'|'design'|'share'}) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name==='gift'&&<><rect x="3" y="9" width="18" height="4" rx="1"/>
      <path d="M5 13v8h14v-8M12 9v12M12 9c-7 0-8-6-4-6 3 0 4 6 4 6Zm0 0c7 0 8-6 4-6-3 0-4 6-4 6Z"/></>}
    {name==='design'&&<><path d="m12 2 2.1 6.9L21 11l-6.9 2.1L12 20l-2.1-6.9L3 11l6.9-2.1Z"/>
      <path d="M19 17v5m-2.5-2.5h5"/></>}
    {name==='share'&&<><path d="M12 15V3m-4 4 4-4 4 4M5 13v7h14v-7"/></>}
  </svg>;
}
