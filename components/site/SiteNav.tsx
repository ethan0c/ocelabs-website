'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import Logo from '@/components/Logo';
import { LOCKUP_WIDTH, LOGO_SIZE } from '@/lib/logo';
import ProfileButton from '@/components/ProfileButton';

/** The logo's height in the nav, in px. */
const LOGO = 22;

const links = [
  { href: '/work', label: 'Work' },
  { href: '/#studio', label: 'Studio' },
  { href: '/starter', label: 'Starter' },
];

/**
 * At the top of a page it sits bare over the heading's clear space. Past
 * that it gets out of the way: gone while reading down, back on its own
 * solid bar when the visitor scrolls up, so it never lies across content.
 * The bar takes the footer's colours once the footer is under it.
 *
 * The name shows in full at the top of every page, where everyone sees it.
 * When the bar comes back further down, the visitor has already read it, so
 * the bar carries the mark alone: tidier, and the mark comes to stand for
 * the name.
 *
 * State goes straight onto the element: a scroll handler that set React
 * state would re-render the nav on every frame of a scroll.
 */
export default function SiteNav() {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    let last = window.scrollY;
    let queued = false;

    const update = () => {
      queued = false;
      const y = window.scrollY;
      const top = y < 12;
      // A few pixels of slack, so a trackpad's jitter doesn't flip it.
      if (top || y < last - 4) nav.dataset.hidden = 'false';
      else if (y > last + 4) nav.dataset.hidden = 'true';
      nav.dataset.top = String(top);
      const footer = document.querySelector('.s-footer');
      nav.dataset.dark = String(Boolean(footer && footer.getBoundingClientRect().top <= nav.offsetHeight / 2));
      last = y;
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    // Keyboard users get it back the moment focus lands in it.
    const onFocus = () => {
      nav.dataset.hidden = 'false';
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    nav.addEventListener('focusin', onFocus);
    return () => {
      window.removeEventListener('scroll', onScroll);
      nav.removeEventListener('focusin', onFocus);
    };
  }, [pathname]);

  return (
    <nav ref={ref} className="s-nav" aria-label="Main" data-top="true" data-hidden="false" data-dark="false">
      <Link
        href="/"
        className="s-nav-brand"
        aria-label="OCE Labs, home"
        style={
          { '--lockup': `${(LOGO * LOCKUP_WIDTH) / LOGO_SIZE}px`, '--mark': `${LOGO}px` } as React.CSSProperties
        }
      >
        <Logo size={LOGO} />
      </Link>

      <div className="s-nav-links">
        {links.map(({ href, label }) => (
          <Link key={href} href={href} className="s-link" aria-current={pathname === href ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </div>

      <div className="s-nav-end">
        <Link href="/contact" className="s-link" aria-current={pathname === '/contact' ? 'page' : undefined}>
          Start a project
        </Link>
        <ProfileButton />
      </div>
    </nav>
  );
}
