'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

// Last path sent, so a re-run effect (React Strict Mode, re-mounts) does not count twice.
let lastTracked: string | null = null;

/** Counts one view per page visit for the admin's traffic numbers (app/api/track). */
export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin') || pathname === lastTracked) return;
    lastTracked = pathname;
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  return null;
}
