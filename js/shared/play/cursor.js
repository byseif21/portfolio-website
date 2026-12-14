import { spot } from './spot.js';

const REACTS = 'a, button, input, textarea, label, .part, .card';

export function initCursor() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(dot);

  const mouse = { x: 0, y: 0, big: false, face: null, road: false };
  let x = 0;
  let y = 0;
  let size = 1;
  let running = false;

  const moon = (box) => {
    const b = box.getBoundingClientRect();
    const m = new DOMMatrixReadOnly(getComputedStyle(box, '::after').transform);
    const turn = Math.atan2(m.b, m.a);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const radius = b.width / 2 + 0.9 * rem;
    return [
      b.left + b.width / 2 + Math.sin(turn) * radius,
      b.top + b.height / 2 - Math.cos(turn) * radius,
    ];
  };

  const look = (el) => {
    mouse.big = !!el?.closest(REACTS);
    mouse.face = el?.closest('.face-box[data-live]') ?? null;
    mouse.road = !!el?.closest('#road:not([hidden])');
  };

  let last = 0;
  let stale = false;
  let docked = false;
  const frame = (now) => {
    const steps = Math.min((now - last) / 16.67, 3);
    last = now;
    const ease = (k) => 1 - Math.pow(1 - k, steps);
    if (stale) {
      stale = false;
      look(document.elementFromPoint(mouse.x, mouse.y));
    }
    if (spot.over && !mouse.road && spot.shown) {
      x = spot.x;
      y = spot.y;
    }
    if (mouse.road && !spot.over) spot.wake();
    spot.over = mouse.road;
    spot.px = mouse.x;
    spot.py = mouse.y;
    const onFace = !!mouse.face?.isConnected;
    const toCar = mouse.road;
    const [tx, ty] = onFace ? moon(mouse.face) : toCar ? [spot.x, spot.y] : [mouse.x, mouse.y];
    const follow = ease(onFace ? 0.4 : toCar ? 0.12 : 0.2);
    const gap = Math.hypot(tx - x, ty - y);
    if (!(onFace || toCar)) docked = false;
    else if (gap < 14) docked = true;
    if (docked) {
      x = tx;
      y = ty;
    } else {
      x += (tx - x) * follow;
      y += (ty - y) * follow;
    }
    size += ((onFace ? 0.8 : toCar ? 0.7 : mouse.big ? 3 : 1) - size) * ease(0.2);
    dot.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
    dot.classList.toggle('big', mouse.big && !onFace && !toCar);
    dot.classList.toggle('docked', docked);
    spot.arrived = toCar && docked;
    running = dot.classList.contains('on');
    if (running) requestAnimationFrame(frame);
  };

  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    look(e.target);
    if (!dot.classList.contains('on')) {
      x = mouse.x;
      y = mouse.y;
      dot.classList.add('on');
    }
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  });
  addEventListener(
    'scroll',
    () => {
      stale = true;
    },
    { passive: true }
  );
  document.documentElement.addEventListener('pointerleave', () => {
    dot.classList.remove('on');
    mouse.road = false;
    spot.over = false;
    spot.arrived = false;
  });
}
