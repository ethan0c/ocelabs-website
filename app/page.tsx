import Link from 'next/link';
import Reveal from '@/components/Reveal';
import ShapePicker from '@/components/site/ShapePicker';
import WorkGrid from '@/components/site/WorkGrid';
import { featured } from '@/lib/projects';

/*
 * The offer, in order: one studio does the whole chain and keeps it running.
 * Each step is a real deliverable, not a value. One line each.
 */
const steps = [
  { name: 'Domain and hosting', desc: 'Registered in your name, so you own it outright.' },
  { name: 'Design', desc: 'How it looks and feels. Two rounds of feedback.' },
  { name: 'Build', desc: 'Websites, web apps, and apps for iPhone and Android.' },
  { name: 'Setup', desc: 'Forms, booking, business email and visitor stats, working on day one.' },
  { name: 'Search', desc: 'Built for Google and submitted the day it launches.' },
  { name: 'Launch', desc: 'A date in writing at the start. Live, usually the same day you approve it.' },
  { name: 'Upkeep', desc: 'Thirty days of fixes, then a monthly plan if you want one.' },
];

const count = String(featured.length).padStart(2, '0');

export default function HomePage() {
  return (
    <>
      <section className="s-hero">
        <div className="s-hero-slot" data-shape-slot="hero" />
        <h1 className="s-display">
          <span className="l">
            <span>The whole thing,</span>
          </span>{' '}
          <span className="l">
            <span>not just</span>
          </span>{' '}
          <span className="l">
            <span>the website.</span>
          </span>
        </h1>
        <div className="s-grid s-hero-foot">
          <p>A studio for brands, websites and apps. Designed and built by the same two people.</p>
          <ShapePicker />
        </div>
      </section>

      <section className="s-work" id="work">
        <div className="s-grid s-work-top">
          <Reveal>
            <h2 className="s-h2">
              Selected work<sup>({count})</sup>
            </h2>
          </Reveal>
          <p className="s-mute">
            A photo studio, a consultancy, two apps and an engineering firm. No two look alike, on purpose.
          </p>
        </div>
        <WorkGrid projects={featured}>
          <Link href="/work" className="s-more">
            All the work <em aria-hidden="true">&#8599;</em>
          </Link>
        </WorkGrid>
      </section>

      <section className="s-grid s-say" id="studio">
        <p className="s-mono s-mute">(Studio)</p>
        <Reveal className="s-say-big">
          <p>
            We register the domain, design and build the site, set up the forms and email, get it on Google, and look
            after it once it&apos;s live. <span>You deal with the same two people the whole way through.</span>
          </p>
        </Reveal>
        <Reveal as="ul" stagger className="s-rows">
          {steps.map(({ name, desc }, i) => (
            <li key={name}>
              <span className="s-mono s-mute">{String(i + 1).padStart(2, '0')}</span>
              <h3>{name}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </Reveal>
      </section>
    </>
  );
}
