import { $, asset, canHover, esc, norm, reduce, short } from './util.js';
import { state } from './state.js';
import { attachPeek, hover, peek } from './peek.js';
import { inSide, projectUrl, sideOf } from '../shared/sides.js';
import { smooth } from '../shared/smooth.js';

const groups = [
  { id: 'software', name: 'Software', list: $('works') },
  { id: 'hardware', name: 'Hardware', list: $('hardware-works') },
];

export function applyFilter(animate = false) {
  let shown = 0;
  const ids = new Set();
  const used = new Set();
  const items = [...document.querySelectorAll('#work .work')];
  items.forEach((li) => {
    const stack = li.dataset.stack.split('|');
    const ok = !state.active || stack.includes(state.active);
    li.classList.toggle('off', !ok);
    if (ok) {
      stack.forEach((t) => used.add(t));
      if (animate && !reduce)
        li.animate(
          [
            { opacity: 0, transform: 'translateY(1rem)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 420,
            delay: Math.min(shown, 12) * 35,
            easing: 'cubic-bezier(.2,.7,.2,1)',
            fill: 'backwards',
          }
        );
      shown++;
      ids.add(li.dataset.id);
    }
  });
  groups.forEach((g) => {
    $(g.id).hidden = !g.list.querySelector('.work:not(.off)');
  });
  $('jump').hidden = !!state.active;
  document.querySelectorAll('.node').forEach((b) => {
    const on = b.dataset.tool === state.active;
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('dim', !!state.active && !used.has(b.dataset.tool));
  });
  $('count').textContent = state.active
    ? `${ids.size} of ${state.projects.length} projects use ${state.active}.`
    : `${state.projects.length} projects. Choose a tool above to narrow them down.`;
  $('clear').hidden = !state.active;
}

export function renderWork() {
  $('jump').innerHTML = groups
    .map(
      (g) =>
        `<a href="#${g.id}">${g.name} <sup>${state.projects.filter((p) => inSide(p, g.id)).length}</sup></a>`
    )
    .join('');
  groups.forEach(renderGroup);
}

function renderGroup({ id, list }) {
  const isGrid = () => list.classList.contains('grid');
  list.innerHTML = '';
  const shown = state.projects.filter((p) => inSide(p, id)).map((p) => sideOf(p, id));
  shown.forEach((p, i) => {
    const stack = [...new Set(p.techStack.map(norm))];
    const li = document.createElement('li');
    li.className = 'work';
    li.dataset.stack = stack.join('|');
    li.dataset.id = p.id;
    li.innerHTML = `<a href="${projectUrl(p, id)}" aria-label="${esc(short(p))}, ${esc(p.type)}, ${p.year}">
      <span class="n">${String(i + 1).padStart(2, '0')}</span>
      <span class="shot"><img src="${asset(p.image)}" alt="" loading="lazy" /></span>
      <span class="t">${esc(short(p))}</span>
      <span class="k">${esc(stack.slice(0, 3).join(', '))}</span>
      <span class="y">${p.year}</span>
      <span class="ar" aria-hidden="true">&rarr;</span>
    </a>`;
    const a = li.firstElementChild;
    if (p.video && canHover && !reduce) {
      const v = document.createElement('video');
      v.src = asset(p.video);
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = 'none';
      a.querySelector('.shot').appendChild(v);
      const play = () => {
        if (!isGrid()) return;
        a.classList.add('playing');
        v.play().catch(() => {});
      };
      const stop = () => {
        a.classList.remove('playing');
        v.pause();
      };
      hover(a, play, stop);
      a.addEventListener('focus', play);
      a.addEventListener('blur', stop);
    }
    if (canHover) {
      attachPeek(a, () => asset(p.image), { enabled: () => !isGrid() });
    }
    list.appendChild(li);
  });
}

function setView(v) {
  groups.forEach((g) => g.list.classList.toggle('grid', v === 'grid'));
  peek.classList.remove('on');
  document
    .querySelectorAll('.view button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
}

// choose a tool and show the projects that use it. clicking the same tool again clears it.
export function showTool(tool, { toggle = false } = {}) {
  state.active = toggle && state.active === tool ? null : tool;
  applyFilter(true);
  if (state.active) toWork();
}

// filtering shortens the page above the reader, so lenis has to be resynced before it glides up.
function toWork() {
  const work = $('work');
  const lenis = smooth.lenis;
  if (!lenis) return work.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  const gap = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  lenis.scrollTo(scrollY, { immediate: true });
  lenis.scrollTo(work.getBoundingClientRect().top + scrollY - gap, { duration: 1.1 });
}

export function initWork() {
  $('clear').addEventListener('click', () => {
    state.active = null;
    applyFilter(true);
  });
  document
    .querySelectorAll('.view button')
    .forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  setView(canHover && innerWidth > 900 ? 'list' : 'grid');
}
