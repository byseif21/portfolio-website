import { initTheme } from './shared/theme.js';
import { esc } from './shared/text.js';

initTheme();

const $ = (id) => document.getElementById(id);

async function load(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json();
}

function job(item) {
  const skills = [...new Set((item.projects ?? []).flatMap((p) => p.skills ?? []))];
  const projects = (item.projects ?? [])
    .map((p) => {
      const wins = (p.achievements ?? []).map((a) => `<li>${esc(a)}</li>`).join('');
      return `<div class="cv-proj">
        ${p.title ? `<h4>${esc(p.title)}</h4>` : ''}
        ${p.description ? `<p>${esc(p.description)}</p>` : ''}
        ${wins ? `<ul>${wins}</ul>` : ''}
      </div>`;
    })
    .join('');
  return `<article class="cv-job">
    <header>
      <p class="when">${esc(item.period)}</p>
      <p class="where">${esc(item.organization)}</p>
      ${item.location ? `<p class="loc">${esc(item.location)}</p>` : ''}
    </header>
    <div class="what">
      <h3>${esc(item.role)}</h3>
      ${projects}
      ${skills.length ? `<ul class="cv-skills">${skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    </div>
  </article>`;
}

(async function init() {
  try {
    const [data, site] = await Promise.all([
      load('/data/experience.json'),
      load('/data/site.json'),
    ]);
    const items = Array.isArray(data) ? data : data.items;
    $('jobs').innerHTML = items.map(job).join('');
    if (site.tagline) $('tagline').textContent = site.tagline;
    if (site.email) {
      $('email').href = `mailto:${site.email}`;
      $('email').textContent = site.email;
    }
    if (site.socials?.length) {
      $('socials').innerHTML =
        site.socials
          .map((x) => `<a href="${esc(x.url)}" rel="me noopener">${esc(x.label)}</a>`)
          .join('') + '<a href="#top">Back to top</a>';
    }
  } catch (e) {
    console.error('Error initializing CV page:', e);
    $('jobs').innerHTML = '<p class="cv-error">The experience list could not be loaded.</p>';
  }
})();
