import { $, asset, esc } from './util.js';

// name, bio, photo, email and links come from site.json, which you edit in the admin.
export function applySite(s) {
  const set = (sel, fn) => document.querySelectorAll(sel).forEach(fn);
  if (s.tagline) set('.tagline', (e) => (e.textContent = s.tagline));
  if (s.lead) set('.lead', (e) => (e.textContent = s.lead));
  if (s.about) set('.bio p:not(.lead)', (e) => (e.textContent = s.about));
  if (s.photo) set('.face, .portrait', (e) => (e.src = asset(s.photo)));
  if (s.email) {
    $('hello').href = `mailto:${s.email}`;
    $('copy').dataset.email = s.email;
    $('copy').textContent = s.email;
  }
  if (s.socials?.length) {
    const nav = document.querySelector('.foot nav');
    nav.innerHTML =
      s.socials
        .map((x) => `<a href="${esc(x.url)}" rel="me noopener">${esc(x.label)}</a>`)
        .join('') + '<a href="#top">Back to top</a>';
  }
}
