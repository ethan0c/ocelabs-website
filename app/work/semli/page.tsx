import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import Phone, { Fluid } from '@/components/site/Phone';
import { SEMLI_SKY } from '@/lib/projects';
import { share } from '@/lib/share';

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
  ...share(title, description, 'semli', 'Four screens of the Semli iPhone app'),
};

const SITE = 'https://semli.app';

const facts = [
  ['Product', 'An iPhone planner for students balancing classes, work and due dates.'],
  ['What we did', 'Identity, iPhone app design and build, website and App Store artwork.'],
  ['Platforms', 'iPhone app and a website with pricing and a schedule import preview.'],
  ['Where it is', 'The iPhone app is on the App Store, and the website is live.'],
];

const screens = [
  { file: 'app-today.png', name: 'Today', note: 'Classes, shifts and due dates on one list.' },
  { file: 'app-review.png', name: 'Review', note: 'Dates from a syllabus, ready to check before adding.' },
  { file: 'app-plan.png', name: 'Plan', note: 'The week by hour, with the next few days below.' },
  { file: 'app-school.png', name: 'School', note: 'Courses and due dates across the next four weeks.' },
];

const marks = [
  { file: 'wordmark.svg', w: 3620, h: 1132, name: 'Wordmark', note: 'The two dots become the i and the full stop.', wide: true },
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
    desc: 'The two-dot mark, the wordmark, the app icon, and the colours and type the app and the site share.',
  },
  {
    num: '02',
    name: 'App design',
    desc: 'Today, calendar, school and import review screens built around what needs attention now.',
  },
  {
    num: '03',
    name: 'App build',
    desc: 'An iPhone planner that reads syllabi, schedules and screenshots into dates, lets students check them, and backs up signed-in plans.',
  },
  {
    num: '04',
    name: 'Website',
    desc: 'A home page, pricing and an import preview, with a path to the public iPhone app.',
  },
  {
    num: '05',
    name: 'App Store launch',
    desc: 'The App Store screenshots, icon artwork and website links for the public release.',
  },
];

export default function SemliPage() {
  return (
    <>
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
            Semli gives students one place to see their week and check dates pulled from syllabi and schedules. We
            designed and built the iPhone app, its identity and the website.
          </p>
          <a className="s-link" href={SITE} target="_blank" rel="noopener noreferrer">
            Open the site <span aria-hidden="true">&#8599;</span>
          </a>
        </div>
      </header>

      <section className="s-shot">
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
            The home page shows a day in Semli.{' '}
            <span>
              Visitors can see how the app brings classes, shifts and deadlines together, then go straight to the
              App Store. Pricing and the import preview have their own pages.
            </span>
          </h2>
        </Reveal>
      </section>

      <section className="s-grid s-say s-say--tight">
        <p className="s-mono s-mute">(Brief)</p>
        <dl className="s-rows s-rows--facts">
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
            A plan students can check at a glance.{' '}
            <span>
              Today shows what is next. Plan puts classes and shifts on a weekly calendar. School keeps course
              deadlines in view, and the import review shows the dates found in a syllabus before a student adds
              them.
            </span>
          </h2>
        </Reveal>
        <div className="s-wide s-field">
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
            Two dots: today, and what comes next.{' '}
            <span>
              A large dot and a smaller lavender one make the app mark. In the wordmark they become the dot on the i
              and the full stop. The same colours and type carry through the app, website and App Store images.
            </span>
          </h2>
        </Reveal>
        <Reveal stagger className="s-wide cs-row">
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
            Screens that show the product.{' '}
            <span>
              The store images pair current app screens with short lines about the day, syllabus imports and busy
              weeks.
            </span>
          </h2>
        </Reveal>
        <Reveal stagger className="s-wide cs-row">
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
        <Reveal as="ul" stagger className="s-rows">
          {role.map(({ num, name, desc }) => (
            <li key={num}>
              <span className="s-mono s-mute">{num}</span>
              <h3>{name}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </Reveal>
        <Link href="/work" className="s-wide s-more">
          All the work <em aria-hidden="true">&#8599;</em>
        </Link>
      </section>
    </>
  );
}
