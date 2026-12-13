import { initTheme } from './shared/theme.js';
import { esc } from './shared/text.js';
import { initRoad } from './cv/road.js';
import { initTrail } from './cv/trail.js';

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

const LEVELS = { native: 5, c2: 5, c1: 4, b2: 4, b1: 3, a2: 2, a1: 1 };
const NAMES = {
  native: 'Native',
  c2: 'Proficient',
  c1: 'Advanced',
  b2: 'Upper intermediate',
  b1: 'Intermediate',
  a2: 'Elementary',
  a1: 'Beginner',
};

function language(l) {
  const key = String(l.level).trim().toLowerCase();
  const on = LEVELS[key] ?? 0;
  const dots = Array.from({ length: 5 }, (_, i) => `<i${i < on ? ' class="on"' : ''}></i>`).join(
    ''
  );
  const code = key === 'native' ? '' : `${esc(l.level)} · `;
  return `<li>
    <span class="lang">${esc(l.name)}</span>
    <span class="dots" aria-hidden="true">${dots}</span>
    <span class="lvl">${code}${esc(NAMES[key] ?? '')}</span>
  </li>`;
}

function renderEducation(list) {
  if (!list?.length) return;
  $('edu-list').innerHTML = list
    .map(
      (e) => `<article class="cv-job">
        <header>
          ${e.years ? `<p class="when">${esc(e.years)}</p>` : ''}
          ${e.school ? `<p class="where">${esc(e.school)}</p>` : ''}
        </header>
        <div class="what"><h3>${esc(e.degree)}</h3></div>
      </article>`
    )
    .join('');
  $('edu').hidden = false;
}

function renderMore(site) {
  const langs = site.languages ?? [];
  const hobbies = site.hobbies ?? [];
  if (langs.length) {
    $('langs').innerHTML = langs.map(language).join('');
    $('langs-box').hidden = false;
  }
  if (hobbies.length) {
    // A hobby is a name, or a name with cards that show on hover.
    const rows = hobbies.map((h) => (typeof h === 'string' ? { name: h, items: [] } : h));
    $('hobbies').innerHTML = rows
      .map((h) =>
        h.items?.length
          ? `<li><button type="button" aria-expanded="false">${esc(h.name)}</button><ul class="strip"></ul></li>`
          : `<li>${esc(h.name)}</li>`
      )
      .join('');
    $('hobbies-box').hidden = false;
    initTrail(rows, $('hobbies'));
  }
  $('more').hidden = !langs.length && !hobbies.length;
}

(async function init() {
  try {
    const [data, site, all] = await Promise.all([
      load('/data/experience.json'),
      load('/data/site.json'),
      load('/data/projects.json'),
    ]);
    const items = Array.isArray(data) ? data : data.items;
    $('jobs').innerHTML = items.map(job).join('');
    renderEducation(site.education);
    renderMore(site);
    initRoad({ roles: items, projects: all.projects ?? [] });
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
