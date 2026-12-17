import { $, esc } from './util.js';
import { state } from './state.js';
import { showTool } from './work.js';

// tools not listed in any group fall into the last one.
const layerIndex = (t) => {
  const i = state.layers.findIndex((L) => L.tools.includes(t));
  return i === -1 ? state.layers.length - 1 : i;
};

export function renderLayers() {
  const box = $('layers');
  box.innerHTML = '';
  state.layers.forEach((L, li) => {
    const row = document.createElement('div');
    row.className = 'layer';
    row.innerHTML = `<h3>${esc(L.name)}</h3><div class="nodes"></div>`;
    const nodes = row.querySelector('.nodes');
    [...state.techs.entries()]
      .filter(([t]) => layerIndex(t) === li)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .forEach(([t, n]) => {
        const b = document.createElement('button');
        b.className = 'node';
        b.type = 'button';
        b.innerHTML = `${esc(t)}<sup>${n}</sup>`;
        b.dataset.tool = t;
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', `${t}: used in ${n} projects. Show them.`);
        b.addEventListener('click', () => showTool(t, { toggle: true }));
        nodes.appendChild(b);
      });
    box.appendChild(row);
  });
}
