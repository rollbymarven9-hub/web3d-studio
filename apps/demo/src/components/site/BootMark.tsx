'use client';

import { useLayoutEffect } from 'react';
import { appStarted } from '@/lib/boot';

/**
 * Tells the boot guard (src/lib/boot.ts) that the app is running and marks the document as
 * ready. Mounted once, in the root layout, so it also runs on pages without a story hero.
 *
 * A layout effect, as the Next.js guide on inline scripts asks: in development React resets the
 * attributes of <html> when Strict Mode remounts the tree, and this puts the mark back before
 * the browser paints.
 */
export function BootMark() {
  useLayoutEffect(() => {
    if (appStarted()) document.documentElement.dataset.js = 'ready';
  }, []);
  return null;
}
