import { $ } from './util.js';

export const peek = $('peek');

let idle;
addEventListener(
  'scroll',
  () => {
    document.documentElement.classList.add('scrolling');
    clearTimeout(idle);
    idle = setTimeout(() => document.documentElement.classList.remove('scrolling'), 150);
  },
  { passive: true }
);

export function attachPeek(el, src, { doc = false, enabled = () => true } = {}) {
  el.addEventListener('mouseenter', () => {
    if (!enabled()) return;
    peek.classList.toggle('doc', doc);
    peek.hidden = false;
    peek.src = src();
    requestAnimationFrame(() => peek.classList.add('on'));
  });
  el.addEventListener('mouseleave', () => peek.classList.remove('on'));
  el.addEventListener('mousemove', (e) => {
    peek.style.left = e.clientX + 'px';
    peek.style.top = e.clientY + 'px';
  });
}
