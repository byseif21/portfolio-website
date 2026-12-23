// project page: one project from /data/projects.json, picked with ?id=.

import { asset, esc, short } from './shared/text.js';
import { getJson } from './shared/data.js';
import { initTheme } from './shared/theme.js';
import { initPlay } from './shared/play.js';
import { inSide, projectUrl, sideOf } from './shared/sides.js';
import { createLightbox } from './shared/lightbox.js';
import { reveal } from './shared/reveal.js';
import { label } from './shared/dates.js';
import { norm } from './home/util.js';

const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

initTheme();
initPlay();

async function load() {
  const query = new URLSearchParams(location.search);
  const id = Number(query.get('id'));
  try {
    const [data, site] = await Promise.all([
      getJson('/data/projects.json'),
      getJson('/data/site.json'),
    ]);
    renderSocials(site.socials);
    const projects = Array.isArray(data) ? data : data.projects;
    const found = projects.find((p) => p.id === id);
    if (!found) return showMissing();
    const hard = found.section === 'Hardware' || query.get('side') === 'hardware';
    const side = hard && inSide(found, 'hardware') ? 'hardware' : 'software';
    const list = projects.filter((p) => inSide(p, side)).map((p) => sideOf(p, side));
    const i = list.findIndex((p) => p.id === id);
    render(list[i], list[i - 1], list[i + 1], side);
  } catch (e) {
    console.error('Could not load the project', e);
    showMissing('The project could not be loaded. Check your connection and try again.');
  }
}

function showMissing(reason) {
  if (reason) document.querySelector('#missing p').textContent = reason;
  document.querySelector('.crumb').hidden = true;
  $('missing').hidden = false;
  document.title = 'Project not found | Seif Soliman (byseif21)';
}

function renderSocials(socials) {
  if (!socials?.length) return;
  $('socials').innerHTML = socials
    .map((x) => `<a href="${esc(x.url)}" rel="me noopener">${esc(x.label)}</a>`)
    .join('');
}

function period(p) {
  if (!p.start) return '';
  const from = label(p.start);
  const to = p.end === 'present' ? 'Present' : label(p.end);
  return !to || to === from ? from : `${from} – ${to}`;
}

function updateSeo(p, side) {
  const url = `https://seifsoliman.me${projectUrl(p, side)}`;
  const title = `${p.title} | Seif Soliman (byseif21)`;
  const desc = (p.description || p.longDescription || '').slice(0, 300);
  const image = /^https?:\/\//.test(p.image || '')
    ? p.image
    : `https://seifsoliman.me${asset(p.image)}`;
  const set = (selector, attr, value) =>
    document.head.querySelector(selector)?.setAttribute(attr, value);

  document.title = title;
  set('meta[name="description"]', 'content', desc);
  set('link[rel="canonical"]', 'href', url);
  set('meta[property="og:title"]', 'content', title);
  set('meta[property="og:description"]', 'content', desc);
  set('meta[property="og:image"]', 'content', image);
  set('meta[name="twitter:image"]', 'content', image);
  const og = document.createElement('meta');
  og.setAttribute('property', 'og:url');
  og.content = url;
  document.head.appendChild(og);

  const ld = document.createElement('script');
  ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: p.title,
    description: desc,
    url,
    image,
    dateCreated: p.start || String(p.year),
    keywords: (p.techStack || []).join(', '),
    author: { '@type': 'Person', name: 'Seif Soliman Mohammed', url: 'https://seifsoliman.me/' },
  });
  document.head.appendChild(ld);
}

