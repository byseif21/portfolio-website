import { $, reduce } from './util.js';

// each letter of the name rises out of its line.
export function splitName() {
  const nameEl = document.querySelector('.name');
  if (!nameEl || reduce) return;
  const sr = nameEl.querySelector('.sr');
  const lines = [...nameEl.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
  nameEl.querySelectorAll('br').forEach((b) => b.remove());
  let k = 0;
  lines.forEach((node) => {
    const frag = document.createDocumentFragment();
    const line = document.createElement('span');
    line.className = 'ln';
    line.setAttribute('aria-hidden', 'true');
    [...node.textContent.trim()].forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', k++);
      s.textContent = ch;
      line.appendChild(s);
    });
    frag.appendChild(line);
    node.replaceWith(frag);
  });
  const real = document.createElement('span');
  real.className = 'sr';
  real.textContent = 'Seif Soliman';
  sr ? nameEl.insertBefore(real, sr) : nameEl.appendChild(real);
  nameEl.classList.add('split');
}

const countTo = (el, ms) => {
  const to = +el.dataset.to;
  const t0 = performance.now();
  const step = (t) => {
    const p = Math.min((t - t0) / ms, 1);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + el.dataset.suffix;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

let counted = false;
function startCount(ms) {
  if (counted) return;
  counted = true;
  document.querySelectorAll('#figures dt').forEach((el) => countTo(el, ms));
}

// figures count up when they scroll into view, or with the photo intro when it is running.
export function countUp() {
  const dts = document.querySelectorAll('#figures dt');
  if (reduce) return;
  dts.forEach((d) => (d.textContent = '0' + d.dataset.suffix));
  if (document.querySelector('.face.intro')) return;
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        countTo(e.target, 1100);
      }),
    { threshold: 0.6 }
  );
  dts.forEach((d) => io.observe(d));
}

// sections, rows and headings reveal as they enter the screen.
export function initReveal() {
  if (reduce) return;
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('seen');
        io.unobserve(e.target);
      }),
    { rootMargin: '0px 0px -8% 0px' }
  );
  const watch = (root = document) =>
    root
      .querySelectorAll(
        '.head h2, .layer, .work, .xp details, .certs li, .review, .about-grid, .contact-row, .hello'
      )
      .forEach((el) => {
        if (el.dataset.rv) return;
        el.dataset.rv = '1';
        el.classList.add('rv');
        io.observe(el);
      });
  // content is rendered after the data loads, so watch again a moment later.
  watch();
  setTimeout(watch, 600);
  setTimeout(watch, 1800);
}

