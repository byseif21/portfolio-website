import { $, asset, canHover, esc } from './util.js';
import { attachPeek } from './peek.js';

const dialog = $('cert-dialog');
export function renderCerts(items) {
  const ul = $('certs');
  items.forEach((c) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = 'cert';
    b.type = 'button';
    b.innerHTML = `<div><strong>${esc(c.title)}</strong><span>${esc(c.description || '')}</span></div><em>View</em>`;
    b.addEventListener('click', () => openCert(c));
    if (canHover && !/\.pdf$/i.test(c.image || '')) {
      attachPeek(b, () => asset(c.image), { doc: true });
    }
    li.appendChild(b);
    ul.appendChild(li);
  });
}
function openCert(c) {
  const img = dialog.querySelector('img');
  const frame = dialog.querySelector('iframe');
  const isPdf = /\.pdf$/i.test(c.image || '');
  img.hidden = isPdf;
  frame.hidden = !isPdf;
  if (isPdf) frame.src = asset(c.image);
  else {
    img.src = asset(c.image);
    img.alt = c.title;
  }
  const orig = dialog.querySelector('.orig');
  orig.hidden = !c.link;
  if (c.link) orig.href = c.link;
  dialog.showModal();
}

export function initCerts() {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.querySelector('iframe').src = 'about:blank';
  });
}
