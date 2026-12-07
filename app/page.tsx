import type { Metadata } from 'next';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import ShapePicker from '@/components/site/ShapePicker';
import WorkTray from '@/components/site/WorkTray';
import { featured } from '@/lib/projects';
import { share } from '@/lib/share';
import Arrow from '@/components/site/Arrow';

const title = 'OCE Labs — Brand, website and app design studio';
const description =
  'A two-person studio that gives websites a look and feel of their own. We design brands and build websites and apps, from first idea to launch.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  ...share(title, description, 'home', 'Websites with a look and feel of their own: the OCE Labs work tray, open on AxDflicks'),
};

/*
 * The offer, in order: one studio does the whole chain and keeps it running.
 * Each step is a real deliverable, not a value. One line each.
 */
const steps = [
  { name: 'Domain and hosting', desc: 'We register the domain in your name and set up the hosting.' },
  { name: 'Design', desc: 'We work through the look and feel with you, with two rounds of feedback.' },
  { name: 'Build', desc: 'We build websites, web apps, and iPhone and Android apps.' },
  { name: 'Setup', desc: 'Forms, booking, business email and visitor stats are ready at launch.' },
  { name: 'Search', desc: 'We make the site easy for Google to find and submit it when it goes live.' },
  { name: 'Launch', desc: 'We agree on a date up front and usually go live the day you approve the work.' },
  { name: 'Upkeep', desc: 'We fix issues for 30 days after launch. Monthly support is optional after that.' },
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
          <p>We&apos;re a two-person studio. We design brands, build websites and apps, and help get them out into the world.</p>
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
            A photo studio, a student planner, a fitness app and more. Each one called for something different.
          </p>
        </div>
        <WorkTray projects={featured} />
        <Link href="/work" className="s-more" data-in="lines" data-lean="">
          All the work <Arrow />
        </Link>
      </section>

      <section className="s-grid s-say" id="studio">
        <p className="s-mono s-mute">(Studio)</p>
        <Reveal className="s-say-big">
          <p>
            We handle the domain, design, build, forms, email and launch. We&apos;re still here after it goes live.{' '}
            <span>You work with the same two people from start to finish.</span>
          </p>
        </Reveal>
        <Reveal as="ul" kind="rows" className="s-rows">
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
