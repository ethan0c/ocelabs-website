import type { MetadataRoute } from 'next';
import { projects } from '@/lib/projects';
import { SITE } from '@/lib/seo';

/**
 * Every public page. Tools, proposals and questionnaires are left out (and
 * noindex on their own pages). A project with a page of its own (`study`)
 * is added here when it gets one.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: 'weekly' | 'monthly' | 'yearly') => ({
    url: `${SITE}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  return [
    page('/', 1, 'weekly'),
    page('/work', 0.9, 'weekly'),
    ...projects.filter((p) => p.study).map((p) => page(p.study!, 0.8, 'monthly')),
    page('/starter', 0.8, 'monthly'),
    page('/local', 0.8, 'monthly'),
    page('/contact', 0.7, 'yearly'),
    page('/privacy', 0.2, 'yearly'),
    page('/terms', 0.2, 'yearly'),
  ];
}
