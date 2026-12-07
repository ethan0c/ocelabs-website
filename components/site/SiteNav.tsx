'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Logo from '@/components/Logo';
import { LOCKUP_WIDTH, LOGO_SIZE } from '@/lib/logo';
import ProfileButton from '@/components/ProfileButton';

/** The logo's height in the nav, in px. */
const LOGO = 22;
/** How long after a click on the logo a second one counts as a double tap, in ms. */
const DOUBLE = 280;

// three.js and the mark's 3D view load only when someone asks for them.
const load3D = () => import('./Logo3D');
const Logo3D = dynamic(load3D, { ssr: false });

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
 * A click on the logo goes home, as everywhere. A double tap (or double
 * click) opens the icon in 3D (Logo3D) instead, so a single click waits a
 * moment to see whether a second is coming before it goes. Keyboard and
 * new-tab clicks go straight through as an ordinary link.
 *
 * State goes straight onto the element: a scroll handler that set React
 * state would re-render the nav on every frame of a scroll.
 */
export default function SiteNav() {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  const router = useRouter();
  const [mark3D, setMark3D] = useState(false);
  const first = useRef(0);

  const onBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.detail === 0 || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    void load3D();
    if (first.current) {
      window.clearTimeout(first.current);
      first.current = 0;
      setMark3D(true);
      return;
    }
    first.current = window.setTimeout(() => {
      first.current = 0;
      router.push('/');
    }, DOUBLE);
  };

  useEffect(() => () => window.clearTimeout(first.current), []);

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
        onClick={onBrandClick}
        style={
          { '--lockup': `${(LOGO * LOCKUP_WIDTH) / LOGO_SIZE}px`, '--mark': `${LOGO}px` } as React.CSSProperties
        }
      >
        <Logo size={LOGO} />
      </Link>
      {mark3D && <Logo3D onClose={() => setMark3D(false)} />}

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
