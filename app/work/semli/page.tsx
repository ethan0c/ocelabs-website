import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import Phone, { Fluid } from '@/components/site/Phone';
import JsonLd from '@/components/JsonLd';
import { projects, SEMLI_SKY } from '@/lib/projects';
import { breadcrumbs, SITE, work } from '@/lib/seo';
import { share } from '@/lib/share';
import Arrow from '@/components/site/Arrow';

/*
 * Semli's app, site, and identity use assets from the Semli project. The
 * website image reflects the public site; phone and store images come from
 * Semli's current screenshot set in /design/screenshots.
 */

const title = 'Semli, a student planner we designed and built — OCE Labs';
const description = 'Semli brings classes, shifts and deadlines into one iPhone planner. OCE Labs built the app, identity and website.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/work/semli' },
  ...share(title, description, 'semli', 'Semli on the OCE Labs work tray: two screens of the iPhone app over lavender clouds'),
};

const SITE_SEMLI = 'https://semli.app';

const facts = [
  ['Product', 'An iPhone planner that puts classes, shifts and deadlines in one place.'],
  ['What we did', 'Brand identity, iPhone app, website and App Store artwork.'],
  ['Platforms', 'iPhone app and a website with pricing and a schedule import preview.'],
  ['Where it is', 'The app is on the App Store, and the website is live.'],
];

const screens = [
  { file: 'app-today.png', name: 'Today', note: 'Classes, shifts and due dates in one list.' },
  { file: 'app-review.png', name: 'Review', note: 'Dates found in a syllabus, ready for a final check.' },
  { file: 'app-plan.png', name: 'Plan', note: 'The week by hour, with the next few days below.' },
  { file: 'app-school.png', name: 'School', note: 'Courses and due dates for the next four weeks.' },
];

const marks = [
  { file: 'wordmark.svg', w: 3620, h: 1132, name: 'Wordmark', note: 'The two dots become the dot over the i and a full stop.', wide: true },
  { file: 'mark.svg', w: 610, h: 618, name: 'Mark', note: 'A big dot for today, a small one for next.' },
  { file: 'icon.png', w: 512, h: 512, name: 'App icon', note: 'The mark in white and lavender on near black.', icon: true },
];

const store = [
  { file: 'store-today.png', name: 'Classes, shifts, and deadlines' },
  { file: 'store-review.png', name: 'Your syllabus, in your planner' },
  { file: 'store-spread.png', name: 'Plan ahead for busy weeks' },
];

const role = [
  {
    num: '01',
    name: 'Brand and logo',
    desc: 'We made the two-dot mark, wordmark and icon, then used the same colours and type across the app and website.',
  },
  {
    num: '02',
    name: 'App design',
    desc: 'Today, calendar, school and import review screens each help students see what is next.',
  },
  {
    num: '03',
    name: 'App build',
    desc: 'The app finds dates in syllabi, schedules and screenshots. Students can check them before adding them, and signed-in plans are backed up.',
  },
  {
    num: '04',
    name: 'Website',
    desc: 'The site shows the app, explains pricing and lets visitors try an import preview.',
  },
  {
    num: '05',
    name: 'App Store launch',
    desc: 'App Store screenshots and icon artwork, with links from the website to the app.',
  },
];

const semli = projects.find((p) => p.name === 'Semli')!;

/** The case study as the studio's work, about the app itself, and where it sits on the site. */
const structured = [
  {
    ...work(semli),
    '@id': `${SITE}/work/semli#work`,
    about: {
      '@type': 'MobileApplication',
      name: 'Semli',
      operatingSystem: 'iOS',
      applicationCategory: 'ProductivityApplication',
      url: SITE_SEMLI,
    },
  },
  breadcrumbs([
    ['OCE Labs', '/'],
    ['Work', '/work'],
    ['Semli', '/work/semli'],
  ]),
];

