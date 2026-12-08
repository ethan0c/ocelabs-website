import type { Metadata } from 'next';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import ShapePicker from '@/components/site/ShapePicker';
import WorkTray from '@/components/site/WorkTray';
import { featured } from '@/lib/projects';
import { share } from '@/lib/share';
import Arrow from '@/components/site/Arrow';
import { FIRST_LOOK_DAYS, STARTER_WARRANTY_DAYS, WARRANTY_DAYS } from '@/lib/pricing';

const title = 'OCE Labs — Brands, websites, and apps from idea to launch';
const description = 'We design brands and build websites and apps for founders and small businesses.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  ...share(title, description, 'home', 'The OCE Labs work tray, open on AxDflicks'),
};

/*
 * The offer, in order: one studio does the whole chain and keeps it running.
 * Each step is a real deliverable, not a value. One line each.
 */
const steps = [
  { name: 'Domain and hosting', desc: 'Your domain goes in your name. We take care of the hosting setup.' },
  { name: 'Design', desc: `We show you a first design within ${FIRST_LOOK_DAYS} working days, then make room for two rounds of feedback.` },
  { name: 'Build', desc: 'We turn the design into a website, web app, or iPhone and Android app.' },
  { name: 'Setup', desc: 'We set up the forms, booking, business email, and visitor stats your project needs.' },
  { name: 'Search', desc: 'We help Google find your site and submit it when it goes live.' },
  { name: 'Launch', desc: 'We agree on a launch date together. Most projects go live the day you approve them.' },
  { name: 'After launch', desc: `We fix anything we missed for ${WARRANTY_DAYS} days on custom projects and ${STARTER_WARRANTY_DAYS} days on Starter. Monthly support is optional.` },
];

/* What clients said, in their own words (spelling fixed, one word starred out, "Google Console" completed as Google Search Console, nothing else reworded).
   Helthy leads because it names a result; one quote per client, each from the founder. */
const words = [
  {
    quote:
      "Our old website wasn’t great, but the new one looks so much cleaner and more professional. The SEO and blog system you built have made a real difference too. AI search referrals are now one of our biggest sources of new users, which is something we weren’t even tapping into before.",
    who: 'Founder, Helthy',
    what: 'Fitness app',
  },
  {
    quote: 'Super fast, and brought my vision to life. I love my website and talk about it everywhere.',
    who: 'Founder, Ada Palm',
    what: 'Marketing consultancy',
  },
  {
    quote:
      "I’m really happy with how my app and website turned out. You took the idea I had in mind and brought it to life. I had no clue how to set up Google Search Console or handle the technical side of things, but you made the whole process really easy for me.",
    who: 'Founder, Semli',
    what: 'Student planner app',
  },
  {
    quote: 'I love how professional and clean it looks. You did an amazing job.',
    who: 'Founder, Concepta',
    what: 'IT and cybersecurity',
  },
  { quote: 'Had a peek at the website, u cooked 🔥', who: 'Founder, AxDflicks', what: 'Photo studio' },
];

const count = String(featured.length).padStart(2, '0');

export default function HomePage() {
  return (
    <>
      <section className="s-hero">
        {/* The shape is sized to the space above the hero's foot, so it never sits on the project list. */}
        <div className="s-hero-stage">
        <div className="s-hero-slot" data-shape-slot="hero" />
        <h1 className="s-display">
          <span className="l">
            <span>From idea</span>
          </span>{' '}
          <span className="l">
            <span>to launch,</span>
          </span>{' '}
          <span className="l">
            <span>together.</span>
          </span>
        </h1>
        </div>
        <div className="s-grid s-hero-foot">
          <div className="s-hero-say">
            <p>
              We design brands and build websites and apps for founders and small businesses.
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
            A photo studio, a consultancy, two apps, and an engineering firm. Each called for something different.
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
              <p className="s-by">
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
            Tell us what you have in mind. We&apos;ll work out what it needs, make it, and help you launch it.{' '}
            <span>Here&apos;s what working with us looks like.</span>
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
