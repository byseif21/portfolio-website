import { $ } from './util.js';

// copy button and the Netlify contact form.
export function initContact() {
  $('copy').addEventListener('click', async (e) => {
    const note = $('copied');
    try {
      await navigator.clipboard.writeText(e.currentTarget.dataset.email);
      note.textContent = 'Copied.';
    } catch {
      note.textContent = 'Copy failed. Select the address and copy it.';
    }
    setTimeout(() => (note.textContent = ''), 2500);
  });
  const form = $('contact-form');
  const status = $('form-status');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.className = 'status';
    status.textContent = 'Sending…';
    try {
      const res = await fetch('/', { method: 'POST', body: new FormData(form) });
      status.className = 'status ' + (res.ok ? 'success' : 'error');
      status.textContent = res.ok
        ? 'Message sent. I will reply by email.'
        : 'The message did not send. Try again, or email me directly.';
      if (res.ok) form.reset();
    } catch {
      status.className = 'status error';
      status.textContent = 'No connection. Check your network and try again.';
    }
  });
}