export default function SemliPage() {
  return (
    <>
      <JsonLd graph={structured} />
      <header className="s-grid s-head">
        <p className="s-mono s-mute s-head-k">Semli / App, website and brand</p>
        <h1 className="s-display">
          <span className="l">
            <span>One plan for classes,</span>
          </span>{' '}
          <span className="l">
            <span>shifts and deadlines.</span>
          </span>
        </h1>
        <div className="s-head-note">
          <p>
            A student&apos;s week can be spread across a syllabus, a class schedule and a shift screenshot. Semli
            brings those dates into one plan. We designed its identity and built the iPhone app and website.
          </p>
          <a className="s-link" href={SITE_SEMLI} target="_blank" rel="noopener noreferrer">
            Open the site <Arrow />
          </a>
        </div>
      </header>

      <section className="s-shot" data-in="wipe">
        <Image
          src="/work/semli/site.png"
          alt="Semli website"
          width={2400}
          height={1500}
          sizes="100vw"
          preload
        />
      </section>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(The website)</p>
        <Reveal className="s-say-big">
          <h2>
            A day in Semli, right on the home page.{' '}
            <span>
              Visitors can see how classes, shifts and deadlines sit together, then head to the App Store. Pricing
              and the import preview have their own pages.
            </span>
          </h2>
        </Reveal>
      </section>

      <section className="s-grid s-say s-say--tight">
        <p className="s-mono s-mute">(Brief)</p>
        <dl className="s-rows s-rows--facts" data-in="rows">
          {facts.map(([term, detail]) => (
            <div key={term}>
              <dt className="s-mono s-mute">{term}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(The app)</p>
        <Reveal className="s-say-big">
          <h2>
            Students can see what needs attention next.{' '}
            <span>
              Today shows what is coming up. Plan lays out the week by hour. School keeps deadlines in view, and
              students can check imported dates before adding them.
            </span>
          </h2>
        </Reveal>
        <div className="s-wide s-field" data-in="stack">
          <Fluid colors={SEMLI_SKY} />
          {screens.map(({ file, name, note }) => (
            <figure key={file}>
              <Phone>
                <Image
                  src={`/work/semli/${file}`}
                  alt={`Semli ${name} screen`}
                  width={1320}
                  height={2868}
                  sizes="(max-width: 800px) 40vw, 18vw"
                />
              </Phone>
              <figcaption>
                <b>{name}</b>
                <span>{note}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(Brand and logo)</p>
        <Reveal className="s-say-big">
          <h2>
            Two dots for today and what comes next.{' '}
            <span>
              We used one large dot and one small one. Together they make the app mark; in the wordmark, they dot the i
              and end the name. Lavender and near black carry through the app, website and App Store images.
            </span>
          </h2>
        </Reveal>
        <Reveal kind="stack" className="s-wide cs-row">
          {marks.map(({ file, w, h, name, note, wide, icon }) => (
            <figure key={file}>
              <div className={`cs-tile cs-tile--mark${wide ? ' cs-tile--wordmark' : ''}`}>
                <Image
                  src={`/work/semli/${file}`}
                  alt={`Semli ${name.toLowerCase()}`}
                  width={w}
                  height={h}
                  className={icon ? 'cs-icon' : undefined}
                  // Two of these are SVGs; they ship as drawn.
                  unoptimized
                />
              </div>
              <figcaption className="cs-cap">
                <span>{name}</span>
                <span>{note}</span>
              </figcaption>
            </figure>
          ))}
        </Reveal>
      </section>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(App Store)</p>
        <Reveal className="s-say-big">
          <h2>
            A closer look before downloading.{' '}
            <span>
              The App Store images use real screens to show a typical day, a syllabus import and a busy week.
            </span>
          </h2>
        </Reveal>
        <Reveal kind="stack" className="s-wide cs-row">
          {store.map(({ file, name }) => (
            <figure key={file}>
              <div className="cs-tile">
                <Image
                  src={`/work/semli/${file}`}
                  alt={`Semli App Store screenshot: ${name}`}
                  width={1320}
                  height={2868}
                  sizes="(max-width: 800px) 50vw, 28vw"
                />
              </div>
              <figcaption className="cs-cap">
                <span>{name}</span>
                <span>App Store</span>
              </figcaption>
            </figure>
          ))}
        </Reveal>
      </section>

      <section className="s-grid s-say">
        <p className="s-mono s-mute">(Our part)</p>
        <Reveal className="s-say-big">
          <h2>Brand, app, website and launch.</h2>
        </Reveal>
        <Reveal as="ul" kind="rows" className="s-rows">
          {role.map(({ num, name, desc }) => (
            <li key={num}>
              <span className="s-mono s-mute">{num}</span>
              <h3>{name}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </Reveal>
        <Link href="/work" className="s-wide s-more" data-in="lines" data-lean="">
          All the work <Arrow />
        </Link>
      </section>
    </>
  );
}