// the tool strip speeds up while you scroll.
export function initTicker() {
  const track = $('ticker');
  if (!track || reduce) return;
  let last = scrollY;
  let boost = 1;
  const tick = () => {
    const d = Math.abs(scrollY - last);
    last = scrollY;
    boost += (1 + Math.min(d / 6, 8) - boost) * 0.08;
    const a = track.getAnimations()[0];
    if (a && !a.pending) a.playbackRate = boost;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export async function introFace() {
  const face = document.querySelector('.face');
  const hi = document.querySelector('.hi');
  const figures = $('figures');
  if (!face) return;
  const show = () => face.classList.remove('intro');
  const live = () => face.closest('.face-box').setAttribute('data-live', '');
  const reveal = (ms = 1100) => {
    figures.classList.remove('intro');
    startCount(ms);
  };
  if (reduce || !face.animate) {
    show();
    live();
    return reveal();
  }
  setTimeout(() => {
    show();
    live();
    reveal();
  }, 14000);

  await new Promise((resolve) => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        resolve();
      },
      { threshold: 0.9 }
    );
    io.observe(face);
  });
  await document.fonts?.ready;
  for (let i = 0; i < 60 && !figures.children.length; i++) {
    await new Promise((r) => setTimeout(r, 50));
  }
  await new Promise((r) => setTimeout(r, 600));

  const foot = figures.parentElement;
  const f = face.getBoundingClientRect();
  const r = f.width / 2;
  const stats = [...figures.children].map((el) => {
    const box = el.getBoundingClientRect();
    return { el, cx: box.left + box.width / 2, cy: box.top + box.height / 2, hw: box.width / 2 };
  });
  // on phones the stats circle the photo where it sits, on wide screens they circle the middle of their own spot.
  const hub = matchMedia('(max-width: 900px)').matches
    ? { x: f.left + r, y: f.top + r }
    : {
        x: stats.reduce((n, s) => n + s.cx, 0) / stats.length,
        y: stats.reduce((n, s) => n + s.cy, 0) / stats.length,
      };
  const small = 0.55;
  const dx = hub.x - (f.left + r);
  const dy = hub.y - (f.top + r);
  const out = Math.max(0, Math.min(f.width * 1.3, f.left - 8));

  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const room = innerWidth - hub.x - 28 - Math.max(...stats.map((s) => s.hw)) * 0.5;
  const R = Math.max(80, Math.min(room, 9.5 * rem));
  const EMERGE = 600;
  const ORBIT = 3500;
  const BREAK = 800;
  const HUB = ORBIT + BREAK;
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
  const ease = (v) => 1 - Math.pow(1 - v, 3);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'links');
  svg.setAttribute('aria-hidden', 'true');
  foot.append(svg);
  const base = svg.getBoundingClientRect();
  const hx = hub.x - base.left;
  const hy = hub.y - base.top;
  const FLAT = 0.34;
  const lanes = [
    { radius: R * 0.6, speed: 2.5, tilt: -0.45 },
    { radius: R, speed: 1.5, tilt: 0.5 },
  ];
  lanes.forEach(({ radius, tilt }) => {
    const ring = document.createElementNS(svg.namespaceURI, 'ellipse');
    ring.setAttribute('class', 'ring');
    ring.setAttribute('cx', hx);
    ring.setAttribute('cy', hy);
    ring.setAttribute('rx', radius);
    ring.setAttribute('ry', radius * FLAT);
    ring.setAttribute('transform', `rotate(${(tilt * 180) / Math.PI} ${hx} ${hy})`);
    svg.append(ring);
    ring.animate(
      [
        { opacity: 0, offset: 0 },
        { opacity: 1, offset: (EMERGE + 600) / HUB },
        { opacity: 1, offset: ORBIT / HUB },
        { opacity: 0, offset: 1 },
      ],
      { duration: HUB, fill: 'both' }
    );
  });
  const orbits = stats.map((_, i) => {
    const outer = i % 2;
    return { ...lanes[outer], start: (i >> 1) * Math.PI + outer * (Math.PI / 2) + 0.3 };
  });
  // A tilted ring seen from the side. depth is 1 on the near side and -1 behind the photo.
  const place = (o, t) => {
    const a = o.start + (o.speed * t) / 1000;
    const lx = o.radius * Math.cos(a);
    const ly = o.radius * FLAT * Math.sin(a);
    return [
      hub.x + lx * Math.cos(o.tilt) - ly * Math.sin(o.tilt),
      hub.y + lx * Math.sin(o.tilt) + ly * Math.cos(o.tilt),
      Math.sin(a),
    ];
  };
  const dim = (depth) => 0.62 + 0.38 * ((depth + 1) / 2);
  const faceBox = face.closest('.face-box');
  faceBox.style.zIndex = 2;

  const planet = 0.5;
  stats.forEach((s) => s.el.classList.add('planet'));
  const t0 = performance.now();
  const frame = (now) => {
    const t = now - t0;
    const breaking = t >= ORBIT;
    if (breaking) stats.forEach((s) => s.el.classList.remove('planet'));
    stats.forEach((s, i) => {
      const o = orbits[i];
      const lift = ease(clamp01((t - EMERGE - i * 140) / 900));
      let x;
      let y;
      let k;
      if (!breaking) {
        const [ox, oy, depth] = place(o, t);
        x = hub.x + (ox - hub.x) * lift;
        y = hub.y + (oy - hub.y) * lift;
        k = planet * lift * (1 + 0.22 * depth);
        s.el.style.opacity = dim(depth);
        s.el.style.zIndex = depth < 0 ? 1 : 3;
      } else {
        const u = clamp01((t - ORBIT) / BREAK);
        const [px, py, pd] = place(o, ORBIT);
        const [qx, qy] = place(o, ORBIT - 16);
        const start = planet * (1 + 0.22 * pd);
        s.el.style.opacity = dim(pd) + (1 - dim(pd)) * ease(u);
        s.el.style.zIndex = pd < 0 && u < 0.4 ? 1 : 3;
        const h0 = 2 * u ** 3 - 3 * u ** 2 + 1;
        const h1 = u ** 3 - 2 * u ** 2 + u;
        const h2 = -2 * u ** 3 + 3 * u ** 2;
        const pull = (BREAK * 1.1) / 16;
        x = h0 * px + h1 * (px - qx) * pull + h2 * s.cx;
        y = h0 * py + h1 * (py - qy) * pull + h2 * s.cy;
        k = start + (1 - start) * ease(u);
      }
      s.el.style.transform = `translate(${x - s.cx}px, ${y - s.cy}px) scale(${k})`;
    });
    if (t < HUB) requestAnimationFrame(frame);
    else {
      stats.forEach((s) => {
        s.el.style.transform = '';
        s.el.style.opacity = '';
        s.el.style.zIndex = '';
      });
      faceBox.style.zIndex = '';
      svg.remove();
    }
  };

  const deg = (px) => ((px / r) * 180) / Math.PI;
  const total = -deg(dx);
  const upright = Math.round(total / 360) * 360;
  const roll = -deg(dx + out) + (upright - total);
  const at = (x, y, a = 0, k = 1) => `translate(${x}px, ${y}px) rotate(${a}deg) scale(${k})`;
  const span = HUB + 3850;
  const step = (ms, transform, easing) => ({ offset: ms / span, opacity: 1, transform, easing });

  show();
  frame(t0);
  figures.classList.remove('intro');
  setTimeout(() => startCount(ORBIT - 900), EMERGE + 100);
  const run = face.animate(
    [
      { offset: 0, opacity: 0, transform: at(dx, dy, 0, 0.3), easing: 'ease-out' },
      step(400, at(dx, dy, 0, small)),
      step(HUB, at(dx, dy, 0, small), 'cubic-bezier(0.5, 0, 1, 0.7)'),
      step(HUB + 650, at(dx, 0), 'ease-out'),
      step(HUB + 1000, at(dx, -r * 0.45), 'ease-in'),
      step(HUB + 1350, at(dx, 0), 'ease-in-out'),
      step(HUB + 2850, at(-out, 0, roll), 'ease-out'),
      step(HUB + 3850, at(0, 0, upright)),
    ],
    { duration: span }
  );
  await run.finished.catch(() => {});
  svg.remove();
  live();
  hi?.classList.add('on');
}
