import { $ } from './util.js';

export const peek = $('peek');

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
    }, 80);
  },
  { passive: true }
);

let hovering = 0;

export function attachPeek(el, src, { doc = false, enabled = () => true } = {}) {
  el.addEventListener('mouseenter', async () => {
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
  });
  el.addEventListener('mouseleave', () => {
    hovering++;
    peek.classList.remove('on');
  });
  el.addEventListener('mousemove', (e) => {
    peek.style.left = e.clientX + 'px';
    peek.style.top = e.clientY + 'px';
  });
}