function linkButtons(p, side) {
  const real = (u) => u && u !== '#' && !u.startsWith('javascript:');
  const demoHosts = ['github.io', 'netlify.app', 'vercel.app', 'herokuapp.com'];
  const out = [];
  if (real(p.link)) {
    const demo = demoHosts.some((d) => p.link.includes(d));
    out.push(
      `<a class="pill" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${demo ? 'Live demo' : 'Visit site'} <span aria-hidden="true">&nearr;</span></a>`
    );
  }
  if (real(p.github)) {
    out.push(
      `<a class="ghost" href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">Source on GitHub <span aria-hidden="true">&nearr;</span></a>`
    );
  }
  if (p.section === 'Both') {
    const other = side === 'hardware' ? 'software' : 'hardware';
    const look = out.length ? 'ghost' : 'pill';
    out.push(
      `<a class="${look}" href="${projectUrl(p, other)}">See the ${other} <span aria-hidden="true">&rarr;</span></a>`
    );
  }
  return out.join('');
}

function renderMedia(p) {
  const box = $('media');
  const alt = esc(short(p));
  if (p.video && !reduce) {
    box.innerHTML = `<video src="${asset(p.video)}" poster="${asset(p.image)}" autoplay muted loop playsinline aria-label="${alt} screen recording"></video>`;
  } else {
    box.innerHTML = `<img src="${asset(p.image)}" alt="${alt}" />`;
  }
}

function renderFacts(p) {
  const rows = [
    ['Made for', p.madeFor],
    ['Role', p.role],
    ['Type', p.type],
    ['When', period(p) || p.year],
    ['Time spent', p.duration],
    ['Team', p.team],
    ['Status', p.status],
  ].filter(([, v]) => v);
  $('facts').innerHTML = rows
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
    .join('');
}

function renderBody(p) {
  $('about').innerHTML = String(p.longDescription || p.description || '')
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => `<p>${esc(t)}</p>`)
    .join('');
  if (p.features?.length) {
    $('features').innerHTML = p.features.map((f) => `<li>${esc(f)}</li>`).join('');
    $('features-box').hidden = false;
  }
  $('tools').innerHTML = (p.techStack || [])
    .map((t) => `<li><a href="/?tool=${encodeURIComponent(norm(t))}#work">${esc(t)}</a></li>`)
    .join('');
  $('tools-box').hidden = !p.techStack?.length;
}

function renderMore(prev, next, side) {
  const link = (p, label) =>
    p
      ? `<a href="${projectUrl(p, side)}" class="${label === 'Previous' ? 'prev' : 'next'}"><span>${label}</span><strong>${esc(short(p))}</strong></a>`
      : '<span></span>';
  $('more').innerHTML = link(prev, 'Previous') + link(next, 'Next');
}

function setupViewer(shots, title, word) {
  const box = $('shots');
  box.innerHTML = shots
    .map(
      (src, i) =>
        `<button type="button" data-i="${i}" aria-label="Open ${word} ${i + 1} of ${shots.length}"><img src="${asset(src)}" alt="${esc(title)} ${word} ${i + 1}" loading="lazy" /></button>`
    )
    .join('');
  $('shots-box').hidden = false;

  const viewer = createLightbox({
    label: word === 'photo' ? 'Photo' : 'Screenshot',
    items: shots.map((src, i) => ({ src, alt: `${title} ${word} ${i + 1}` })),
    from: (i) => box.children[i].firstElementChild,
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) viewer.open(Number(b.dataset.i));
  });
}

function render(p, before, after, side) {
  updateSeo(p, side);
  const [name, ...rest] = p.title.split(' - ');
  $('crumb').textContent = name;
  $('title').textContent = name;
  $('sub').textContent = rest.join(' - ') || p.type || '';
  $('links').innerHTML = linkButtons(p, side);
  renderMedia(p);
  renderFacts(p);
  renderBody(p);
  const shots = (p.screenshots || []).filter(Boolean);
  const word = side === 'hardware' ? 'photo' : 'screenshot';
  if (word === 'photo') $('shots-title').textContent = 'Photos';
  if (shots.length) setupViewer(shots, name, word);
  renderMore(before, after, side);
  $('detail').hidden = false;
  reveal('.p-facts div, .p-about, .p-features, .p-tools h2, .p-tools li, .p-shots, .p-more a');
}

load();
