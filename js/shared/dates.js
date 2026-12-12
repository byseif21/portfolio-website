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
