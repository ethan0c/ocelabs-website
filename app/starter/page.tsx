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
const description = `A website for your local business, made with your words, photos, and colours. Ready in ${weeksLabel(pkg.weeks)}.`;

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
    desc: 'A home page, a page for what you offer, and a way for customers to reach you. There is room for one more page if you need it.',
  },
  {
    num: '02',
    name: 'A layout that fits your business',
    desc: 'Pick a layout you like. We will make it yours with your colours, words, and photos.',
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
            <span>A website for</span>
          </span>{' '}
          <span className="l">
            <span>your restaurant,</span>
          </span>{' '}
          <span className="l">
            <span>shop or salon.</span>
          </span>
        </h1>
        <div className="s-head-note">
          <p>
            We start with a layout we&apos;ve already tested, then make it fit your business. Your site can be live in{' '}
            {weeksLabel(pkg.weeks)}, and you&apos;ll see a first version within {FIRST_LOOK_DAYS} working days.
          </p>
          <a href="#start" className="s-link">
            Get started <Arrow to="s" />
          </a>
        </div>
      </header>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(What you get)</p>
        <Reveal className="s-say-big">
          <h2 className="s-price">
            {usd.format(pkg.base)}
            <sup className="fig-note">(USD)</sup>
          </h2>
          <p>
            That includes your site, one round of changes, and fixes for {STARTER_WARRANTY_DAYS} days after launch.{' '}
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
          Once it&apos;s live, you can update your hours, prices, and photos yourself, or ask us to do it. We&apos;ll show
          you how either way works.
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
        <p>What does your business do, where are you based, and do you have a site already? Tell us a little and one of us will reply within a day.</p>
      </Ask>
    </>
  );
}
