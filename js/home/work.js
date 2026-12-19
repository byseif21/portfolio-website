import { $, asset, canHover, esc, reduce, short } from './util.js';
import { state } from './state.js';
import { attachPeek, peek } from './peek.js';
import { smooth } from '../shared/smooth.js';

const list = $('works');

export function applyFilter(animate = false) {
  let shown = 0;
  const used = new Set();
  const items = [...list.querySelectorAll('.work')];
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
    }
  });
  document.querySelectorAll('.node').forEach((b) => {
    const on = b.dataset.tool === state.active;
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('dim', !!state.active && !used.has(b.dataset.tool));
  });
  $('count').textContent = state.active
    ? `${shown} of ${state.projects.length} projects use ${state.active}.`
    : `${state.projects.length} projects. Choose a tool above to narrow them down.`;
  $('clear').hidden = !state.active;
}

export function renderWork() {
  list.innerHTML = '';
  state.projects.forEach((p, i) => {
    const li = document.createElement('li');
    li.className = 'work';
    li.dataset.stack = p.stack.join('|');
    li.innerHTML = `<a href="/project?id=${p.id}" aria-label="${esc(short(p))}, ${esc(p.type)}, ${p.year}">
      <span class="n">${String(i + 1).padStart(2, '0')}</span>
      <span class="shot"><img src="${asset(p.image)}" alt="" loading="lazy" /></span>
      <span class="t">${esc(short(p))}</span>
      <span class="k">${esc(p.stack.slice(0, 3).join(', '))}</span>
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
        if (!list.classList.contains('grid')) return;
        a.classList.add('playing');
        v.play().catch(() => {});
      };
      const stop = () => {
        a.classList.remove('playing');
        v.pause();
      };
      a.addEventListener('mouseenter', play);
      a.addEventListener('mouseleave', stop);
      a.addEventListener('focus', play);
      a.addEventListener('blur', stop);
    }
    if (canHover) {
      attachPeek(a, () => asset(p.image), { enabled: () => !list.classList.contains('grid') });
    }
    list.appendChild(li);
  });
}

function setView(v) {
  list.classList.toggle('grid', v === 'grid');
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
