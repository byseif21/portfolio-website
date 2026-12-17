// hovering part of a hobby throws that part's cards under the cursor, piling up as the mouse moves.
// without a mouse (touch, keyboard, reduced motion) a click opens the same cards as a row.
import { esc } from '../shared/text.js';
import { createClipPlayer } from './clip.js';

const STEP = 64; // pixels of mouse travel between two cards
const MAX = 6; // cards on screen at once
const HOLD = 520; // milliseconds a resting mouse waits before the next card
const TILES = ['sig', 'fg', 'card'];
const clip = createClipPlayer();
document.addEventListener('visibilitychange', () => document.hidden && clip.stop());

const SHAPES = { square: ' sq', poster: ' po' };
const shapeOf = (item) => SHAPES[item.shape] ?? '';

const shuffled = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function cardHtml(item, i, quiet = false) {
  const note = item.note && !quiet ? `<small>${esc(item.note)}</small>` : '';
  const text = `<span>${esc(item.label ?? '')}${note}</span>`;
  if (item.image) {
    const url = esc(item.image).replace(/[\'()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);
    return `<span class="tile photo" style="background-image:url(&quot;${url}&quot;)">${text}</span>`;
  }
  return `<span class="tile ${TILES[i % TILES.length]}">${text}</span>`;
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

// once the road is behind the visitor, every card photo is fetched a few at a time, so hovering
// finds them already in the cache.
function preloadPhotos(hobbies) {
  if (navigator.connection?.saveData) return;
  const queue = [
    ...new Set(
      hobbies.flatMap((h) => (h.groups ?? []).flatMap((g) => g.items ?? []).map((it) => it.image))
    ),
  ].filter(Boolean);
  const next = () => {
    const src = queue.shift();
    if (!src) return;
    const img = new Image();
    img.onload = img.onerror = next;
    img.src = src;
  };
  const start = () => {
    observer.disconnect();
    for (let i = 0; i < 3; i++) next();
  };
  const observer = new IntersectionObserver(
    (entries) => {
      if (
        entries.some((e) =>
          e.target.id === 'road' ? e.boundingClientRect.bottom < 0 : e.isIntersecting
        )
      )
        start();
    },
    { rootMargin: '600px 0px' }
  );
  ['road', 'hobbies-box'].forEach(
    (id) => document.getElementById(id) && observer.observe(document.getElementById(id))
  );
}

export function initTrail(hobbies, list) {
  preloadPhotos(hobbies);
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = document.createElement('div');
  layer.className = 'trail';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  [...list.children].forEach((row, n) => {
    const groups = (hobbies[n]?.groups ?? []).filter((g) => g.items?.length);
    row.querySelectorAll('.part').forEach((btn) => {
      const group = groups[+btn.dataset.g];
      const items = group.items;
      const strip = row.querySelector(`.strip[data-g="${btn.dataset.g}"]`);
      // the opened row sorts the cards into sections. hover ignores them and mixes everything.
      const cards = items.map((it, i) => ({ it, i }));
      const titles = [...new Set(items.map((it) => it.section || group.title || ''))];
      strip.innerHTML = titles
        .map((title) => {
          const own = cards.filter(({ it }) => (it.section || group.title || '') === title);
          const head =
            title && (titles.length > 1 || title === group.title)
              ? `<li class="strip-head">${esc(title)}</li>`
              : '';
          return (
            head +
            own
              .map(({ it, i }) => {
                // the heading already says "Arabic bands", so the same caption is dropped here.
                const quiet = !!it.note && title.toLowerCase().startsWith(it.note.toLowerCase());
                const html = cardHtml(it, i, quiet);
                return it.audio
                  ? `<li class="card${shapeOf(it)}"><button type="button" class="play" data-i="${i}" aria-label="Play ${esc(it.label ?? '')}">${html}</button></li>`
                  : `<li class="card${shapeOf(it)}">${html}</li>`;
              })
              .join('')
          );
        })
        .join('');
      // free-licence photos have to be credited, so the opened row lists them under the cards.
      const credits = items.filter((it) => it.image && it.credit);
      if (credits.length) {
        const links = credits.map((it) =>
          it.creditUrl
            ? `<a href="${esc(it.creditUrl)}" target="_blank" rel="noopener">${esc(it.label)}</a> (${esc(it.credit)})`
            : `${esc(it.label)} (${esc(it.credit)})`
        );
        strip.insertAdjacentHTML(
          'beforeend',
          `<li class="strip-credit">Photos: ${links.join(', ')}.</li>`
        );
      }
      strip.addEventListener('click', async (e) => {
        const b = e.target.closest('.play');
        if (!b) return;
        const it = items[+b.dataset.i];
        if (clip.current() === it) {
          clip.stop();
          return;
        }
        const off = () => b.classList.remove('playing');
        document
          .querySelectorAll('.card .play.playing')
          .forEach((x) => x.classList.remove('playing'));
        if (await clip.play(it, off)) b.classList.add('playing');
      });
      btn.addEventListener('click', () => {
        const open = strip.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
      if (!canHover || still) return;

      let last = null;
      let ptr = null;
      let at = 0;
      let count = 0;
      let order = [];
      let timer = 0;
      let clipAt = 0;
      const live = [];
      const hasAudio = items.some((it) => it.audio);
      const drop = (el) => {
        el.classList.add('out');
        setTimeout(() => el.remove(), 350);
      };
      const spawn = (x, y) => {
        const el = document.createElement('div');
        el.className = 'trail-card';
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.setProperty('--tilt', `${(Math.random() * 16 - 8).toFixed(1)}deg`);
        const item = order[count % order.length];
        if (shapeOf(item)) el.classList.add(shapeOf(item).trim());
        el.innerHTML = cardHtml(item, count);
        count++;
        layer.append(el);
        // A track starts playing with its card, unless another one has only just started.
        if (item.audio && (!clip.playing() || performance.now() - clipAt > 1500)) {
          clip
            .play(item, () => el.classList.remove('playing'))
            .then((ok) => {
              if (!ok) return;
              clipAt = performance.now();
              el.classList.add('playing');
            });
        }
        live.push(el);
        if (live.length > MAX) drop(live.shift());
        last = [x, y];
        at = performance.now();
      };
      const halt = () => {
        if (hasAudio) clip.stop();
        clearInterval(timer);
        live.splice(0).forEach(drop);
        last = null;
        ptr = null;
      };
      const isOpen = () => strip.classList.contains('open');
      btn.addEventListener('pointerenter', (e) => {
        if (isOpen()) return;
        order = shuffled(items);
        count = 0;
        ptr = [e.clientX, e.clientY];
        spawn(...ptr);
        // keep dealing cards while the mouse rests, so it never needs to move.
        timer = setInterval(() => {
          if (performance.now() - at < HOLD || (hasAudio && clip.playing())) return;
          const jitter = () => (Math.random() - 0.5) * 60;
          spawn(ptr[0] + jitter(), ptr[1] + jitter());
        }, 150);
      });
      btn.addEventListener('pointermove', (e) => {
        ptr = [e.clientX, e.clientY];
        if (last && Math.hypot(ptr[0] - last[0], ptr[1] - last[1]) >= STEP) spawn(...ptr);
      });
      btn.addEventListener('click', () => isOpen() && halt());
      if (hasAudio) {
        // browsers only allow sound after a click, so a click on the words starts the next track.
        btn.addEventListener('click', () => {
          if (isOpen() || clip.playing() || !ptr) return;
          spawn(ptr[0], ptr[1]);
        });
      }
      btn.addEventListener('pointerleave', halt);
    });
  });
}
