import { esc } from './text.js';
import { isWide, reduce } from '../home/util.js';

const MID = 0.55;
const plain = (s) => `<span>${esc(s)}</span>`;

const skillsOf = (e) => [...new Set((e.projects || []).flatMap((p) => p.skills || []))];

export function renderTimeline(xp, items, { skill = plain, onSkill, story = false } = {}) {
  const projectsOf = (e) =>
    (e.projects || [])
      .map(
        (p) => `<div><h4 aria-level="3">${esc(p.title)}</h4><p>${esc(p.description)}</p>
          ${p.achievements?.length ? `<ul class="ach">${p.achievements.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
          ${p.skills?.length ? `<div class="skills">${p.skills.map(skill).join('')}</div>` : ''}</div>`
      )
      .join('');
  const storyOf = (e) => {
    const paras = e.story
      .split(/\n{2,}/)
      .map((p) => `<p class="story">${esc(p.trim())}</p>`)
      .join('');
    const skills = skillsOf(e);
    return paras + (skills.length ? `<div class="skills">${skills.map(skill).join('')}</div>` : '');
  };
  xp.innerHTML =
    '<div class="xp-rail" aria-hidden="true"><i class="xp-fill"></i></div>' +
    items
      .map((e, i) => {
        const body = story && e.story ? storyOf(e) : projectsOf(e);
        return `<details${i === 0 ? ' open' : ''}><summary><i class="dot" aria-hidden="true"></i>
        <span class="when">${esc(e.period)}</span>
        <span class="role">${esc(e.role)}<span>${esc(e.organization)}${e.location ? ', ' + esc(e.location) : ''}</span></span>
        <span class="plus" aria-hidden="true">+</span></summary><div class="body">${body}</div></details>`;
      })
      .join('');
  const fill = xp.querySelector('.xp-fill');
  const rail = xp.querySelector('.xp-rail');
  const dots = [...xp.querySelectorAll('.dot')];
  const rows = [...xp.querySelectorAll('details')];
  const panel = document.createElement('div');
  panel.className = 'xp-panel';
  panel.setAttribute('aria-live', 'polite');
  xp.appendChild(panel);
  // skill pills live in the cloned panel markup, so one listener on the panel covers them.
  let current = -1;
  let swapTimer = 0;
  const panelHtml = (i) => {
    const r = items[i];
    return `<p class="pn">${esc(r.period)}</p><h3>${esc(r.role)}</h3><p class="po">${esc(r.organization)}${r.location ? ', ' + esc(r.location) : ''}</p>${rows[i].querySelector('.body').innerHTML}`;
  };
  const heights = [];
  const paint = (i) => {
    panel.innerHTML = panelHtml(i);
    // under the role heading in the panel these are real level 4s; in the list they follow the section title.
    panel.querySelectorAll('h4').forEach((h) => h.removeAttribute('aria-level'));
    [...panel.children].forEach((el, k) => el.style.setProperty('--k', k));
    if (heights.length) panel.style.setProperty('--xp-h', heights[i] + 'px');
    panel.classList.remove('swap', 'out');
    void panel.offsetWidth;
    panel.classList.add('swap');
  };
  const fit = () => {
    heights.length = 0;
    rows[0].style.minHeight = '';
    panel.style.removeProperty('--xp-h');
    if (story || !isWide()) return;
    const probe = panel.cloneNode(false);
    probe.removeAttribute('aria-live');
    probe.className = 'xp-panel';
    probe.style.cssText = `position:absolute;visibility:hidden;grid-area:auto;width:${panel.offsetWidth}px`;
    xp.appendChild(probe);
    items.forEach((_, i) => {
      probe.innerHTML = panelHtml(i);
      heights.push(probe.offsetHeight);
    });
    probe.remove();
    panel.style.setProperty('--xp-h', heights[0] + 'px');
    const stuckAt = parseFloat(getComputedStyle(panel).top);
    const dotBelowTop = dots[0].getBoundingClientRect().top - xp.getBoundingClientRect().top;
    const base = parseFloat(getComputedStyle(rows[0]).minHeight);
    rows[0].style.minHeight = base + Math.max(0, innerHeight * MID - dotBelowTop - stuckAt) + 'px';
    panel.style.setProperty('--xp-h', heights[Math.max(current, 0)] + 'px');
  };
  const show = (i) => {
    if (i === current) return;
    const first = current === -1;
    current = i;
    rows.forEach((d, k) => d.classList.toggle('cur', k === i));
    clearTimeout(swapTimer);
    if (first || reduce) return paint(i);
    panel.classList.remove('swap');
    panel.classList.add('out');
    swapTimer = setTimeout(() => paint(i), 200);
  };
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('.sk');
    if (b) onSkill?.(b.dataset.tool);
  });
  rows.forEach((d) =>
    d.querySelector('summary').addEventListener('click', (e) => {
      if (!isWide()) return;
      e.preventDefault();
      d.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    })
  );
  const auto = new Set();
  const update = () => {
    const r = xp.getBoundingClientRect();
    const mid = innerHeight * MID;
    // the rail ends at the last role, not at the bottom of the empty space below it.
    const end = dots[dots.length - 1].getBoundingClientRect().top - r.top + 6;
    rail.style.height = end + 'px';
    fill.style.height = Math.max(0, Math.min(end, mid - r.top)) + 'px';
    let last = 0;
    dots.forEach((d, i) => {
      const reached = d.getBoundingClientRect().top < mid;
      d.classList.toggle('reached', reached);
      if (reached) last = i;
      // narrow screens: each role opens once when you reach it.
      if (!isWide() && reached && !auto.has(i)) {
        auto.add(i);
        rows[i].open = true;
      }
    });
    if (isWide()) {
      rows.forEach((d) => (d.open = false));
      show(last);
    }
  };
  const layout = () => {
    fit();
    update();
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', layout);
  xp.addEventListener('toggle', update, true);
  document.fonts?.ready.then(layout);
  layout();
}
