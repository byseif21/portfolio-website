// A pseudo-3D road that scrolling drives. roles and projects stand beside it as signs,
// placed by their dates. scrolling down drives forward in time, scrolling up rewinds.
import { nowT, parsePeriod, toYear, label } from '../shared/dates.js';
import { asset, esc, short } from '../shared/text.js';
import { createCar } from './car.js';
import { spot } from '../shared/play/spot.js';
import { smooth } from '../shared/smooth.js';

const SEG = 200; // length of one road segment
const ROAD = 2000; // half the road width
const CAM_H = 1000;
const DEPTH = 1 / Math.tan((100 / 2) * (Math.PI / 180));
const DRAW = 150; // segments drawn ahead of the camera
const MIN_GAP = 70; // segments between two signs
const LEAD = 60; // empty road before the first sign
const TAIL = 220;
const T0 = 2019;
const T_SQUEEZE = 2024.75; // before this the quiet years are squeezed
const SQUEEZE = 0.12; // share of the road the squeezed years get
const LENGTH = 2600;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b) => {
  const rgb = (c) =>
    /^#[0-9a-f]{6}$/i.test(c) && [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const x = rgb(a);
  const y = rgb(b);
  return x && y ? `rgb(${x.map((v, i) => Math.round((v + y[i]) / 2)).join(',')})` : a;
};

const BEND = 70;
const SIGHT = 25;
const curveAt = (i) => 2.6 * Math.sin(i / BEND);
const hillAt = (i) => 1500 * Math.sin(i / 85) + 700 * Math.sin(i / 33 + 2);

function distanceOf(t, now) {
  if (t <= T_SQUEEZE) return LEAD + (SQUEEZE * LENGTH * Math.max(0, t - T0)) / (T_SQUEEZE - T0);
  return (
    LEAD +
    SQUEEZE * LENGTH +
    ((1 - SQUEEZE) * LENGTH * (t - T_SQUEEZE)) / Math.max(0.1, now - T_SQUEEZE)
  );
}

function periodText(p) {
  const from = label(p.start);
  const to = p.end === 'present' ? 'Present' : label(p.end);
  return !to || to === from ? from : `${from} – ${to}`;
}

function buildItems(roles, projects) {
  const now = nowT();
  const list = [
    ...roles.flatMap((r) => {
      const span = parsePeriod(r.period);
      if (!span) return [];
      return [
        {
          kind: 'role',
          t: span[0],
          end: span[1],
          title: r.role,
          sub: [r.organization, r.location].filter(Boolean).join(' · '),
          period: r.period,
        },
      ];
    }),
    ...projects.flatMap((p) => {
      const a = toYear(p.start);
      if (a === null) return [];
      return [
        {
          kind: 'project',
          t: a,
          title: short(p),
          sub: p.madeFor || '',
          period: periodText(p),
          id: p.id,
          image: p.image,
          kind2: [p.type, p.role].filter(Boolean).join(' · '),
          about: p.description || '',
          tech: (p.techStack || []).slice(0, 4),
        },
      ];
    }),
  ].sort((a, b) => a.t - b.t || (a.kind === 'role' ? -1 : 1));

  let last = -Infinity;
  list.forEach((it, i) => {
    it.seg = Math.round(Math.max(distanceOf(it.t, now), last + MIN_GAP));
    it.side = i % 2 ? 1 : -1;
    last = it.seg;
  });
  const end = {
    kind: 'end',
    t: now,
    end: now,
    title: 'Today',
    sub: 'The road continues',
    period: '',
  };
  end.seg = last + MIN_GAP + 40;
  list.push(end);
  return list;
}

