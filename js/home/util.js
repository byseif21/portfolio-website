// small helpers shared by the home page modules.

export const $ = (id) => document.getElementById(id);
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canHover = matchMedia('(hover: hover)').matches;
export const isWide = () => matchMedia('(min-width: 901px)').matches;

export const norm = (t) =>
  t
    .replace(/\s*\(.*\)/, '')
    .replace('HTML5', 'HTML')
    .replace('CSS3', 'CSS')
    .replace(/^ASP\.NET.*/, 'ASP.NET')
    .replace(/^Entity Framework.*/, 'Entity Framework');
export const short = (p) => p.title.split(' - ')[0];
export const asset = (p) => '/' + encodeURI(String(p).replace(/^\//, ''));
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
  );

export const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];
export const nowT = () => {
  const d = new Date();
  return d.getFullYear() + d.getMonth() / 12;
};

// "Feb 2025 – Present" or "2019 – 2023" as [start, end] in fractional years.
export function parsePeriod(s) {
  const part = (str, isEnd) => {
    const t = str.trim().toLowerCase();
    if (/present|now/.test(t)) return nowT();
    const y = t.match(/\d{4}/);
    if (!y) return null;
    const m = MONTHS.findIndex((n) => t.includes(n));
    if (m === -1) return +y[0] + (isEnd ? 1 : 0);
    return +y[0] + m / 12 + (isEnd ? 1 / 12 : 0);
  };
  const [a, b] = String(s).split(/[–—-]/);
  const start = part(a, false);
  const end = b ? part(b, true) : start + 1 / 12;
  return start != null && end != null ? [start, end] : null;
}

// "~2 months", "~1 week" or "Ongoing" as a number of months.
export function monthsOf(d, startT) {
  const s = String(d || '').toLowerCase();
  if (/ongoing|present/.test(s)) return Math.max(1, (nowT() - startT) * 12);
  const m = s.match(/(\d+(?:\.\d+)?)\s*(week|month|year)/);
  if (!m) return 1;
  const n = +m[1];
  return m[2] === 'week' ? Math.max(n / 4.3, 0.5) : m[2] === 'year' ? n * 12 : n;
}
