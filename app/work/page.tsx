import type { Metadata } from 'next';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import WorkTray from '@/components/site/WorkTray';
import { domainOf, featured, listed } from '@/lib/projects';
import JsonLd from '@/components/JsonLd';
import { share } from '@/lib/share';
import { workList } from '@/lib/seo';
import Arrow from '@/components/site/Arrow';

const title = 'Work: every project gets its own look — OCE Labs';
const description =
  'Websites, apps and brands made by OCE Labs: AxDflicks, Ada Palm, Semli, Helthy, Temegs Engineering, JobScout and Concepta.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/work' },
  ...share(title, description, 'work', 'Every project gets its own look and feel: the OCE Labs work tray, open on Ada Palm'),
};

export default function WorkPage() {
  return (
    <>
      <JsonLd graph={[workList([...featured, ...listed])]} />
      <header className="s-grid s-head">
        <h1 className="s-display">
          <span className="l">
            <span>Our work</span>
          </span>{' '}
          <span className="l">
            <span>so far.</span>
          </span>
        </h1>
        <p>Websites, apps and brands for all kinds of teams. Take a closer look or visit a project live.</p>
      </header>

      <section className="s-work s-work--page">
        <WorkTray projects={featured} />
        <Link href="/contact" className="s-more" data-in="lines" data-lean="">
          Have something in mind? <Arrow />
        </Link>
      </section>

      {/* The rest of the client list, by name. */}
      {listed.length > 0 && (
        <section className="s-grid s-say">
          <p className="s-mono s-mute">(Also)</p>
          <Reveal as="ul" kind="rows" className="s-rows">
            {listed.map(({ name, kind, client, href }, i) => (
              <li key={name}>
                <span className="s-mono s-mute">{String(featured.length + i + 1).padStart(2, '0')}</span>
                <h3>{name}</h3>
                <a className="s-link" href={href} target="_blank" rel="noopener noreferrer">
                  {[client, kind].filter(Boolean).join('. ')}. {domainOf(href)}
                </a>
              </li>
            ))}
          </Reveal>
        </section>
      )}
    </>
  );
}
