import { $, asset, canHover, esc } from './util.js';
import { attachPeek, peek } from './peek.js';
import { createLightbox } from '../shared/lightbox.js';

export function renderCerts(items) {
  const ul = $('certs');
  const viewer = createLightbox({
    label: 'Certificate',
    items: items.map((c) => ({ src: c.image || '', alt: c.title, link: c.link })),
    from: (i) =>
      peek.classList.contains('on') && peek.getAttribute('src') === asset(items[i].image || '')
        ? peek
        : null,
  });
  items.forEach((c, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = 'cert';
    b.type = 'button';
    b.innerHTML = `<div><strong>${esc(c.title)}</strong><span>${esc(c.description || '')}</span></div><em>View</em>`;
    b.addEventListener('click', () => viewer.open(i));
    if (canHover && !/\.pdf$/i.test(c.image || '')) {
      attachPeek(b, () => asset(c.image), { doc: true });
    }
    li.appendChild(b);
    ul.appendChild(li);
  });
}
