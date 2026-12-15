import { $, esc, norm } from './util.js';
import { state } from './state.js';
import { showTool } from './work.js';
import { renderTimeline } from '../shared/timeline.js';

export function renderExperience(items) {
  const skill = (s) => {
    const t = norm(s);
    return state.techs.has(t)
      ? `<button type="button" class="sk" data-tool="${esc(t)}" title="Show projects that use ${esc(t)}">${esc(s)}</button>`
      : `<span>${esc(s)}</span>`;
  };
  renderTimeline($('xp'), items, { skill, onSkill: showTool });
}
