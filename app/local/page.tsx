import type { Metadata } from 'next';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import Ask from '@/components/site/Ask';
import { GROWTH, usd } from '@/lib/pricing';
import { share } from '@/lib/share';
import Arrow from '@/components/site/Arrow';

/*
 * Local Growth, the monthly plan for businesses that live on calls and
 * bookings. Written for an owner, not a designer: what it gets them, what it
 * costs, and that they own everything. Prices come from the price book
 * (GROWTH) so this page and a quote in the studio can't disagree. Sent to
 * directly from outreach; it is in the footer and sitemap but not the nav.
 */

const title = 'More calls, bookings and reviews from Google — OCE Labs';
const description =
  'We look after your website, Google profile and reviews every month, so more local customers find you and book. With a monthly report on what came in.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/local' },
  ...share(title, description, 'starter', 'Local Growth, by OCE Labs'),
};

const setup = [
  {
    num: '01',
    name: 'A website that gets people to call or book',
    desc: 'We fix the site you have or build a new one: fast, easy to use on a phone, with a clear way to book or call on every page.',
  },
  {
    num: '02',
    name: 'Your Google Business Profile, filled in',
    desc: 'Hours, services, photos and a booking link, so you show up properly when people nearby search for what you do.',
  },
  {
    num: '03',
    name: 'Review requests that send themselves',
    desc: 'After a visit, customers get a short text or email asking for a Google review.',
  },
  {
    num: '04',
    name: 'A text back for every missed call',
    desc: 'Miss a call during a busy hour and the caller gets a text from you right away, before they try someone else.',
  },
  {
    num: '05',
    name: 'New enquiries on your phone',
    desc: 'Website forms reach you the moment they are sent.',
  },
];

const monthly = [
  'Hosting, security and updates',
  'Monthly Google posts and local search work',
  'Every automation checked and kept running',
  'Small changes to hours, prices, photos and services',
  'A one-page report: calls, enquiries, new reviews',
];

const BUDGETS = [`Local Growth, ${usd.format(GROWTH.monthly)} a month`, 'Just the website for now', 'Not sure yet'];

export default function LocalPage() {
  return (
    <>
      <header className="s-grid s-head">
        <p className="s-mono s-mute s-head-k">Local Growth, by OCE Labs</p>
        <h1 className="s-display">
          <span className="l">
            <span>More calls,</span>
          </span>{' '}
          <span className="l">
            <span>bookings and</span>
          </span>{' '}
          <span className="l">
            <span>reviews.</span>
          </span>
        </h1>
        <div className="s-head-note">
          <p>
            For clinics, salons, gyms and home services. We look after how customers find and book you online, every
            month, and show you what came in. You run the business.
          </p>
          <a href="#start" className="s-link">
            Get a free audit <Arrow to="s" />
          </a>
        </div>
      </header>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(Set up first)</p>
        <Reveal className="s-say-big">
          <h2>Most local businesses lose customers before they ever speak to them.</h2>
          <p>
            A slow site, an empty Google profile, no reviews, a missed call.{' '}
            <span>None of it is hard to fix. It just never gets done when you are busy. So we do it.</span>
          </p>
        </Reveal>
        <Reveal as="ul" kind="rows" className="s-rows">
          {setup.map(({ num, name, desc }) => (
            <li key={num}>
              <span className="s-mono s-mute">{num}</span>
              <h3>{name}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </Reveal>
      </section>

      <section className="s-grid s-say s-say--next">
        <p className="s-mono s-mute">(Then every month)</p>
        <Reveal className="s-say-big">
          <h2 className="s-price">
            {usd.format(GROWTH.monthly)}
            <sup className="fig-note">(USD a month)</sup>
          </h2>
          <p>
            Plus {usd.format(GROWTH.setup)} to set up.{' '}
            <span>
              The first {GROWTH.minMonths} months are fixed, then you can cancel any time with a month&apos;s notice.
            </span>
          </p>
        </Reveal>
        <Reveal as="ul" kind="rows" className="s-rows s-rows--names">
          {monthly.map((c, i) => (
            <li key={c}>
              <span className="s-mono s-mute">{String(i + 1).padStart(2, '0')}</span>
              <h3>{c}</h3>
            </li>
          ))}
        </Reveal>
        <p className="s-wide s-note">
          Your web address, website and Google profile are in your name. If you leave, you take all of it with you. Only
          need a website?{' '}
          <Link href="/starter" className="s-link">
            See Starter
          </Link>
        </p>
      </section>

      <Ask id="start" label="Free audit" budgets={BUDGETS}>
        <h2 className="s-ask-title" data-in="lines">See what is costing you customers.</h2>
        <p>
          Tell us your business name and where you are. We will look at your website and Google profile and send back a
          short video of what to fix, free, within two days.
        </p>
      </Ask>
    </>
  );
}
