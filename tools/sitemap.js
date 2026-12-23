import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SITE = 'https://seifsoliman.me';

// the sitemap is built from the projects file, so a project added in the admin is listed automatically.
export function buildSitemap() {
  const file = resolve(import.meta.dirname, '../public/data/projects.json');
  const { projects } = JSON.parse(readFileSync(file, 'utf8'));
  const url = (path, priority) =>
    `  <url>\n    <loc>${SITE}${path}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    url('/', '1.0'),
    url('/about', '0.8'),
    ...projects.map((p) => url(`/project?id=${p.id}`, '0.7')),
    ...projects
      .filter((p) => p.section === 'Both')
      .map((p) => url(`/project?id=${p.id}&amp;side=hardware`, '0.7')),
    '</urlset>',
    '',
  ].join('\n');
}
