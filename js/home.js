// home page entry: load the data, then build each section.

import { norm } from './home/util.js';
import { state } from './home/state.js';
import { initTheme } from './shared/theme.js';
import { initPlay } from './shared/play.js';
import { applySite } from './home/site.js';
import { renderFigures, renderTicker } from './home/hero.js';
import { applyFilter, initWork, renderWork } from './home/work.js';
import { renderLayers } from './home/stack.js';
import { renderExperience } from './home/experience.js';
import { renderCareer } from './home/career.js';
import { initCerts, renderCerts } from './home/certs.js';
import { initContact } from './home/contact.js';
import { renderNow } from './home/now.js';
import { initReveal, initTicker, introFace, splitName } from './home/motion.js';

initTheme();
initPlay();
initWork();
initCerts();
initContact();
splitName();
introFace();
initReveal();
initTicker();

Promise.all(
  ['projects', 'certificates', 'experience', 'site'].map((f) =>
    fetch(`/data/${f}.json`).then((r) => r.json())
  )
)
  .then(([p, c, x, site]) => {
    state.layers = site.layers;
    applySite(site);
    renderNow(site);
    state.projects = p.projects.map((q) => ({ ...q, stack: [...new Set(q.techStack.map(norm))] }));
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
  })
  .catch((e) => console.error('Could not load portfolio data', e));
