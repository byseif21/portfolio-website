import { $ } from './util.js';

export const peek = $('peek');

const hooks = new Map();
let current = null;
let px = -1;
let py = -1;

function point(x, y) {
  px = x;
  py = y;
  peek.style.left = x + 'px';
  peek.style.top = y + 'px';
}

function setCurrent(el) {
  if (el === current) return;
  if (current) {
    current.classList.remove('hot');
    hooks.get(current).forEach(([, out]) => out());
  }
  current = el;
  if (el) {
    el.classList.add('hot');
    hooks.get(el).forEach(([over]) => over());
  }
}

// chrome updates hover late after a smooth scroll, so the row under the pointer is found here.
function resync() {
  if (px < 0) return;
  const hit = document.elementFromPoint(px, py)?.closest('.work a, .cert');
  setCurrent(hooks.has(hit) ? hit : null);
}

export function hover(el, over, out) {
  if (!hooks.has(el)) {
    hooks.set(el, []);
    el.addEventListener('mouseenter', (e) => {
      point(e.clientX, e.clientY);
      setCurrent(el);
    });
    el.addEventListener('mouseleave', () => {
      if (current === el) setCurrent(null);
    });
  }
  hooks.get(el).push([over, out]);
}

addEventListener('mousemove', (e) => point(e.clientX, e.clientY), { passive: true });
document.documentElement.addEventListener('mouseleave', () => (px = py = -1));

const FAST = 1.1;
const SLOW = 0.45;
let idle;
let last = scrollY;
let at = performance.now();
let speed = 0;
addEventListener(
  'scroll',
  (e) => {
    const now = e.timeStamp || performance.now();
    const v = Math.abs(scrollY - last) / Math.max(now - at, 1);
    last = scrollY;
    at = now;
    speed = speed * 0.6 + v * 0.4;
    const root = document.documentElement;
    if (speed > FAST) root.classList.add('scrolling');
    else if (speed < SLOW) root.classList.remove('scrolling');
    clearTimeout(idle);
    idle = setTimeout(() => {
      speed = 0;
      root.classList.remove('scrolling');
      resync();
    }, 80);
  },
  { passive: true }
);

let hovering = 0;

export function attachPeek(el, src, { doc = false, enabled = () => true } = {}) {
  hover(
    el,
    async () => {
      if (!enabled()) return;
      const mine = ++hovering;
      const url = src();
      if (peek.getAttribute('src') !== url) {
        peek.classList.remove('on');
        peek.src = url;
      }
      await peek.decode().catch(() => {});
      if (mine !== hovering) return;
      peek.classList.toggle('doc', doc);
      peek.hidden = false;
      requestAnimationFrame(() => {
        if (mine === hovering) peek.classList.add('on');
      });
    },
    () => {
      hovering++;
      peek.classList.remove('on');
    }
  );
}
