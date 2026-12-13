// hovering part of a hobby throws that part's cards under the cursor, piling up as the mouse moves.
// without a mouse (touch, keyboard, reduced motion) a click opens the same cards as a row.
import { esc } from '../shared/text.js';

const STEP = 64; // pixels of mouse travel between two cards
const MAX = 6; // cards on screen at once
const TILES = ['sig', 'fg', 'card'];

const shuffled = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function cardHtml(item, i) {
  if (item.image) {
    return `<img src="${esc(item.image)}" alt="${esc(item.label ?? '')}" loading="lazy" />`;
  }
  const note = item.note ? `<small>${esc(item.note)}</small>` : '';
  return `<span class="tile ${TILES[i % TILES.length]}"><span>${esc(item.label ?? '')}${note}</span></span>`;
}

// wraps each group's phrase inside the hobby's name in a button. a group whose phrase is not in
// the name takes the whole name, so a hobby never loses its cards.
export function hobbyHtml(h) {
  const groups = (h.groups ?? []).filter((g) => g.items?.length);
  const name = h.name ?? '';
  if (!groups.length) return esc(name);
  const found = groups
    .map((g, gi) => ({
      gi,
      at: name.toLowerCase().indexOf(String(g.phrase ?? '').toLowerCase()),
      g,
    }))
    .filter((x) => x.g.phrase && x.at >= 0)
    .sort((a, b) => a.at - b.at);
  const parts = found.length ? found : [{ gi: 0, at: 0, g: { phrase: name } }];
  let out = '';
  let pos = 0;
  for (const { gi, at, g } of parts) {
    if (at < pos) continue;
    const len = String(g.phrase).length;
    out += esc(name.slice(pos, at));
    out += `<button type="button" class="part" data-g="${gi}" aria-expanded="false">${esc(name.slice(at, at + len))}</button>`;
    pos = at + len;
  }
  out += esc(name.slice(pos));
  return `${out}<span class="strips">${groups.map((_, gi) => `<ul class="strip" data-g="${gi}"></ul>`).join('')}</span>`;
}

export function initTrail(hobbies, list) {
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = document.createElement('div');
  layer.className = 'trail';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  [...list.children].forEach((row, n) => {
    const groups = (hobbies[n]?.groups ?? []).filter((g) => g.items?.length);
    row.querySelectorAll('.part').forEach((btn) => {
      const items = groups[+btn.dataset.g].items;
      const strip = row.querySelector(`.strip[data-g="${btn.dataset.g}"]`);
      strip.innerHTML = items.map((it, i) => `<li class="card">${cardHtml(it, i)}</li>`).join('');
      btn.addEventListener('click', () => {
        const open = strip.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
      if (!canHover || still) return;

      let last = null;
      let count = 0;
      let order = [];
      const live = [];
      const drop = (el) => {
        el.classList.add('out');
        setTimeout(() => el.remove(), 350);
      };
      btn.addEventListener('pointerenter', (e) => {
        last = [e.clientX, e.clientY];
        order = shuffled(items);
        count = 0;
      });
      btn.addEventListener('pointermove', (e) => {
        if (!last || Math.hypot(e.clientX - last[0], e.clientY - last[1]) < STEP) return;
        last = [e.clientX, e.clientY];
        const el = document.createElement('div');
        el.className = 'trail-card';
        el.style.left = `${e.clientX}px`;
        el.style.top = `${e.clientY}px`;
        el.style.setProperty('--tilt', `${(Math.random() * 16 - 8).toFixed(1)}deg`);
        el.innerHTML = cardHtml(order[count % order.length], count);
        count++;
        layer.append(el);
        live.push(el);
        if (live.length > MAX) drop(live.shift());
      });
      btn.addEventListener('pointerleave', () => {
        live.splice(0).forEach(drop);
        last = null;
      });
    });
  });
}
