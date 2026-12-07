'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Logo from '@/components/Logo';
import { LOCKUP_WIDTH, LOGO_SIZE } from '@/lib/logo';
import { isTool } from '@/lib/surface';
import ProfileButton from '@/components/ProfileButton';

/** The logo's height, in px. */
const LOGO = 22;
/** How long after a click on the logo a second one counts as a double tap, in ms. */
const DOUBLE = 280;
/** Wide enough for the full rail of spines, and a phone: the same widths as in site.css. */
const WIDE = '(min-width: 1100px)';
const PHONE = '(max-width: 800px)';

// three.js and the icon's 3D view load only when someone asks for them.
const load3D = () => import('./Logo3D');
const Logo3D = dynamic(load3D, { ssr: false });

/** The pages, as spines: each its own colour, like the work tray's folders. */
const spines = [
  { href: '/work', label: 'Work', no: '01', c: '#161514', t: '#efede8' },
  { href: '/#studio', label: 'Studio', no: '02', c: '#2a2826', t: '#efede8' },
  { href: '/starter', label: 'Starter', no: '03', c: '#d9d5cc', t: '#161514' },
  { href: '/contact', label: 'Start a project', no: '↗', c: '#ff4a1c', t: '#161514' },
];

/**
 * The nav is two things: the name, top left, and the pages as a rail of
 * spines standing down the right edge of the screen. The rail is the same
 * object as the work tray, so the site's navigation and its portfolio read
 * as one system.
 *
 * The rail never stands beside the tray. Whenever the work tray (or the
 * footer, which is its own call to start a project) is on screen, the rail
 * folds away to a single Menu spine and the tray runs on into the space it
 * gave up. On narrower laptops, and on the studio's tools and the documents
 * clients open, it is that Menu spine all the time. On a phone the spines
 * lie down along the bottom as a strip, out of the way while scrolling down
 * and back on the way up.
 *
 * The name shows in full at the top of every page. Further down it goes
 * while reading and comes back on scrolling up, as the mark alone on a
 * small plate of paper. A click on it goes home; a double tap (or double
 * click) opens the icon in 3D (Logo3D) instead, so a single click waits a
 * moment to see whether a second is coming. Keyboard and new-tab clicks go
 * straight through as an ordinary link.
 *
 * Scroll state goes straight onto the element: a scroll handler that set
 * React state would re-render the nav on every frame of a scroll.
 */
export default function SiteNav() {
  const pathname = usePathname();
  const router = useRouter();
  const tool = isTool(pathname);
  const ref = useRef<HTMLElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const [mark3D, setMark3D] = useState(false);
  const first = useRef(0);
  // Wide: room for the full rail. Phone: the strip. Fold: the tray or footer is on screen.
  // It starts as the Menu spine, so on a wide screen the rail slides out once the page is up.
  const [wide, setWide] = useState(false);
  const [phone, setPhone] = useState(false);
  const [fold, setFold] = useState(false);

  // Down to the Menu spine; the spines then come out only when it is opened.
  const collapsed = !phone && (!wide || tool || fold);

  // Open for the page and the fold it was opened on: a new page, or the
  // rail folding back out, closes it.
  const here = `${pathname} ${collapsed}`;
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === here;
  const setOpen = (on: boolean) => setOpenOn(on ? here : null);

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
    const w = window.matchMedia(WIDE);
    const p = window.matchMedia(PHONE);
    const sync = () => {
      setWide(w.matches);
      setPhone(p.matches);
    };
    sync();
    w.addEventListener('change', sync);
    p.addEventListener('change', sync);
    return () => {
      w.removeEventListener('change', sync);
      p.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // The rail folds while the tray or the footer is on screen, starting a
  // little before either arrives so the rail is out of the way when it does.
  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target);
          else seen.delete(e.target);
        }
        setFold(seen.size > 0);
      },
      { rootMargin: '0px 0px 30% 0px' },
    );
    // Once the new page is in the document.
    const id = window.setTimeout(() => {
      document.querySelectorAll('.s-shelf, .s-footer').forEach((el) => io.observe(el));
    }, 0);
    return () => {
      window.clearTimeout(id);
      io.disconnect();
    };
  }, [pathname]);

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
      const h = plate.current ? plate.current.offsetTop + plate.current.offsetHeight / 2 : 40;
      nav.dataset.dark = String(Boolean(footer && footer.getBoundingClientRect().top <= h));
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
    <nav
      ref={ref}
      className="s-nav"
      aria-label="Main"
      data-top="true"
      data-hidden="false"
      data-dark="false"
      data-collapsed={collapsed}
      data-open={open}
    >
      <div className="s-nav-plate" ref={plate}>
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
        <ProfileButton />
      </div>
      {mark3D && <Logo3D onClose={() => setMark3D(false)} />}

      <div className="s-rail-scrim" aria-hidden="true" onClick={() => setOpen(false)} />
      <div className="s-rail">
        <div className="s-rail-spines" id="s-rail-spines" inert={collapsed && !open}>
          {spines.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="s-rail-spine"
              aria-current={s.href === pathname ? 'page' : undefined}
              onClick={() => setOpen(false)}
              style={{ '--c': s.c, '--t': s.t } as React.CSSProperties}
            >
              <span className="n s-mono" aria-hidden="true">
                {s.no}
              </span>
              <span className="t">{s.label}</span>
            </Link>
          ))}
        </div>
        <button
          type="button"
          className="s-rail-menu"
          aria-expanded={open}
          aria-controls="s-rail-spines"
          inert={!collapsed}
          onClick={() => setOpen(!open)}
        >
          <span className="n s-mono" aria-hidden="true">
            {open ? '×' : '≡'}
          </span>
          <span className="t">{open ? 'Close' : 'Menu'}</span>
        </button>
      </div>
    </nav>
  );
}
