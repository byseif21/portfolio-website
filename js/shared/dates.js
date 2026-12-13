// project dates are "YYYY-MM" or, when the day is known, "YYYY-MM-DD".

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const PATTERN = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/;

// A date as a fractional year. without a day, a start is the 1st and an end is the last day.
export function toYear(str, isEnd = false) {
  const m = PATTERN.exec(String(str || '').trim());
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], m[3] ? +m[3] : null];
  const days = new Date(y, mo, 0).getDate();
  if (d === null) return y + (isEnd ? mo : mo - 1) / 12;
  return y + (mo - 1 + (isEnd ? d : d - 1) / days) / 12;
}

export function label(str) {
  const m = PATTERN.exec(String(str || '').trim());
  if (!m) return '';
  return `${m[3] ? +m[3] + ' ' : ''}${MONTH_NAMES[+m[2] - 1]} ${m[1]}`;
}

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
