import type { Metadata } from 'next';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import Ask from '@/components/site/Ask';
import { PACKAGES, STARTER_WARRANTY_DAYS, WARRANTY_DAYS, usd, weeksLabel } from '@/lib/pricing';
import { share } from '@/lib/share';

/*
 * The small business tier, under the studio's name so it shares the
 * portfolio. The price is stated once, in the section that explains what it
 * covers, and comes from the price book so this page and a Starter quote
 * can't disagree. The low price is the smaller scope, not a discount.
 */
const pkg = PACKAGES.starter;

const title = 'Starter — OCE Labs';
const description = `A proper website for a small local business, built on a layout we've already tested and published in ${weeksLabel(pkg.weeks)}.`;

export const metadata: Metadata = {
  title,
  description,
  ...share(title, description, 'starter', 'Starter, by OCE Labs'),
};

const included = [
  {
    num: '01',
    name: `Up to ${pkg.pages} pages`,
    desc: 'Most businesses need a home page, a page for what they offer, and a way to get in touch. If you need another, we can add it.',
  },
  {
    num: '02',
    name: 'One of our layouts, in your colours',
    desc: 'Pick the one closest to your business. You send us the words and photos, and we set them in so it looks right.',
  },
  {
    num: '03',
    name: 'Your own domain and a contact form',
    desc: 'Messages land in your inbox, not in some dashboard you have to remember to check.',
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
            <span>A proper website</span>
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
            We start from a layout we&apos;ve already built and tested, fill it with your words and photos, and have
            it live in {weeksLabel(pkg.weeks)}. It&apos;s the same two people who do our bigger projects.
          </p>
          <a href="#start" className="s-link">
            Get started <span aria-hidden="true">&darr;</span>
          </a>
        </div>
      </header>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(What you get)</p>
        <Reveal className="s-say-big">
          <h2 className="s-price">{usd.format(pkg.base)}</h2>
          <p>
            Here&apos;s what that covers.{' '}
            <span>
              Half when you sign, half when it&apos;s ready to go live. You get one round of changes before launch,
              and if anything breaks in the first {STARTER_WARRANTY_DAYS} days, we fix it.
            </span>
          </p>
        </Reveal>
        <Reveal as="ul" stagger className="s-rows">
          {included.map(({ num, name, desc }) => (
            <li key={num}>
              <span className="s-mono s-mute">{num}</span>
              <h3>{name}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </Reveal>
        <p className="s-wide s-note">
          Once it&apos;s live, we can set you up to change your own hours, prices and photos, or you can send changes
          to us and we&apos;ll make them. We&apos;ll talk through both.
        </p>
      </section>

      <section className="s-grid s-say s-say--next">
        <p className="s-mono s-mute">(If a layout isn&apos;t enough)</p>
        <Reveal className="s-say-big">
          <h2>The Website Package adds</h2>
        </Reveal>
        <Reveal as="ul" stagger className="s-rows s-rows--names">
          {adds.map((c, i) => (
            <li key={c}>
              <span className="s-mono s-mute">{String(i + 1).padStart(2, '0')}</span>
              <h3>{c}</h3>
            </li>
          ))}
        </Reveal>
        <p className="s-wide s-note">
          Need more than that, like animation, an online store or customer logins?{' '}
          <Link href="/contact" className="s-link">
            Tell us what you have in mind
          </Link>
        </p>
      </section>

      <Ask id="start" label="Start" budgets={BUDGETS}>
        <h2 className="s-ask-title">Tell us about your business.</h2>
        <p>What you do, where you are, and whether you already have a site. One of us will write back within a day.</p>
      </Ask>
    </>
  );
}
