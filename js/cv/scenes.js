const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

export function initScenes() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('scenes');
  const chapters = [...document.querySelectorAll('.chapter')];
  chapters.forEach((chapter) => {
    const title = chapter.querySelector('.chapter-title');
    const words = title.textContent.trim().split(/\s+/);
    title.innerHTML = words.map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
    const lead = chapter.querySelector('.chapter-lead');
    lead.innerHTML = `<span class="w" style="--i:${words.length + 1}">${lead.innerHTML}</span>`;
  });
  let queued = false;
  const fading = new Map();

  const update = () => {
    queued = false;
    const high = innerHeight;
    chapters.forEach((chapter) => {
      const box = chapter.getBoundingClientRect();
      let before = chapter.previousElementSibling;
      while (before?.hidden) before = before.previousElementSibling;
      if (fading.get(chapter) !== before) fading.get(chapter)?.style.removeProperty('opacity');
      fading.set(chapter, before);
      if (before) {
        before.style.opacity = (1 - clamp((high * 0.8 - box.top) / (high * 0.3), 0, 1)).toFixed(3);
      }
      chapter.classList.toggle('in', box.top < high * 0.55 && box.bottom > 0);
      if (box.bottom < 0 || box.top > high) return;
      const next = chapter.nextElementSibling.getBoundingClientRect().top;
      const reach = 'last' in chapter.dataset ? 0.6 : 1;
      chapter.style.setProperty(
        '--p',
        Math.min(clamp((high - next) / (high * 0.85), 0, 1), reach).toFixed(3)
      );
    });
  };

  const last = document.querySelector('.chapter[data-last]');
  const closing = last?.nextElementSibling;
  const fit = () => {
    last.style.removeProperty('--pin');
    closing.style.removeProperty('--pin');
    const end = closing.getBoundingClientRect().bottom + scrollY;
    const below = document.documentElement.scrollHeight - end;
    const pin = `${closing.offsetHeight + below}px`;
    last.style.setProperty('--pin', pin);
    closing.style.setProperty('--pin', pin);
    ask();
  };
  if (closing) {
    new ResizeObserver(fit).observe(closing);
    addEventListener('resize', fit);
  }

  const ask = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
}
