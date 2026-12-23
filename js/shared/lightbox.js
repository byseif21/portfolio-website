import { asset } from './text.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const GLIDE = { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both' };
const icon = (d) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>`;

// items: { src, alt, link? }. from(i) gives the small picture an item grows out of, if there is one.
export function createLightbox({ label, items, from }) {
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.setAttribute('aria-label', label);
  box.innerHTML = `
    <figure><img alt="" draggable="false" /><iframe title="${label}" hidden></iframe></figure>
    <button type="button" class="pill lb-close" aria-label="Close">${icon('M6 6l12 12M18 6L6 18')}</button>
    <button type="button" class="pill lb-prev" aria-label="Previous">${icon('M15 5l-7 7 7 7')}</button>
    <button type="button" class="pill lb-next" aria-label="Next">${icon('M9 5l7 7-7 7')}</button>
    <p><span aria-live="polite"></span><a target="_blank" rel="noopener">Open the original</a></p>`;
  document.body.append(box);
  const $ = (s) => box.querySelector(s);
  const [figure, img, frame, count, link] = ['figure', 'img', 'iframe', 'p span', 'p a'].map($);
  $('.lb-prev').hidden = $('.lb-next').hidden = items.length < 2;

  let i = 0;
  let hidden = null;
  let closing = false;
  let turn = 0;

  const uncover = () => {
    if (hidden) hidden.style.visibility = '';
    hidden = null;
  };
  const cover = (el) => {
    uncover();
    hidden = el;
    if (el) el.style.visibility = 'hidden';
  };

  const settle = () => [img, frame].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));

  async function show(n) {
    const mine = ++turn;
    i = (n + items.length) % items.length;
    const { src, alt, link: href } = items[i];
    const pdf = /\.pdf$/i.test(src);
    count.textContent = items.length > 1 ? `${i + 1} / ${items.length}` : '';
    link.hidden = !href;
    if (href) link.href = href;
    img.hidden = pdf;
    frame.hidden = !pdf;
    if (pdf) frame.src = asset(src);
    else {
      img.src = asset(src);
      img.alt = alt;
      await img.decode().catch(() => {});
    }
    for (const near of [i + 1, i - 1]) {
      const next = items[(near + items.length) % items.length].src;
      if (!/\.pdf$/i.test(next)) new Image().src = asset(next);
    }
    return mine === turn;
  }

  // the picture placed exactly over its small, cropped version.
  function shrunk(el) {
    if (!el || img.hidden) return null;
    const to = el.getBoundingClientRect();
    const at = img.getBoundingClientRect();
    if (!to.width || !at.width || to.bottom < 0 || to.top > innerHeight) return null;
    const css = getComputedStyle(el);
    const whole = css.objectFit === 'contain';
    const pick = whole ? Math.min : Math.max;
    const k = pick(to.width / at.width, to.height / at.height);
    const w = at.width * k;
    const h = at.height * k;
    const x = to.left + (to.width - w) / 2;
    const y = to.top + (to.height - h) * (parseFloat(css.objectPosition.split(' ')[1]) / 100);
    const cx = Math.max(0, (w - to.width) / 2 / k);
    const top = Math.max(0, (to.top - y) / k);
    const low = Math.max(0, (y + h - to.bottom) / k);
    return {
      transform: `translate(${x - at.left}px, ${y - at.top}px) scale(${k})`,
      clipPath: `inset(${top}px ${cx}px ${low}px ${cx}px round ${6 / k}px)`,
    };
  }
  const full = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 6px)' };
  const faint = { opacity: 0, transform: 'scale(0.94)' };

  async function open(n) {
    if (box.open) return;
    closing = false;
    figure.style.visibility = 'hidden';
    box.classList.remove('out');
    box.showModal();
    const dot = document.querySelector('.cursor-dot');
    if (dot) box.append(dot);
    const small = from?.(n);
    const ready = await show(n);
    if (!box.open || closing) return;
    figure.style.visibility = '';
    if (!ready || reduce.matches) return;
    const start = shrunk(small);
    if (start) cover(small);
    const target = img.hidden ? frame : img;
    const grow = target.animate([start ?? faint, start ? full : {}], GLIDE);
    grow.finished.then(() => grow.cancel()).catch(() => {});
  }

  async function close() {
    if (!box.open || closing) return;
    closing = true;
    turn++;
    box.classList.add('out');
    settle();
    if (!reduce.matches) {
      const small = from?.(i);
      const end = shrunk(small);
      if (end) cover(small);
      const target = img.hidden ? frame : img;
      await target
        .animate([end ? full : {}, end ?? faint], { ...GLIDE, duration: end ? 340 : 200 })
        .finished.catch(() => {});
    }
    box.close();
  }

  async function go(step) {
    if (closing || items.length < 2) return;
    if (!(await show(i + step)) || closing) return;
    uncover();
    if (from) cover(from(i));
    if (reduce.matches) return;
    (img.hidden ? frame : img).animate(
      [{ opacity: 0, transform: `translateX(${step * 3}rem)` }, {}],
      { duration: 260, easing: 'ease-out' }
    );
  }

  box.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  box.addEventListener('close', () => {
    uncover();
    settle();
    frame.removeAttribute('src');
    const dot = box.querySelector('.cursor-dot');
    if (dot) document.body.append(dot);
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });

  let grabbed = null;
  let swiped = false;
  box.addEventListener('pointerdown', (e) => {
    swiped = false;
    const zoomed = (window.visualViewport?.scale ?? 1) > 1.01;
    grabbed = e.pointerType === 'touch' && e.isPrimary && !zoomed ? e.clientX : null;
  });
  box.addEventListener('pointermove', (e) => {
    if (grabbed === null || !e.isPrimary) return;
    img.style.translate = `${e.clientX - grabbed}px`;
  });
  const drop = (e) => {
    if (grabbed === null || !e.isPrimary) return;
    const moved = e.clientX - grabbed;
    grabbed = null;
    img.style.translate = '';
    swiped = Math.abs(moved) > 10;
    if (e.type === 'pointerup' && Math.abs(moved) > 50) go(moved < 0 ? 1 : -1);
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);

  box.addEventListener('click', (e) => {
    if (swiped) return;
    if (e.target.closest('.lb-prev')) go(-1);
    else if (e.target.closest('.lb-next')) go(1);
    else if (!e.target.closest('img, a')) close();
  });

  return { open };
}
