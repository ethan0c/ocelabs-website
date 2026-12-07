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
const description = 'Semli helps students keep classes, shifts, and deadlines in one iPhone planner. We designed the brand and built the app and website.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/work/semli' },
  ...share(title, description, 'semli', 'Semli on the OCE Labs work tray: two screens of the iPhone app over lavender clouds'),
};

const SITE_SEMLI = 'https://semli.app';

const facts = [
  ['Product', 'An iPhone planner for classes, shifts, and deadlines.'],
  ['What we did', 'Brand identity, iPhone app, website and App Store artwork.'],
  ['Platforms', 'An iPhone app and a website with pricing and an import preview.'],
  ['Live now', 'The app is on the App Store, and the website is live.'],
];

const screens = [
  { file: 'app-today.png', name: 'Today', note: 'Classes, shifts and due dates in one list.' },
  { file: 'app-review.png', name: 'Review', note: 'Check dates found in a syllabus before adding them.' },
  { file: 'app-plan.png', name: 'Plan', note: 'See the week by hour and what is coming up next.' },
  { file: 'app-school.png', name: 'School', note: 'Keep upcoming courses and due dates in view.' },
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
    desc: 'We designed the Today, Plan, School, and Review screens around the questions students ask every day: what is next, and when do I need to do it?',
  },
  {
    num: '03',
    name: 'App build',
    desc: 'The app finds dates in syllabi, schedules, and screenshots. Students can check each one before adding it, and back up their plans when they sign in.',
  },
  {
    num: '04',
    name: 'Website',
    desc: 'Visitors can see the app in action, check the pricing, and try an import preview.',
  },
  {
    num: '05',
    name: 'App Store launch',
    desc: 'We made the icon and App Store screenshots, then linked the site to the app.',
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
            Classes, shifts, and deadlines often live in different places. Semli puts them in one plan. We designed
            the brand and built the iPhone app and website.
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
            See a day in Semli before you download it.{' '}
            <span>
              The home page shows classes, shifts, and deadlines together. Visitors can explore the app, check
              pricing, and try an import preview.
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
            A clearer view of the week ahead.{' '}
            <span>
              Today shows what is coming up. Plan lays out the week by hour. School keeps deadlines close, and
              Review lets students check imported dates before adding them.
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
            Two dots, one simple idea.{' '}
            <span>
              The large dot stands for today; the small one looks ahead. Together they make the app mark. In the
              wordmark, they dot the i and finish the name. Lavender and near black tie it all together.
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
            A preview in the App Store.{' '}
            <span>
              The screenshots show real app screens: a typical day, a syllabus import, and a busy week.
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
