import { defineConfig } from 'vite';
import { resolve } from 'path';
import { buildSitemap } from './tools/sitemap.js';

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
      const [path, query = ''] = req.url.split('?');
      const search = query ? `?${query}` : '';
      if (path === '/' || path === '/index.html') {
        req.url = `/html/index.html${search}`;
      } else if (path === '/cv') {
        res.writeHead(301, { Location: '/about' + search });
        res.end();
        return;
      } else if (path === '/about' || path === '/about.html') {
        req.url = `/html/about.html${search}`;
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
        about: resolve(__dirname, 'html/about.html'),
        project: resolve(__dirname, 'html/project.html'),
      },
    },
  },
  preview: {
    open: true,
  },
});
