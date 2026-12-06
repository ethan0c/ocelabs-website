'use client';

import dynamic from 'next/dynamic';
import { useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isTool } from '@/lib/surface';

// WebGL only; nothing to render on the server, and it keeps three.js out of
// the first load.
const ShapeCanvas = dynamic(() => import('./ShapeCanvas'), { ssr: false });

/**
 * Marks <html data-tool> on tool and document routes (see lib/surface.ts) as
 * the route changes; the inline script in the layout covers the first paint.
 * Also mounts the two things every page shares: the shape and the cursor.
 */
export default function SurfaceSync() {
  const tool = isTool(usePathname());

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (tool) root.dataset.tool = '';
    else delete root.dataset.tool;
  }, [tool]);

  return (
    <>
      <ShapeCanvas />
      <Cursor />
    </>
  );
}

/** The "View" badge that follows the pointer over a project. Sized by --s. */
function Cursor() {
  useLayoutEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const root = document.documentElement;
    const onMove = (e: PointerEvent) => {
      root.style.setProperty('--cx', `${e.clientX}px`);
      root.style.setProperty('--cy', `${e.clientY}px`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <div className="s-cursor s-mono" aria-hidden="true">
      View
    </div>
  );
}
