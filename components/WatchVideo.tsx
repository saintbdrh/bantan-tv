'use client';

import type { CSSProperties } from 'react';

/**
 * The watch page's trailer player. A client component only so it can block the
 * right-click menu; like TrailerVideo, it also hides the "Download" control.
 * This deters casual saving, it does not make the file private.
 */
export function WatchVideo({ src, poster, style }: { src: string; poster?: string; style?: CSSProperties }) {
  return (
    <video
      src={src}
      controls
      controlsList="nodownload"
      onContextMenu={(e) => e.preventDefault()}
      playsInline
      poster={poster}
      style={style}
    />
  );
}
