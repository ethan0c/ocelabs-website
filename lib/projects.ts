import 'server-only';
import fs from 'node:fs';
import path from 'node:path';

/*
 * The portfolio, shared by the Work page and the home page so the two can't
 * drift. FEATURED (below) picks which ones are shown with their picture, and in
 * what order; the rest are listed by name under them on Work.
 *
 * Checks the filesystem for shots and clips, so server components only.
 */

export type Project = {
  name: string;
  desc: string;
  /** Who it's for, in a few words. Captions a shot where `desc` would run long. */
  client?: string;
  /** What we made, when it's more than a site. Tells a web app from a brochure at a glance. */
  kind?: string;
  href: string;
  /** File in /public/work. Rendered only if it actually exists. */
  shot: string;
  /** For a site: the ground its recording sits on, as a window shown whole.
   *  The base first, then three close tones of it, as for `phones`. */
  ground?: string[];
  /** A page of our own about the project. The card links here instead of to `href`. */
  study?: string;
  /** For an app: screens shown in phones, in place of `shot`, over a moving
   *  ground in the app's colour: the base first, then three close tones of it
   *  that drift across, so the field has depth without a second hue. Files in /public/work; a recording needs a poster. */
  phones?: { colors: string[]; screens: { src: string; poster?: string }[] };
  /** The one colour the project is shown in on the work tray: the speckled
   *  halo behind its screen and the dot beside its name. Strong enough to
   *  read on the paper. */
  pigment?: string;
  /** The type on the spine, when the project's own pairing should win over the automatic dark or light. */
  ink?: string;
  /** The project's mark, set huge and faint behind the open spine like a watermark. Only where the
   *  scene leaves it empty space to sit in: over clouds or behind phones it gets busy. A file in
   *  /public/work whose shape (its alpha) is all that is used; it takes the spine's type colour. */
  mark?: string;
  /** Which side the mark sits on: right (the default), or left where the scene would hide it. */
  markAt?: 'left' | 'right';
  /** The mark also shows, faint, on the closed spine. For a spine that is otherwise one flat colour
   *  with nothing of the brand in it (Ada Palm); the others already have a sky, a glow or a scene. */
  markClosed?: boolean;
  /** Light and texture in the spine's ground, as CSS images laid over its colour (Helthy's lines). */
  glow?: string;
  /** A picture the spine is made of, in place of flat colour. File in /public/work. */
  texture?: string;
  /** Shown in its own world on the work tray, in place of the screenshot (components/site/scenes):
   *  'film' runs AxDflicks' film leader; 'today' puts Semli's Today screen on the visitor's own clock;
   *  'reel' plays Ada Palm's opening into their showreel; 'goal' strikes Helthy's goal medal by its
   *  phones; 'drawing' draws Temegs' home page before it is built. */
  scene?: 'film' | 'today' | 'reel' | 'goal' | 'drawing';
};

/** Semli's lavender, in three close tones: lighter, deeper, and the base. */
export const SEMLI_SKY = ['#d9d5f0', '#efedfa', '#bfb9e6', '#e4e0f5'];

