import type { Metadata } from 'next';
import Link from 'next/link';
import Ask from '@/components/site/Ask';

export const metadata: Metadata = {
  title: 'Contact — OCE Labs',
  description: 'Start a project with OCE Labs.',
};

export default function ContactPage() {
  return (
    <>
      <header className="s-grid s-head">
        <h1 className="s-display">
          <span className="l">
            <span>Tell us what</span>
          </span>{' '}
          <span className="l">
            <span>you&apos;re building.</span>
          </span>
        </h1>
      </header>

      <Ask label="Contact">
        <p>A few lines about it is plenty to start with. We reply within a day.</p>
        <p className="s-mute">
          Running a small local business?{' '}
          <Link href="/starter" className="s-link">
            Starter might be a better fit <span aria-hidden="true">&rarr;</span>
          </Link>
        </p>
      </Ask>
    </>
  );
}
