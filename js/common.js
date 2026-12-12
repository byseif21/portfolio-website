// shared helpers used across the home, project, and CV pages.

export function assetUrl(path) {
  if (!path) return '';
  if (/^(https?:)?\//.test(path)) return path;
  return String(path).replace(/^\/+/, '');
}

export function initSiteHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const update = () => header.classList.toggle('scrolled', window.scrollY > 0);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

// fade on navigation + restore visibility on bfcache back/forward.
// returns attachTransition for links added after init.
export function initPageTransitions() {
  document.body.classList.remove('page-leaving');
  document.body.classList.add('page-loaded');

  function attachTransition(el) {
    const href = el.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || el.target === '_blank')
      return;
    el.addEventListener('click', (e) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return;
      e.preventDefault();
      const originalHref = window.location.href;
      document.body.classList.add('page-leaving');
      setTimeout(() => {
        window.location.href = url.href;
      }, 250);
      setTimeout(() => {
        if (window.location.href === originalHref) {
          document.body.classList.remove('page-leaving');
        }
      }, 3000);
    });
  }

  document.querySelectorAll('a[href]').forEach(attachTransition);

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      document.body.classList.remove('page-leaving');
      document.body.classList.add('page-loaded');
    }
  });

  return attachTransition;
}
