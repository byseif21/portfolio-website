import { $, esc, isWide, norm, reduce } from './util.js';
import { state } from './state.js';
import { showTool } from './work.js';

export function renderExperience(items) {
  const skill = (s) => {
    const t = norm(s);
    return state.techs.has(t)
      ? `<button type="button" class="sk" data-tool="${esc(t)}" title="Show projects that use ${esc(t)}">${esc(s)}</button>`
      : `<span>${esc(s)}</span>`;
  };
  const xp = $('xp');
  xp.innerHTML =
    '<div class="xp-rail" aria-hidden="true"><i class="xp-fill"></i></div>' +
    items
      .map((e, i) => {
        const body = (e.projects || [])
          .map(
            (p) => `<div><h4>${esc(p.title)}</h4><p>${esc(p.description)}</p>
          ${p.achievements?.length ? `<ul class="ach">${p.achievements.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
          ${p.skills?.length ? `<div class="skills">${p.skills.map(skill).join('')}</div>` : ''}</div>`
          )
          .join('');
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
  const show = (i) => {
    if (i === current) return;
    current = i;
    const r = items[i];
    panel.innerHTML = `<p class="pn">${esc(r.period)}</p><h3>${esc(r.role)}</h3><p class="po">${esc(r.organization)}${r.location ? ', ' + esc(r.location) : ''}</p>${rows[i].querySelector('.body').innerHTML}`;
    panel.classList.remove('swap');
    void panel.offsetWidth;
    panel.classList.add('swap');
    rows.forEach((d, k) => d.classList.toggle('cur', k === i));
  };
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('.sk');
    if (b) showTool(b.dataset.tool);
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
    const mid = innerHeight * 0.55;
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
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  xp.addEventListener('toggle', update, true);
  update();
}
