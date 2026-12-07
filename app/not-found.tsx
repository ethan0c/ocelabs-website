import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Not found — OCE Labs',
};

export default function NotFound() {
  return (
    <section className="s-hero">
      <div className="s-hero-slot" data-shape-slot="hero" />
      <h1 className="s-display">
        <span className="l">
          <span>Nothing</span>
        </span>{' '}
        <span className="l">
          <span>at this</span>
        </span>{' '}
        <span className="l">
          <span>address.</span>
        </span>
      </h1>
      <div className="s-grid s-hero-foot">
        <p>This page may have moved. Try the home page or take a look at our work.</p>
        <div className="s-pick">
          <Link href="/" className="s-link">
            Home
          </Link>
          {' / '}
          <Link href="/work" className="s-link">
            Work
          </Link>
        </div>
      </div>
    </section>
  );
}
