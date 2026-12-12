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

// figures count up when they scroll into view.
export function countUp() {
  const dts = document.querySelectorAll('#figures dt');
  if (reduce) return;
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const to = +e.target.dataset.to;
        const t0 = performance.now();
        const step = (t) => {
          const p = Math.min((t - t0) / 1100, 1);
          e.target.textContent =
            Math.round(to * (1 - Math.pow(1 - p, 3))) + e.target.dataset.suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    { threshold: 0.6 }
  );
  dts.forEach((d) => {
    d.textContent = '0' + d.dataset.suffix;
    io.observe(d);
  });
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
        '.head h2, .layer, .work, .xp details, .certs li, .about-grid, .contact-row, .hello'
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
    if (a) a.playbackRate = boost;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
