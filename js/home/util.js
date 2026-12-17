// small helpers shared by the home page modules.

export { asset, esc, short } from '../shared/text.js';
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

export { MONTHS, monthsOf, nowT, parsePeriod } from '../shared/dates.js';
