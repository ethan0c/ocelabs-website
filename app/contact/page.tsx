import type { Metadata } from 'next';
import Link from 'next/link';
import Ask from '@/components/site/Ask';
import Arrow from '@/components/site/Arrow';
import { share } from '@/lib/share';

const title = 'Start a project — OCE Labs';
const description =
  "Have a website, app, or brand in mind? Tell OCE Labs a little about it, or email hello@ocelabs.xyz.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/contact' },
  ...share(title, description, 'home', 'OCE Labs: the work tray, open on AxDflicks'),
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
        <p>A few sentences is plenty to start. Tell us what you&apos;re working on and one of us will reply within a day.</p>
        <p className="s-mute">Projects usually start from $5,000.</p>
        <p className="s-mute">
          Need a site for your local business?{' '}
          <Link href="/starter" className="s-link">
            Take a look at Starter <Arrow to="e" />
          </Link>
        </p>
      </Ask>
    </>
  );
}
