// fades the given elements up as they scroll into view. uses the .rv / .seen classes from home.css.
export function reveal(selector, root = document) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('seen');
        io.unobserve(e.target);
      }),
    { rootMargin: '0px 0px -8% 0px' }
  );
  root.querySelectorAll(selector).forEach((el) => {
    el.classList.add('rv');
    io.observe(el);
  });
}
