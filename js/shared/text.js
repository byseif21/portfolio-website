// text helpers shared by the home and project pages.

export const asset = (p) =>
  /^https?:\/\//.test(p) ? p : '/' + encodeURI(String(p).replace(/^\//, ''));
export const short = (p) => p.title.split(' - ')[0];
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
  );
