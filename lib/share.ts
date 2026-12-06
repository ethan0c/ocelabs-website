import type { Metadata } from 'next';

/**
 * What a link to a page shows when it is pasted into a chat or a post: the
 * large card. There are two designs, both in /public/og at 1200x630:
 *
 *  - light, for the studio's own pages: the page's headline over the shape
 *  - dark, for work: the project's name beside its shape
 *
 * A page's openGraph replaces the layout's rather than merging with it, so
 * everything a card needs is set here each time.
 */
export function share(title: string, description: string, image: 'home' | 'work' | 'semli' | 'starter', alt: string) {
  const images = [{ url: `/og/${image}.jpg`, width: 1200, height: 630, alt }];
  return {
    openGraph: { title, description, type: 'website', siteName: 'OCE Labs', images },
    twitter: { card: 'summary_large_image', title, description, images },
  } satisfies Pick<Metadata, 'openGraph' | 'twitter'>;
}
