// home page entry: load the data, then build each section.

import { norm } from './home/util.js';
import { state } from './home/state.js';
import { initTheme } from './shared/theme.js';
import { getJson } from './shared/data.js';
import { initPlay } from './shared/play.js';
import { applySite } from './home/site.js';
import { renderFigures, renderTicker } from './home/hero.js';
import { applyFilter, initWork, renderWork, showTool } from './home/work.js';
import { renderLayers } from './home/stack.js';
import { renderExperience } from './home/experience.js';
import { renderCareer } from './home/career.js';
import { renderCerts } from './home/certs.js';
import { initContact } from './home/contact.js';
import { initGreet } from './home/greet.js';
import { initReveal, initTicker, introFace, splitName } from './home/motion.js';

initTheme();
initPlay();
initWork();
initContact();
splitName();
introFace();
initGreet();
initReveal();
initTicker();

Promise.all(
  ['projects', 'certificates', 'experience', 'site'].map((f) => getJson(`/data/${f}.json`))
)
  .then(([p, c, x, site]) => {
    state.layers = site.layers;
    applySite(site);
    state.projects = p.projects.map((q) => ({
      ...q,
      stack: [...new Set([...q.techStack, ...(q.hardware?.techStack || [])].map(norm))],
    }));
    state.projects.forEach((q) =>
      q.stack.forEach((t) => state.techs.set(t, (state.techs.get(t) || 0) + 1))
    );
    const certs = c.items || [];
    const roles = Array.isArray(x) ? x : x.items || [];
    renderFigures(certs.length, site.startYear);
    renderTicker();
    renderWork();
    renderLayers();
    renderExperience(roles);
    renderCareer(roles);
    renderCerts(certs);
    applyFilter();
    const tool = new URLSearchParams(location.search).get('tool');
    if (tool && state.techs.has(tool)) showTool(tool);
  })
  .catch((e) => {
    console.error('Could not load portfolio data', e);
    const note = document.createElement('p');
    note.className = 'load-error';
    note.setAttribute('role', 'alert');
    note.innerHTML = 'The portfolio content could not be loaded. <a href="">Try again</a>';
    document.querySelector('#work').before(note);
  });
