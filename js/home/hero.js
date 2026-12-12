import { $, esc } from './util.js';
import { state } from './state.js';
import { countUp } from './motion.js';

export function renderFigures(certCount, startYear = 2022) {
  const years = new Date().getFullYear() - startYear;
  $('figures').innerHTML = [
    [state.projects.length, 'Projects'],
    [state.techs.size, 'Tools'],
    [`${years}+`, 'Years'],
    [certCount, 'Certificates'],
  ]
    .map(
      ([n, l]) =>
        `<div><dt data-to="${parseInt(n)}" data-suffix="${String(n).replace(/[0-9]/g, '')}">${n}</dt><dd>${l}</dd></div>`
    )
    .join('');
  countUp();
  $('figures').style.gridTemplateColumns = 'repeat(2, auto)';
}

export function renderTicker() {
  const names = [...state.techs.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  const row = names.map((t) => `<span>${esc(t)}</span>`).join('');
  $('ticker').innerHTML = row + row;
}
