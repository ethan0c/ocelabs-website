'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isTool } from '@/lib/surface';
import Arrow from './Arrow';

/**
 * Every page of the site ends on the same ask, with the shape beside it.
 * The contact page is already the answer to that ask, and nobody working in
 * the studio or reading a proposal needs it, so there it is only the closing
 * line.
 */
export default function SiteFooter() {
  const pathname = usePathname();
  const asking = pathname !== '/contact' && !isTool(pathname);

  return (
    <footer className="s-footer" data-asking={asking}>
      {asking && (
        <>
          {/* A new project hasn't been painted yet: the shape here is always the blank one. */}
          <div className="s-footer-slot" data-shape-slot="over" data-shape-blank="" />
          <p className="s-mono s-footer-k">(Next)</p>
          <h2 className="s-footer-ask">
            <Link href="/contact" data-in="lines" data-lean="14">
              Start a
              <br />
              project <Arrow />
            </Link>
          </h2>
        </>
      )}

      <div className="s-footer-bar">
        <span>&copy; {new Date().getFullYear()} OCE Labs</span>
        <span className="s-footer-links">
          <Link href="/starter" className="s-link">Starter</Link>
          <Link href="/local" className="s-link">Local Growth</Link>
          <Link href="/privacy" className="s-link">Privacy</Link>
          <Link href="/terms" className="s-link">Terms</Link>
          <a href="mailto:hello@ocelabs.xyz" className="s-link">hello@ocelabs.xyz</a>
          {/* Internal estimator. Icon only, PIN-gated; rel=nofollow keeps it
              out of search alongside the page's own noindex. */}
          <Link href="/pricing" className="s-footer-internal" rel="nofollow" aria-label="Internal: pricing estimator" title="Estimator">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="5" y="10.5" width="14" height="10" />
              <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
            </svg>
          </Link>
          {/* Studio sign-in, for the two of us. The only way into the studio from the site; signed in, it goes straight there. */}
          <Link href="/studio/sign-in" className="s-footer-internal" rel="nofollow" aria-label="Internal: studio sign-in" title="Studio">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="12" cy="8.5" r="4" />
              <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
            </svg>
          </Link>
        </span>
      </div>
    </footer>
  );
}
