import type { Metadata } from 'next';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import Ask from '@/components/site/Ask';
import { FIRST_LOOK_DAYS, PACKAGES, STARTER_WARRANTY_DAYS, WARRANTY_DAYS, usd, weeksLabel } from '@/lib/pricing';
import { share } from '@/lib/share';
import Arrow from '@/components/site/Arrow';

/*
 * The small business tier, under the studio's name so it shares the
 * portfolio. The price is stated once, in the section that explains what it
 * covers, and comes from the price book so this page and a Starter quote
 * can't disagree. The low price is the smaller scope, not a discount.
 */
const pkg = PACKAGES.starter;

const title = `A website for your local business in ${weeksLabel(pkg.weeks)} — OCE Labs`;
const description = `A website for your local business, built from a tested layout and ready in ${weeksLabel(pkg.weeks)}.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/starter' },
  ...share(title, description, 'starter', 'Starter, by OCE Labs'),
};

const included = [
  {
    num: '01',
    name: `Up to ${pkg.pages} pages`,
    desc: 'Start with a home page, a page for what you offer and a way for customers to reach you. We can add another page if you need it.',
  },
  {
    num: '02',
    name: 'A layout that fits your business',
    desc: 'Choose a layout you like. We will set it up with your colours, words and photos.',
  },
  {
    num: '03',
    name: 'Your own domain and a contact form',
    desc: 'Messages go straight to your inbox.',
  },
];

/* What the next package up adds, so the step to it reads as more work, not a markup. */
const adds = [
  'A design made from scratch',
  'We write the words',
  `Up to ${PACKAGES.website.pages} pages`,
  'Two rounds of changes',
  'Google setup and visitor stats',
  `${WARRANTY_DAYS} days of fixes`,
];

const BUDGETS = [
  `Starter, ${usd.format(pkg.base)}`,
  'Starter plus a few extras',
  'Not sure yet',
];

export default function StarterPage() {
  return (
    <>
      <header className="s-grid s-head">
        <p className="s-mono s-mute s-head-k">Starter, by OCE Labs</p>
        <h1 className="s-display">
          <span className="l">
            <span>A website made</span>
          </span>{' '}
          <span className="l">
            <span>for your restaurant,</span>
          </span>{' '}
          <span className="l">
            <span>shop or salon.</span>
          </span>
        </h1>
        <div className="s-head-note">
          <p>
            We take a layout we&apos;ve already built and tested, add your words, photos and colours, and launch in{' '}
             {weeksLabel(pkg.weeks)}. You see a first version within {FIRST_LOOK_DAYS} working days of starting.
          </p>
          <a href="#start" className="s-link">
            Get started <Arrow to="s" />
          </a>
        </div>
      </header>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(What you get)</p>
        <Reveal className="s-say-big">
          <h2 className="s-price">{usd.format(pkg.base)}</h2>
          <p>
            That covers your site, one round of changes, and fixes for the first {STARTER_WARRANTY_DAYS} days after launch.{' '}
            <span>You pay half when you sign and half when the site is ready to go live.</span>
          </p>
        </Reveal>
        <Reveal as="ul" kind="rows" className="s-rows">
          {included.map(({ num, name, desc }) => (
            <li key={num}>
              <span className="s-mono s-mute">{num}</span>
              <h3>{name}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </Reveal>
        <p className="s-wide s-note">
          After launch, you can update your own hours, prices and photos, or send changes to us. We&apos;ll help you choose
          what works best.
        </p>
      </section>

      <section className="s-grid s-say s-say--next">
        <p className="s-mono s-mute">(If a layout isn&apos;t enough)</p>
        <Reveal className="s-say-big">
          <h2>The Website Package adds</h2>
        </Reveal>
        <Reveal as="ul" kind="rows" className="s-rows s-rows--names">
          {adds.map((c, i) => (
            <li key={c}>
              <span className="s-mono s-mute">{String(i + 1).padStart(2, '0')}</span>
              <h3>{c}</h3>
            </li>
          ))}
        </Reveal>
        <p className="s-wide s-note">
          Need animation, an online store or customer logins?{' '}
          <Link href="/contact" className="s-link">
            Tell us what you have in mind
          </Link>
        </p>
      </section>

      <Ask id="start" label="Start" budgets={BUDGETS}>
        <h2 className="s-ask-title" data-in="lines">Tell us about your business.</h2>
        <p>Tell us what your business does, where you are and whether you have a site already. One of us will reply within a day.</p>
      </Ask>
    </>
  );
}
