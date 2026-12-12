// light and dark theme, and the scroll progress bar.
export function initTheme() {
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme');
  const isDark = () =>
    root.dataset.theme
      ? root.dataset.theme === 'dark'
      : matchMedia('(prefers-color-scheme: dark)').matches;
  function syncTheme() {
    themeBtn.setAttribute(
      'aria-label',
      isDark() ? 'Switch to light theme' : 'Switch to dark theme'
    );
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDark() ? '#111114' : '#e3e1dc');
  }
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch {}
    syncTheme();
  });
  syncTheme();

  const bar = document.getElementById('progress');
  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
