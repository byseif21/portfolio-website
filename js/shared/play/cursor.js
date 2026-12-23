import { spot } from './spot.js';

const REACTS = 'a, button, input, textarea, label, .part, .card';
const PILLS = '.pill, .ghost, .send, .mark';

export function initCursor() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(dot);

  const root = document.documentElement;
  const mouse = { x: 0, y: 0, big: false, face: null, road: false, pill: null };
  let x = 0;
  let y = 0;
  let size = 1;
  let running = false;
  let turn = 0;
  let lit = null;
  let tilt = 0.3;
  let spin = 1;
  let orbiting = false;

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

  // the button as a hole in the dot, so the far half of the orbit passes behind it.
  const hide = (box, pill, rem) => {
    const w = 0.8 * rem;
    const r =
      Math.min(
        parseFloat(getComputedStyle(pill).borderTopLeftRadius) || 0,
        box.width / 2,
        box.height / 2
      ) / size;
    const x0 = (box.left - x) / size + w / 2;
    const y0 = (box.top - y) / size + w / 2;
    const x1 = x0 + box.width / size;
    const y1 = y0 + box.height / size;
    const big = w * 4;
    return `path(evenodd, 'M ${-big} ${-big} H ${big} V ${big} H ${-big} Z M ${x0 + r} ${y0} H ${x1 - r} A ${r} ${r} 0 0 1 ${x1} ${y0 + r} V ${y1 - r} A ${r} ${r} 0 0 1 ${x1 - r} ${y1} H ${x0 + r} A ${r} ${r} 0 0 1 ${x0} ${y1 - r} V ${y0 + r} A ${r} ${r} 0 0 1 ${x0 + r} ${y0} Z')`;
  };

  const probe = document.createElement('i');
  probe.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.append(probe);
  const rgb = (v) => {
    probe.style.color = v;
    return getComputedStyle(probe)
      .color.match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number);
  };
  const apart = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]);
  // whichever of the two theme colours stands out more from the button's current colour.
  const opposite = (pill) => {
    const bg = getComputedStyle(pill)
      .backgroundColor.match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number);
    return apart(bg, rgb('var(--fg)')) > apart(bg, rgb('var(--sig)')) ? 'var(--fg)' : 'var(--sig)';
  };

  const look = (el) => {
    mouse.big = !!el?.closest(REACTS);
    mouse.face = el?.closest('.face-box[data-live]') ?? null;
    mouse.road = !!el?.closest('#road:not([hidden])');
    mouse.pill = el?.closest(PILLS) ?? null;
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
    const pill = mouse.pill?.isConnected ? mouse.pill : null;
    const car = mouse.road && !pill;
    if (spot.over && !car && spot.shown) {
      x = spot.x;
      y = spot.y;
    }
    if (car && !spot.over) spot.wake();
    spot.over = car;
    spot.px = mouse.x;
    spot.py = mouse.y;
    const onFace = !!mouse.face?.isConnected;
    const toCar = car;
    const box = pill && !onFace ? pill.getBoundingClientRect() : null;
    const name = !!box && pill.matches('.mark');
    let tx = mouse.x;
    let ty = mouse.y;
    let depth = 0;
    const rem = parseFloat(getComputedStyle(root).fontSize);
    if (box) {
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      if (!orbiting) {
        tilt = name ? (Math.random() - 0.5) * 0.3 : (Math.random() - 0.5) * Math.PI;
        spin = Math.random() < 0.5 ? 1 : -1;
        turn = Math.atan2(y - cy, x - cx);
      }
      turn += spin * ((Math.PI * 2) / (name ? 4.6 : 2.8)) * (steps / 60);
      if (!name) tilt += 0.35 * spin * (steps / 60);
      const sn = Math.abs(Math.sin(tilt));
      const cs = Math.abs(Math.cos(tilt));
      const reach = (box.width / 2) * cs + (box.height / 2) * sn + 1.3 * rem;
      const bow = name
        ? box.height / 2 + 0.7 * rem
        : Math.max(0.5 * ((box.width / 2) * sn + (box.height / 2) * cs), 0.5 * rem);
      const lx = reach * Math.cos(turn);
      const ly = bow * Math.sin(turn);
      tx = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt);
      ty = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
      depth = Math.sin(turn);
    } else if (onFace) [tx, ty] = moon(mouse.face);
    else if (toCar) [tx, ty] = [spot.x, spot.y];
    orbiting = !!box;
    const follow = ease(box ? 0.35 : onFace ? 0.4 : toCar ? 0.12 : 0.2);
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
    size +=
      ((box ? 1.4 + 0.25 * depth : onFace ? 0.8 : toCar ? 0.7 : mouse.big ? 3 : 1) - size) *
      ease(0.2);
    dot.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
    dot.style.background = box ? (name ? 'var(--sig)' : opposite(pill)) : '';
    if (lit && lit !== pill) lit.style.boxShadow = '';
    lit = box && !name ? pill : null;
    if (box && !name) {
      const ox = (x - box.left - box.width / 2) * 0.22;
      const oy = (y - box.top - box.height / 2) * 0.22;
      const mix = Math.round(50 + 18 * depth);
      pill.style.boxShadow = `${ox}px ${oy}px ${1.7 * rem}px ${0.12 * rem}px color-mix(in srgb, ${opposite(pill)} ${mix}%, transparent)`;
    }
    dot.classList.toggle('back', !!box && depth < 0);
    dot.style.clipPath = box && !name && depth < 0 ? hide(box, pill, rem) : '';
    dot.classList.toggle('big', mouse.big && !onFace && !toCar && !box);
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
    if (lit) lit.style.boxShadow = '';
    lit = null;
    mouse.road = false;
    spot.over = false;
    spot.arrived = false;
  });
}