function cardHtml(it) {
  if (it.kind === 'project') {
    return `${it.image ? `<div class="pic"><img src="${esc(asset(it.image))}" alt="" /></div>` : ''}
      <h3>${esc(it.title)}</h3>
      ${it.kind2 ? `<p class="what">${esc(it.kind2)}</p>` : ''}
      ${it.about ? `<p class="sum">${esc(it.about)}</p>` : ''}
      ${it.tech.length ? `<ul class="tags">${it.tech.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <div class="row">
        <p class="when">${esc(it.period)}${it.sub ? ` · ${esc(it.sub)}` : ''}</p>
        <a class="pill" href="/project?id=${encodeURIComponent(it.id)}">Open project</a>
      </div>`;
  }
  if (it.kind === 'end') {
    return `<h3>${esc(it.title)}</h3><p>${esc(it.sub)}</p>
      <a class="pill" href="/#contact">Say hello</a>`;
  }
  return `<h3>${esc(it.title)}</h3>
    <p>${esc(it.sub)}</p>
    <p class="when">${esc(it.period)}</p>`;
}

export function initRoad({ roles, projects }) {
  const root = $('road');
  const cv = $('road-canvas');
  const ctx = cv?.getContext('2d');
  if (!root || !ctx) return;
  // phones and reduced motion get the plain list instead.
  if (matchMedia('(prefers-reduced-motion: reduce), (max-width: 800px)').matches) return;

  const items = buildItems(roles, projects);
  if (items.length < 2) return;
  const total = items[items.length - 1].seg + TAIL;
  const endPos = (total - DRAW * 0.4) * SEG;
  const now = nowT();

  // dates along the road, so the readout matches the signs.
  const anchors = [
    { seg: 0, t: T0 },
    ...items.map((it) => ({ seg: it.seg, t: it.t })),
    { seg: total, t: now },
  ];
  function dateAt(seg) {
    for (let i = 1; i < anchors.length; i++) {
      if (seg <= anchors[i].seg) {
        const a = anchors[i - 1];
        const b = anchors[i];
        return lerp(a.t, b.t, b.seg === a.seg ? 1 : clamp((seg - a.seg) / (b.seg - a.seg), 0, 1));
      }
    }
    return now;
  }

  const segs = Array.from({ length: total + DRAW + 10 }, (_, i) => ({
    i,
    y: hillAt(i),
    curve: curveAt(i),
    p1: {},
    p2: {},
    clip: 0,
  }));
  const signs = new Map(items.map((it) => [it.seg, it]));

  root.hidden = false;
  const track = $('road-track');
  const stage = $('road-stage');
  createCar(stage);

  let heading = 1;
  const face = (d) => d && (heading = Math.sign(d));
  addEventListener('wheel', (e) => face(e.deltaY), { passive: true });
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) face(-1);
    if (['ArrowDown', 'PageDown', 'End', ' '].includes(e.key)) face(1);
  });
  let touchY = 0;
  addEventListener('touchstart', (e) => (touchY = e.touches[0].clientY), { passive: true });
  addEventListener('touchmove', (e) => face(touchY - e.touches[0].clientY), { passive: true });
  root.querySelector('.road-skip').addEventListener('click', (e) => {
    if (heading > 0) return;
    e.preventDefault();
    const above = document.querySelector('.cv-facts');
    scrollTo({ top: above.getBoundingClientRect().top + scrollY - 90 });
  });
  const dateEl = $('road-date');
  $('road-roles').innerHTML = roles.map((r) => `<li>${esc(r.role)}</li>`).join('');
  const roleEls = [...root.querySelectorAll('.road-roles li')];
  const cardEl = $('road-card');
  const thumb = $('road-thumb');
  const hint = $('road-hint');
  track.style.setProperty('--len', clamp(total / 3.4, 760, 1400));

  const stops = $('road-stops');
  stops.innerHTML = items
    .map(
      (it, i) =>
        `<li><button type="button" data-i="${i}" class="${it.kind}" style="top:${((it.seg / total) * 100).toFixed(2)}%" aria-label="${esc(it.title)}${it.period ? ', ' + esc(it.period) : ''}"><span>${esc(it.title)}</span></button></li>`
    )
    .join('');
  const topFor = (it) => {
    const frac = clamp(((it.seg - SIGHT) * SEG) / endPos, 0, 1);
    return track.getBoundingClientRect().top + scrollY + frac * (track.offsetHeight - innerHeight);
  };
  stops.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    scrollTo({ top: topFor(items[+b.dataset.i]) });
  });

  // A light assist: stop close to a project and the page eases the last bit so it sits right.
  let settle = 0;
  const snap = () => {
    if (!visible) return;
    const box = track.getBoundingClientRect();
    if (box.top > 0 || box.bottom < innerHeight) return;
    const reach = Math.max(56, innerHeight * 0.05);
    let to = null;
    let best = reach;
    items.forEach((it) => {
      const at = topFor(it);
      const gap = Math.abs(at - scrollY);
      if (gap < best) {
        best = gap;
        to = at;
      }
    });
    if (to === null || best < 6) return;
    const ease = (v) => 1 - Math.pow(1 - v, 3);
    const duration = 0.5 + best / 400;
    if (smooth.lenis) smooth.lenis.scrollTo(to, { duration, easing: ease });
    else scrollTo({ top: to, behavior: 'smooth' });
  };

  // colours come from the page tokens so both themes work.
  let colors = {};
  const readColors = () => {
    const s = getComputedStyle(root);
    const get = (n) => s.getPropertyValue(n).trim();
    colors = {
      bg: get('--bg'),
      fg: get('--fg'),
      sig: get('--sig'),
      onSig: get('--on-sig'),
      card: get('--card'),
      rule: get('--rule'),
      road: get('--road'),
      line: get('--road-line'),
    };
    const theme = document.documentElement.dataset.theme;
    colors.dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    colors.mid = mix(colors.bg, colors.card);
    dirty = true;
    wake();
  };
  new MutationObserver(readColors).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readColors);

  let W = 0;
  let H = 0;
  let HZ = 0;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = stage.clientWidth;
    H = stage.clientHeight;
    HZ = H * 0.42;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
  }

  const poly = (x1, y1, x2, y2, x3, y3, x4, y4, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();
  };

  function project(p, camX, camY, camZ) {
    const z = p.z - camZ;
    p.cz = z;
    p.scale = DEPTH / Math.max(z, 1);
    p.x = Math.round(W / 2 + p.scale * (p.wx - camX) * (W / 2));
    p.y = Math.round(HZ - p.scale * (p.wy - camY) * (H / 2));
    p.w = Math.round(p.scale * ROAD * (W / 2));
  }

  function hills(amp, freq, shift, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, HZ + 2);
    for (let x = 0; x <= W + 12; x += 12) {
      const k = x / W;
      const y =
        HZ -
        amp *
          (0.55 + 0.3 * Math.sin(k * freq + shift) + 0.15 * Math.sin(k * freq * 2.3 - shift * 1.4));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, HZ + 2);
    ctx.closePath();
    ctx.fill();
  }

  function fitText(text, maxW, size, font) {
    ctx.font = `800 ${size}px ${font}`;
    const w = ctx.measureText(text).width;
    if (w > maxW) ctx.font = `800 ${(size * maxW) / w}px ${font}`;
  }

  function drawSign(it, s) {
    const p = s.p1;
    if (p.cz < SEG * 1.2) return;
    const roadPx = p.w;
    const clipY = s.clip;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, clipY > 0 ? clipY : H);
    ctx.clip();
    const font = 'Archivo, system-ui, sans-serif';
    ctx.fontStretch = 'extra-condensed';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (it.kind === 'project') {
      const bw = roadPx * 1.05;
      const bh = bw * 0.46;
      const px = p.x + it.side * roadPx * 1.5;
      const pole = bw * 0.55;
      ctx.fillStyle = colors.fg;
      ctx.fillRect(px - bw * 0.03, p.y - pole, bw * 0.06, pole);
      ctx.fillStyle = colors.bg;
      ctx.strokeStyle = colors.fg;
      ctx.lineWidth = Math.max(1, bw * 0.03);
      ctx.fillRect(px - bw / 2, p.y - pole - bh, bw, bh);
      ctx.strokeRect(px - bw / 2, p.y - pole - bh, bw, bh);
      if (bw > 70) {
        ctx.fillStyle = colors.fg;
        fitText(it.title.toUpperCase(), bw * 0.88, bh * 0.42, font);
        ctx.fillText(it.title.toUpperCase(), px, p.y - pole - bh * 0.5);
      }
    } else {
      const bw = roadPx * 2.7;
      const bh = roadPx * 0.5;
      const pole = roadPx * 0.78;
      const l = p.x - bw / 2;
      ctx.fillStyle = colors.fg;
      ctx.fillRect(l, p.y - pole, bw * 0.03, pole);
      ctx.fillRect(l + bw * 0.97, p.y - pole, bw * 0.03, pole);
      ctx.fillStyle = colors.sig;
      ctx.fillRect(l, p.y - pole - bh, bw, bh);
      if (bw > 140) {
        ctx.fillStyle = colors.onSig;
        fitText(it.title.toUpperCase(), bw * 0.9, bh * 0.56, font);
        ctx.fillText(it.title.toUpperCase(), p.x, p.y - pole - bh * (it.period ? 0.62 : 0.5));
        if (it.period) {
          ctx.fontStretch = 'normal';
          ctx.font = `600 ${bh * 0.2}px ${font}`;
          ctx.fillText(it.period, p.x, p.y - pole - bh * 0.18);
        }
      }
    }
    ctx.restore();
  }

  function drawPosts(s) {
    const a = s.p1;
    if (a.cz < SEG * 1.2 || s.clip <= 0) return;
    const post = Math.max(1, a.w * 0.03);
    const h = a.w * 0.16;
    ctx.fillStyle = colors.fg;
    for (const side of [-1, 1]) {
      const x = a.x + side * a.w * 1.18 - post / 2;
      const top = Math.max(a.y - h, 0);
      ctx.fillRect(x, top, post, Math.min(a.y, s.clip) - top);
    }
  }

  const lane = { x: 0, w: 0 };
  function draw(pos, speed, playerX) {
    lane.w = 0;
    const carY = H * 0.9;
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);
    const bgShift = -Math.cos(pos / SEG / BEND) * W * 0.7;
    const bx = W * 0.7 - bgShift * 0.2;
    const by = colors.dark ? HZ - H * 0.24 : HZ - H * 0.02;
    const br = colors.dark ? H * 0.1 : H * 0.15;
    ctx.fillStyle = colors.sig;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    if (colors.dark) {
      ctx.fillStyle = colors.bg;
      ctx.beginPath();
      ctx.arc(bx + br * 0.45, by - br * 0.2, br * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    hills(H * 0.2, 6, bgShift * 0.004, colors.rule);
    hills(H * 0.12, 9, bgShift * 0.009 + 2, colors.card);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, HZ, W, H - HZ);

    const base = Math.floor(pos / SEG);
    const frac = (pos % SEG) / SEG;
    const b0 = segs[base];
    const b1 = segs[base + 1];
    const camY =
      CAM_H + lerp(b0.y, b1.y, frac) + Math.sin(pos / 55) * 14 * Math.min(1, Math.abs(speed) * 4);
    let x = 0;
    let dx = -b0.curve * frac;
    let maxY = H;
    const camX = playerX * ROAD;

    for (let n = 0; n < DRAW; n++) {
      const s = segs[base + n];
      if (!s) break;
      s.p1.wx = 0;
      s.p1.wy = s.y;
      s.p1.z = s.i * SEG;
      s.p2.wx = 0;
      s.p2.wy = segs[s.i + 1].y;
      s.p2.z = (s.i + 1) * SEG;
      project(s.p1, camX + x, camY, pos);
      project(s.p2, camX + x + dx, camY, pos);
      x += dx;
      dx += s.curve;
      s.clip = maxY;
      if (s.p1.cz <= DEPTH || s.p2.y >= maxY || s.p2.y >= s.p1.y) continue;

      const a = s.p1;
      const b = s.p2;
      if (a.y >= carY && b.y < carY) {
        const t = (a.y - carY) / (a.y - b.y);
        lane.x = lerp(a.x, b.x, t);
        lane.w = lerp(a.w, b.w, t);
      }
      const alt = Math.floor(s.i / 4) % 2;
      poly(0, b.y, W, b.y, W, a.y, 0, a.y, n > 70 ? colors.mid : alt ? colors.bg : colors.card);
      const r1 = a.w * 0.12;
      const r2 = b.w * 0.12;
      const rumble = Math.floor(s.i / 3) % 2 ? colors.sig : colors.bg;
      poly(a.x - a.w - r1, a.y, a.x - a.w, a.y, b.x - b.w, b.y, b.x - b.w - r2, b.y, rumble);
      poly(a.x + a.w, a.y, a.x + a.w + r1, a.y, b.x + b.w + r2, b.y, b.x + b.w, b.y, rumble);
      poly(a.x - a.w, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x - b.w, b.y, colors.road);
      if (Math.floor(s.i / 5) % 2) {
        const l1 = a.w * 0.02;
        const l2 = b.w * 0.02;
        poly(a.x - l1, a.y, a.x + l1, a.y, b.x + l2, b.y, b.x - l2, b.y, colors.line);
      }
      maxY = a.y;
    }

    for (let n = DRAW - 1; n >= 0; n--) {
      const s = segs[base + n];
      if (!s || s.p1.cz <= 0 || s.p1.y <= 0) continue;
      if (s.i % 9 === 0) drawPosts(s);
      const it = signs.get(s.i);
      if (it) drawSign(it, s);
    }

    spot.lane = lane.w ? { x: lane.x, w: lane.w, y: carY } : null;

    // speed lines when moving fast.
    const k = clamp(Math.abs(speed) * 5, 0, 1);
    if (k > 0.08) {
      ctx.strokeStyle = colors.fg;
      ctx.globalAlpha = 0.28 * k;
      ctx.lineWidth = 2;
      const R = Math.hypot(W, H) * 0.6;
      for (let i = 0; i < 22; i++) {
        const a = i * 2.39996;
        const ph = (((i * 0.618 + pos * 0.0006 * Math.sign(speed || 1)) % 1) + 1) % 1;
        const r0 = R * (0.35 + 0.65 * ph * ph);
        const r1 = r0 + R * 0.18 * k;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * r0, HZ + Math.sin(a) * r0 * 0.8);
        ctx.lineTo(W / 2 + Math.cos(a) * r1, HZ + Math.sin(a) * r1 * 0.8);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  // readout, role chips and the card for the sign you are passing.
  let shownDate = '';
  let shownCard = -2;
  let roleKey = '';
  function hud(pos) {
    const seg = pos / SEG;
    const ahead = seg + SIGHT;
    const parked = items.find((it) => Math.abs(it.seg - ahead) < 1.5);
    const t = parked ? parked.t : dateAt(ahead);
    const y = Math.floor(t);
    const text =
      seg < 25 ? String(T0) : `${MONTHS[clamp(Math.floor((t - y) * 12 + 0.05), 0, 11)]} ${y}`;
    if (text !== shownDate) {
      shownDate = text;
      dateEl.textContent = text;
    }
    const key = roles.map((_, i) => (activeRole(i, t) ? 1 : 0)).join('');
    if (key !== roleKey) {
      roleKey = key;
      roleEls.forEach((el, i) => el.classList.toggle('on', key[i] === '1'));
    }
    let best = -1;
    let bestD = Infinity;
    items.forEach((it, i) => {
      const d = it.seg - seg;
      if (d > -30 && d < 55 && Math.abs(d - 8) < bestD) {
        bestD = Math.abs(d - 8);
        best = i;
      }
    });
    if (best !== shownCard) {
      shownCard = best;
      cardEl.classList.toggle('show', best >= 0);
      if (best >= 0) cardEl.innerHTML = cardHtml(items[best]);
    }
    thumb.style.top = `${clamp((seg / total) * 100, 0, 100)}%`;
  }
  const spans = roles.map((r) => parsePeriod(r.period));
  const activeRole = (i, t) => spans[i] && t >= spans[i][0] - 0.01 && t <= spans[i][1];

  // scroll sets the target, the camera eases toward it.
  let target = 0;
  let pos = 0;
  let dirty = true;
  let visible = false;
  let last = performance.now();
  let moved = false;

  function readScroll() {
    const room = track.offsetHeight - innerHeight;
    const p = room > 0 ? clamp(-track.getBoundingClientRect().top / room, 0, 1) : 0;
    target = p * endPos;
    if (p > 0.005 && !moved) {
      moved = true;
      hint.classList.add('gone');
    }
  }

  let running = false;
  function wake() {
    if (!visible || running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now2) {
    if (!visible) {
      running = false;
      return;
    }
    const dt = clamp((now2 - last) / 16.67, 0.1, 3);
    last = now2;
    readScroll();
    const prev = pos;
    pos += (target - pos) * (1 - Math.pow(0.88, dt));
    if (Math.abs(target - pos) < 0.5) pos = target;
    const vel = (pos - prev) / (SEG * 3 * dt || 1);
    const speed = clamp(vel, -1, 1);
    spot.speed = speed;
    if (pos !== prev || dirty) {
      pos = clamp(pos, 0, endPos);
      const idx = Math.floor(pos / SEG);
      draw(pos, speed, segs[idx].curve * -0.006);
      hud(pos);
      dirty = false;
    }
    if (pos === target && !dirty) {
      running = false;
      return;
    }
    requestAnimationFrame(frame);
  }

  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      wake();
    },
    { rootMargin: '10% 0px' }
  ).observe(track);
  addEventListener(
    'scroll',
    () => {
      wake();
      clearTimeout(settle);
      settle = setTimeout(snap, 220);
    },
    { passive: true }
  );

  readColors();
  resize();
  addEventListener('resize', () => {
    resize();
    wake();
  });
  document.fonts?.ready.then(() => {
    dirty = true;
    wake();
  });
}
