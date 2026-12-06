import type { Metadata } from 'next';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import WorkGrid from '@/components/site/WorkGrid';
import { domainOf, featured, listed } from '@/lib/projects';
import { share } from '@/lib/share';

const title = 'Work — OCE Labs';
const description = 'Websites and apps we have designed and built for clients.';

export const metadata: Metadata = {
  title,
  description,
  ...share(title, description, 'work', 'Two projects from the OCE Labs work page'),
};

export default function WorkPage() {
  return (
    <>
      <header className="s-grid s-head">
        <h1 className="s-display">
          <span className="l">
            <span>Work we&apos;ve done</span>
          </span>{' '}
          <span className="l">
            <span>for clients.</span>
          </span>
        </h1>
        <p>Websites, apps and the brands around them. Each one opens the live site, or a page about how it was made.</p>
      </header>

      <section className="s-work s-work--page">
        <WorkGrid projects={featured} detail>
          <Link href="/contact" className="s-more">
            Have something in mind? <em aria-hidden="true">&#8599;</em>
          </Link>
        </WorkGrid>
      </section>

      {/* The rest of the client list, by name. */}
      {listed.length > 0 && (
        <section className="s-grid s-say">
          <p className="s-mono s-mute">(Also)</p>
          <Reveal as="ul" stagger className="s-rows">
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
