const GROUPS = [
  '.cv-xp > h2',
  '.cv-edu > h2',
  '#edu-list .cv-job header',
  '#edu-list .cv-job .what',
  '.cv-langs h2',
  '.cv-langs li',
  '.cv-hobbies h2',
  '#hobbies > li',
  '.foot > p',
  '.foot nav',
];

export function initRise() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('shown');
        seen.unobserve(entry.target);
      }),
    { threshold: 0.1 }
  );
  GROUPS.forEach((selector) => {
    const turn = new Map();
    document.querySelectorAll(selector).forEach((el) => {
      const n = turn.get(el.parentElement) ?? 0;
      turn.set(el.parentElement, n + 1);
      el.style.setProperty('--d', `${Math.min(n * 0.06, 0.5).toFixed(2)}s`);
      el.classList.add('rise');
      seen.observe(el);
    });
  });
}