export const projects: Project[] = [
  {
    name: 'Ada Palm',
    mark: 'adapalm/palm.svg',
    markAt: 'left',
    markClosed: true,
    // Their chartreuse (--chartreuse in their globals.css), on the black their site is.
    pigment: '#6ebc1a',
    scene: 'reel',
    desc: 'We put Ada Palm’s showreel front and centre and gave the New York consultancy a website it owns.',
    client: 'Marketing consultancy, New York',
    kind: 'Brand website',
    href: 'https://adapalm.com',
    shot: 'adapalm.jpg',
    ground: ['#d9d3c7', '#e8e3d9', '#c8c0b1', '#e0dace'],
  },
  {
    name: 'AxDflicks',
    pigment: '#c3271b',
    scene: 'film',
    desc: 'Two college students run this photo studio. We made their logo and a site that opens like a roll of film, then gives the photos the whole screen.',
    client: 'Photo studio',
    kind: 'Website and brand',
    href: 'https://axdflicks.com',
    shot: 'axdflicks.jpg',
    ground: ['#c3271b', '#d63b2d', '#a92016', '#cc3024'],
  },
  {
    name: 'Helthy',
    // Their brand book's hero (helthy_app docs/brand.md): calm lime #DDF7A0 with its contour lines in
    // ink at 16% (ringed low, so the phones stand on the summit), lit from the top left, ink type.
    pigment: '#ddf7a0',
    ink: '#141613',
    glow:
      'radial-gradient(120% 90% at 0% 0%, rgb(255 255 255 / 0.55), transparent 55%), url(/work/helthy/lines.svg) center bottom / cover no-repeat',
    scene: 'goal',
    // 64%: from Helthy's founder, cleared for publishing, as of Dec 2026. Re-check it now and then.
    desc: 'Helthy brings workouts and food tracking into one app. We designed the brand and app, then built a site with SEO and a blog. AI search now brings in 64% of its new users.',
    client: 'Fitness and nutrition app',
    kind: 'App design, website and brand',
    href: 'https://helthy.app',
    shot: 'helthy.png',
    // Simulator captures from helthy_app design/screenshots/raw/store-m1 (Dec 10 2026): Today, then a
    // photo-logged lunch. Re-take from there when the app changes; never the older recordings.
    phones: {
      colors: ['#ddf7a0', '#edf7d3', '#cdfb50', '#e6f8b8'],
      screens: [{ src: 'helthy/today.jpg' }, { src: 'helthy/scan.jpg' }],
    },
  },
  {
    name: 'Semli',
    pigment: '#8f86d0',
    scene: 'today',
    // The sky from the app's Today screen (design/backgrounds/sky-morning.jpg), in Semli's lavender.
    texture: 'semli/sky-lavender.webp',
    desc: 'Semli helps students keep classes, shifts, and deadlines in one place. We designed its identity and built the iPhone app and website.',
    client: 'Planner for college students',
    kind: 'App, website and brand',
    href: 'https://semli.app',
    shot: 'semli/site-card.png',
    phones: {
      colors: SEMLI_SKY,
      screens: [{ src: 'semli/app-today.png' }, { src: 'semli/app-plan.png' }],
    },
    study: '/work/semli',
  },
  {
    name: 'Temegs Engineering',
    mark: 'temegs/mark.svg',
    pigment: '#1d3259',
    scene: 'drawing',
    desc: 'We gave Temegs, a civil engineering contractor in Port Harcourt, a new logo and a website that explains what it does.',
    client: 'Civil engineering, Port Harcourt',
    kind: 'Website and logo',
    href: 'https://temegsengineering.com/',
    shot: 'temegs.png',
    ground: ['#101c35', '#1d3259', '#284779', '#162543'],
  },
  {
    name: 'JobScout',
    desc: 'JobScout uses AI to find jobs that fit your résumé and gives you one place to keep track of applications.',
    client: 'AI career agent',
    kind: 'Web app',
    href: 'https://jobscout-pi-pied.vercel.app',
    shot: 'jobscout.png',
  },
  {
    name: 'Concepta',
    desc: 'Concepta works in IT and cybersecurity. We gave each service a clear page and made it easier to request a quote.',
    client: 'IT and cybersecurity firm',
    kind: 'Website',
    href: 'https://www.conceptainnovation.com/',
    shot: 'concepta.png',
  },
  {
    name: 'Chibudom Onyejesi',
    desc: "Chibudom's portfolio looks like his desk. Move the objects around to explore his projects, drawings and interests.",
    client: "Our founder's portfolio",
    kind: 'Website',
    href: 'https://www.chibudomonyejesi.com',
    shot: 'portfolio.png',
  },
];

/** Shown with a picture, in this order. Each needs a shape in lib/shapes.ts. */
const FEATURED = ['AxDflicks', 'Ada Palm', 'Semli', 'Helthy', 'Temegs Engineering'];

export const featured = FEATURED.map((name) => projects.find((p) => p.name === name)).filter(
  (p): p is Project => Boolean(p),
);
export const listed = projects.filter((p) => !FEATURED.includes(p.name));

/**
 * Bare host as the caption — more informative than a repeated "Visit →".
 * Keeps the path when there is one. A project still on its host's shared
 * address gets a plain label instead: that address names the hosting
 * company, which client-facing copy never does.
 */
export function domainOf(href: string) {
  const url = new URL(href);
  if (/\.(vercel\.app|github\.io)$/.test(url.hostname)) return 'Live demo';
  const path = url.pathname.replace(/\/$/, '');
  return url.hostname.replace(/^www\./, '') + path;
}

export function hasAsset(file: string) {
  return fs.existsSync(path.join(process.cwd(), 'public', 'work', file));
}

/**
 * A project gets a hover preview if a same-named .mp4 sits next to its shot.
 * Dropping `name.mp4` into /public/work is all it takes to enable one.
 */
export function clipFor(shot: string) {
  const clip = shot.replace(/\.[^.]+$/, '.mp4');
  return hasAsset(clip) ? clip : undefined;
}
