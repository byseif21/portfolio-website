// hovering a hobby throws its cards under the cursor, piling up as the mouse moves.
// without a mouse (touch, keyboard, reduced motion) the same cards open as a row under the hobby.
import { esc } from '../shared/text.js';

const STEP = 64; // pixels of mouse travel between two cards
const MAX = 6; // cards on screen at once
const TILES = ['sig', 'fg', 'card'];

function cardHtml(item, i) {
  if (item.image) {
    return `<img src="${esc(item.image)}" alt="${esc(item.label ?? '')}" loading="lazy" />`;
  }
  return `<span class="tile ${TILES[i % TILES.length]}">${esc(item.label ?? '')}</span>`;
}

export function initTrail(hobbies, list) {
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = document.createElement('div');
  layer.className = 'trail';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  const rows = [...list.querySelectorAll('li')];
  rows.forEach((row, n) => {
    const items = hobbies[n]?.items ?? [];
    if (!items.length) return;
    const btn = row.querySelector('button');
    const strip = row.querySelector('.strip');
    strip.innerHTML = items.map((it, i) => `<li class="card">${cardHtml(it, i)}</li>`).join('');
    btn.addEventListener('click', () => {
      const open = row.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    if (!canHover || still) return;

    let last = null;
    let count = 0;
    const live = [];
    const drop = (el) => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 350);
    };
    const clear = () => {
      live.splice(0).forEach(drop);
      last = null;
    };
    row.addEventListener('pointerenter', (e) => {
      last = [e.clientX, e.clientY];
    });
    row.addEventListener('pointermove', (e) => {
      if (!last || Math.hypot(e.clientX - last[0], e.clientY - last[1]) < STEP) return;
      last = [e.clientX, e.clientY];
      const el = document.createElement('div');
      el.className = 'trail-card';
      el.style.left = `${e.clientX}px`;
      el.style.top = `${e.clientY}px`;
      el.style.setProperty('--tilt', `${(Math.random() * 16 - 8).toFixed(1)}deg`);
      el.innerHTML = cardHtml(items[count % items.length], count);
      count++;
      layer.append(el);
      live.push(el);
      if (live.length > MAX) drop(live.shift());
    });
    row.addEventListener('pointerleave', clear);
  });
}
