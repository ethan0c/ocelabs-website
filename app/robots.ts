import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/seo';

/** The public site is open to every crawler; the studio's own tools and the API are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/studio', '/p/', '/q/', '/api/', '/pricing'] },
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
