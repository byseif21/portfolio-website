import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildSitemap } from '../tools/sitemap.js';

const root = resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const data = (name) => JSON.parse(read(`public/data/${name}.json`));
const onDisk = (src) => existsSync(resolve(root, 'public', decodeURI(src)));

test('every data file is valid JSON', () => {
  for (const f of ['projects', 'certificates', 'experience', 'site', 'techStack', 'watchlist']) {
    assert.doesNotThrow(() => data(f), `${f}.json`);
  }
});

test('projects have unique ids and what the pages need', () => {
  const { projects } = data('projects');
  const ids = projects.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate project id');
  for (const p of projects) {
    for (const key of ['id', 'title', 'description', 'year', 'techStack']) {
      assert.ok(p[key] !== undefined && p[key] !== '', `project ${p.id} is missing ${key}`);
    }
    assert.ok(Array.isArray(p.techStack) && p.techStack.length, `project ${p.id} has no tech`);
  }
});

test('local images and videos in the data files exist', () => {
  const seen = [];
  const walk = (v) => {
    if (typeof v === 'string' && /^img\/.+\.(png|jpe?g|webp|gif|svg|mp4)$/i.test(v)) seen.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  for (const f of ['projects', 'certificates', 'experience', 'site', 'techStack']) walk(data(f));
  assert.ok(seen.length > 10, 'expected to find image paths');
  const missing = seen.filter((s) => !onDisk(s));
  assert.deepEqual(missing, [], 'files that do not exist');
});

test('the sitemap lists the home page, My story and every project', () => {
  const xml = buildSitemap();
  const { projects } = data('projects');
  assert.ok(xml.includes('<loc>https://seifsoliman.me/</loc>'));
  assert.ok(xml.includes('<loc>https://seifsoliman.me/about</loc>'));
  for (const p of projects) assert.ok(xml.includes(`/project?id=${p.id}`), `project ${p.id}`);
});

test('each page has a title, description, canonical link and one main heading', () => {
  for (const page of ['index', 'about', 'project']) {
    const html = read(`html/${page}.html`);
    assert.match(html, /<title>[^<]+<\/title>/, `${page} title`);
    assert.match(html, /name="description"/, `${page} description`);
    assert.match(html, /rel="canonical"/, `${page} canonical`);
    assert.match(html, /<h1[\s>]/, `${page} h1`);
  }
});
