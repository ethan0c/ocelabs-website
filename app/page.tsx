import type { Metadata } from 'next';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import ShapePicker from '@/components/site/ShapePicker';
import WorkTray from '@/components/site/WorkTray';
import { featured } from '@/lib/projects';
import { share } from '@/lib/share';
import Arrow from '@/components/site/Arrow';
import { FIRST_LOOK_DAYS } from '@/lib/pricing';

const title = 'OCE Labs — Websites and apps with a look of their own';
const description =
  'A small studio for founders and small businesses. We give websites a look and feel of their own, and design brands and build websites and apps, from first idea to launch.';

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
  { name: 'Design', desc: `You see the first design within ${FIRST_LOOK_DAYS} working days of starting. There are two rounds of feedback.` },
  { name: 'Build', desc: 'We build websites, web apps, and iPhone and Android apps.' },
  { name: 'Setup', desc: 'Forms, booking, business email and visitor stats are ready at launch.' },
  { name: 'Search', desc: 'We make the site easy for Google to find and submit it when it goes live.' },
  { name: 'Launch', desc: 'We agree on a date up front and usually go live the day you approve the work.' },
  { name: 'Upkeep', desc: 'We fix issues for 30 days after launch. Monthly support is optional after that.' },
];

/* What clients said, in their own words (spelling fixed, one word starred out, nothing reworded). */
const words = [
  { quote: 'Had a peek at the website, u cooked 🔥', who: 'AxDflicks', what: 'Photo studio' },
  {
    quote: 'Super fast, and brought my vision to life. I love my website and talk about it everywhere.',
    who: 'Ada Palm',
    what: 'Marketing consultancy',
  },
  {
    quote: 'I love how professional and clean it looks. You did an amazing job.',
    who: 'Concepta',
    what: 'IT and cybersecurity',
  },
  {
    quote: "Bro, I've been seeing the little changes you've been pushing. The site looks so s*xy.",
    who: 'AxDflicks',
    what: 'Photo studio',
  },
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
          <div className="s-hero-say">
            <p>
              For founders and small businesses, we give each project a look of its own, build the site or app, and
              get it live.
            </p>
            <Link href="/contact" className="s-hero-cta">
              Start a project <Arrow />
            </Link>
          </div>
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
            A photo studio, a consultancy, two apps and an engineering firm. Five projects, five different looks.
          </p>
        </div>
        <WorkTray projects={featured} />
        <Link href="/work" className="s-more" data-in="lines" data-lean="">
          All the work <Arrow />
        </Link>
      </section>

      <section className="s-grid s-say s-words" aria-labelledby="clients-k">
        <h2 className="s-mono s-mute" id="clients-k">
          (Clients)
        </h2>
        <Reveal as="ul" kind="rows" className="s-rows s-rows--quotes">
          {words.map(({ quote, who, what }) => (
            <li key={quote}>
              <blockquote>
                <p>&ldquo;{quote}&rdquo;</p>
              </blockquote>
              <p className="s-mono">
                {who}
                <br />
                <span className="s-mute">{what}</span>
              </p>
            </li>
          ))}
        </Reveal>
      </section>

      <section className="s-grid s-say" id="studio">
        <p className="s-mono s-mute">(Studio)</p>
        <Reveal className="s-say-big">
          <p>
            Tell us what you&apos;re trying to make. We&apos;ll design it, build it, get it live and help look after it.{' '}
            <span>You&apos;ll speak directly with the people doing the work.</span>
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
