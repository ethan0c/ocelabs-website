'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isTool } from '@/lib/surface';

/** What the tab says while the visitor is on another tab. Contact gets its own, since they were about to write. */
const AWAY = 'Still thinking it over? · OCE Labs';
const AWAY_CONTACT = 'Ready when you are · OCE Labs';

/**
 * Swaps the tab's title for a short line while the page is in the background,
 * and puts the real one back the moment they return. Only on the public site:
 * proposals, questionnaires and the studio keep their titles.
 */
export default function TabTitle() {
  const pathname = usePathname();

  useEffect(() => {
    if (isTool(pathname)) return;
    const away = pathname === '/contact' ? AWAY_CONTACT : AWAY;
    let real = '';
    const swap = () => {
      if (document.hidden) {
        if (document.title !== away) real = document.title;
        document.title = away;
      } else if (real) {
        document.title = real;
        real = '';
      }
    };
    document.addEventListener('visibilitychange', swap);
    return () => {
      document.removeEventListener('visibilitychange', swap);
      if (real) document.title = real;
    };
  }, [pathname]);

  return null;
}
