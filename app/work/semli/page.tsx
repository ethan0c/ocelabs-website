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

const title = 'Semli — OCE Labs';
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
  ['What we did', 'We made the brand, built the iPhone app and website, and created the App Store artwork.'],
  ['Platforms', 'iPhone app and a website with pricing and a schedule import preview.'],
  ['Where it is', 'The app is on the App Store, and the website is live.'],
];

const screens = [
  { file: 'app-today.png', name: 'Today', note: 'Classes, shifts and due dates on one list.' },
  { file: 'app-review.png', name: 'Review', note: 'Check dates pulled from a syllabus before adding them.' },
  { file: 'app-plan.png', name: 'Plan', note: 'See the week by hour and the next few days below.' },
  { file: 'app-school.png', name: 'School', note: 'See courses and due dates for the next four weeks.' },
];

const marks = [
  { file: 'wordmark.svg', w: 3620, h: 1132, name: 'Wordmark', note: 'The two dots become the dot on the i and the full stop.', wide: true },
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
    desc: 'We made the two-dot mark, wordmark and app icon, then carried the same colours and type through the app and site.',
  },
  {
    num: '02',
    name: 'App design',
    desc: 'We designed the Today, calendar, school and import review screens around what students need to see next.',
  },
  {
    num: '03',
    name: 'App build',
    desc: 'The app pulls dates from syllabi, schedules and screenshots, lets students check them, and backs up plans for signed-in users.',
  },
  {
    num: '04',
    name: 'Website',
    desc: 'The website shows how Semli works, explains pricing and lets visitors preview an import before opening the app.',
  },
  {
    num: '05',
    name: 'App Store launch',
    desc: 'We made the App Store screenshots and icon artwork, and connected the website to the public app.',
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
            Students juggle class dates, work shifts and deadlines from different places. Semli puts them on one
            schedule. We designed and built the iPhone app, its brand and the website.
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
            The home page shows what a day with Semli looks like.{' '}
            <span>
              Visitors can see their classes, shifts and deadlines together, then open the app in the App Store.
              Pricing and the import preview have their own pages.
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
            One place to check what comes next.{' '}
            <span>
              Today shows the next task or class. Plan lays out the week by hour. School keeps deadlines in view,
              and students can check dates from a syllabus before adding them.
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
              The larger dot and smaller lavender one form the app mark. In the wordmark, they become the dot on the i
              and the full stop. The colours and type run through the app, website and App Store images.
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
