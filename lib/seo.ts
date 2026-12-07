import 'server-only';
import { projects, type Project } from './projects';

/*
 * What search engines and AI assistants read about the studio, as schema.org
 * JSON-LD (rendered by components/JsonLd.tsx). One studio, one site, and the
 * work as a list of things the studio made, each pointing at the live project
 * or our page about it. Facts only: nothing here that is not on the site.
 */

export const SITE = 'https://ocelabs.xyz';
const STUDIO = `${SITE}/#studio`;
const WEBSITE = `${SITE}/#website`;

export const DESCRIPTION =
  'OCE Labs is a two-person studio that gives websites a look and feel of their own. We design brands and build websites and apps, from first idea to launch.';

export const studio = {
  '@type': 'Organization',
  '@id': STUDIO,
  name: 'OCE Labs',
  url: SITE,
  logo: { '@type': 'ImageObject', url: `${SITE}/brand/oce-icon.png` },
  image: `${SITE}/og/home.jpg`,
  email: 'hello@ocelabs.xyz',
  slogan: 'The whole thing, not just the website.',
  description: DESCRIPTION,
  knowsAbout: [
    'Custom website design',
    'Interactive and motion design for the web',
    'Brand identity',
    'Logo design',
    'Web design',
    'Website development',
    'iPhone app design and development',
    'Web app development',
    'App Store artwork',
  ],
  contactPoint: { '@type': 'ContactPoint', contactType: 'new projects', email: 'hello@ocelabs.xyz', url: `${SITE}/contact` },
};

export const website = {
  '@type': 'WebSite',
  '@id': WEBSITE,
  url: SITE,
  name: 'OCE Labs',
  description: DESCRIPTION,
  publisher: { '@id': STUDIO },
  inLanguage: 'en',
};

const urlOf = (p: Project) => (p.study ? `${SITE}${p.study}` : p.href);

/** One project as a piece of work the studio made. */
export function work(p: Project) {
  return {
    '@type': 'CreativeWork',
    name: p.name,
    description: p.desc,
    url: urlOf(p),
    ...(p.kind && { genre: p.kind }),
    ...(p.client && { audience: { '@type': 'Audience', audienceType: p.client } }),
    image: `${SITE}/work/${p.shot}`,
    creator: { '@id': STUDIO },
  };
}

/** The Work page: every project, in the order the page shows them. */
export function workList(ordered: Project[] = projects) {
  return {
    '@type': 'CollectionPage',
    '@id': `${SITE}/work#page`,
    url: `${SITE}/work`,
    name: 'Work — OCE Labs',
    isPartOf: { '@id': WEBSITE },
    about: { '@id': STUDIO },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: ordered.length,
      itemListElement: ordered.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: work(p) })),
    },
  };
}

/** Home › Work › a project, for a project's own page. */
export function breadcrumbs(trail: [name: string, path: string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })),
  };
}
