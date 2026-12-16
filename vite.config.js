import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync } from 'fs';

const SITE = 'https://seifsoliman.me';

// the sitemap is built from the projects file, so a project added in the admin is listed automatically.
export function buildSitemap() {
  const { projects } = JSON.parse(
    readFileSync(resolve(__dirname, 'public/data/projects.json'), 'utf8')
  );
  const url = (path, priority) =>
    `  <url>\n    <loc>${SITE}${path}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    url('/', '1.0'),
    url('/cv', '0.8'),
    ...projects.map((p) => url(`/project?id=${p.id}`, '0.7')),
    '</urlset>',
    '',
  ].join('\n');
}

const sitemapPlugin = {
  name: 'sitemap-from-projects',
  configureServer(server) {
    server.middlewares.use('/sitemap.xml', (req, res) => {
      res.setHeader('Content-Type', 'application/xml');
      res.end(buildSitemap());
    });
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap() });
  },
};

const rootRewritePlugin = {
  name: 'root-rewrite-to-html-pages',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === '/' || req.url === '/index.html') {
        req.url = '/html/index.html';
      } else if (req.url === '/cv' || req.url === '/cv.html') {
        req.url = '/html/cv.html';
      } else if (req.url.startsWith('/project')) {
        req.url = '/html/project.html' + req.url.slice('/project'.length);
      } else if (req.url === '/admin') {
        // redirect to the trailing-slash form so relative paths (config.yml, etc.) resolve correctly.
        res.writeHead(301, { Location: '/admin/' });
        res.end();
        return;
      } else if (req.url === '/admin/') {
        req.url = '/admin/index.html';
      }
      next();
    });
  },
};

export default defineConfig({
  plugins: [rootRewritePlugin, sitemapPlugin],
  server: {
    open: '/', // clean root in browser
  },
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'html/index.html'),
        cv: resolve(__dirname, 'html/cv.html'),
        project: resolve(__dirname, 'html/project.html'),
      },
    },
  },
  preview: {
    open: true,
  },
});
