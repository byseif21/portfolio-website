// a project can sit in Software, Hardware or both. "Both" keeps its hardware text in p.hardware.

const both = (p) => p.section === 'Both';

export const inSide = (p, side) => both(p) || (side === 'hardware') === (p.section === 'Hardware');

export const sideOf = (p, side) => (both(p) && side === 'hardware' ? { ...p, ...p.hardware } : p);

export const projectUrl = (p, side) =>
  `/project?id=${p.id}${both(p) && side === 'hardware' ? '&side=hardware' : ''}`;
