import Lenis from 'lenis';

export const smooth = { lenis: null };

export function initSmooth() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lenis = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 1,
    prevent: () => !!document.querySelector('dialog[open]'),
  });
  smooth.lenis = lenis;
  const frame = (time) => {
    lenis.raf(time);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
