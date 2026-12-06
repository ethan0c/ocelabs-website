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
};

/** Semli's lavender, in three close tones: lighter, deeper, and the base. */
export const SEMLI_SKY = ['#d9d5f0', '#efedfa', '#bfb9e6', '#e4e0f5'];

export const projects: Project[] = [
  {
    name: 'Ada Palm',
    pigment: '#d9742a',
    desc: 'A site for a New York marketing consultancy, with their showreel filling the screen. We moved them off a monthly website builder onto a site they own.',
    client: 'Marketing consultancy, New York',
    kind: 'Brand website',
    href: 'https://adapalm.com',
    shot: 'adapalm.jpg',
    ground: ['#d9d3c7', '#e8e3d9', '#c8c0b1', '#e0dace'],
  },
  {
    name: 'AxDflicks',
    pigment: '#c3271b',
    desc: 'A new logo, brand and site for a photo studio run by two college students. The site opens on a strip of film rolling to a stop on one of their photos, then lays out every photo on one wall.',
    client: 'Photo studio',
    kind: 'Website and brand',
    href: 'https://axdflicks.com',
    shot: 'axdflicks.jpg',
    ground: ['#c3271b', '#d63b2d', '#a92016', '#cc3024'],
  },
  {
    name: 'Helthy',
    pigment: '#8dbb24',
    desc: 'An AI fitness and nutrition app. We designed the logo and brand, the app itself, and the site that introduces it.',
    client: 'Fitness and nutrition app',
    kind: 'App design, website and brand',
    href: 'https://helthy.app',
    shot: 'helthy.png',
    phones: {
      colors: ['#121311', '#23281a', '#34421a', '#1b1d19'],
      screens: [
        { src: 'helthy/food-log.mp4', poster: 'helthy/food-log.jpg' },
        { src: 'helthy/workout-log.mp4', poster: 'helthy/workout-log.jpg' },
      ],
    },
  },
  {
    name: 'Semli',
    pigment: '#8f86d0',
    desc: 'An iPhone planner for classes, shifts and due dates. We built the identity, app and website.',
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
    pigment: '#1d3259',
    desc: 'A new website and logo for a civil engineering contractor in Port Harcourt, Nigeria.',
    client: 'Civil engineering, Port Harcourt',
    kind: 'Website and logo',
    href: 'https://temegsengineering.com/',
    shot: 'temegs.png',
    ground: ['#101c35', '#1d3259', '#284779', '#162543'],
  },
  {
    name: 'JobScout',
    desc: 'An AI career agent that finds jobs to fit your resume and tracks every application, with accounts and a database behind it.',
    client: 'AI career agent',
    kind: 'Web app',
    href: 'https://jobscout-pi-pied.vercel.app',
    shot: 'jobscout.png',
  },
  {
    name: 'Concepta',
    desc: 'A site for an IT and cybersecurity firm serving government and regulated industries, with a page for each service and a quote request form.',
    client: 'IT and cybersecurity firm',
    kind: 'Website',
    href: 'https://www.conceptainnovation.com/',
    shot: 'concepta.png',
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
