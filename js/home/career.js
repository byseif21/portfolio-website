import { $, esc, isWide, MONTHS, monthsOf, nowT, parsePeriod, reduce, short } from './util.js';
import { state } from './state.js';
import { toYear } from '../shared/dates.js';

// career map: projects as bars (or dots when only the year is known) over a time axis,
// with the roles underneath. the quiet early years are squeezed so recent work has room.
export function renderCareer(roles) {
  const box = $('cmap');
  const spans = roles.map((r) => parsePeriod(r.period));
  if (!box || spans.some((s) => !s) || !roles.length) return;
  const t0 = Math.floor(Math.min(...spans.map((s) => s[0])));
  const now = nowT();
  const t1 = Math.ceil(now + 0.01);
  const tb = Math.max(t0 + 1, t1 - 2.5);
  const WC = 14;
  const pct = (t) =>
    t <= tb ? ((t - t0) / (tb - t0)) * WC : WC + ((t - tb) / (t1 - tb)) * (100 - WC);
  const unpct = (x) =>
    x <= WC ? t0 + (x / WC) * (tb - t0) : tb + ((x - WC) / (100 - WC)) * (t1 - tb);
  const years = [];
  for (let y = t0; y < t1; y++) years.push(y);
  const halves = years.map((y) => y + 0.5).filter((t) => t > tb && t < t1);

  const dated = [];
  const undated = new Map();
  state.projects.forEach((p) => {
    const a = toYear(p.start);
    if (a === null) return undated.set(p.year, [...(undated.get(p.year) || []), p]);
    const e = String(p.end || '')
      .trim()
      .toLowerCase();
    const b =
      toYear(e, true) ?? (e === 'present' ? now + 1 / 12 : a + monthsOf(p.duration, a) / 12);
    dated.push({ p, a, b: Math.min(Math.max(b, a + 1 / 24), t1) });
  });
  dated.sort((x, y) => x.a - y.a);
  // short bars grow to fit their label, so pack rows by where each pill really ends on screen.
  const TRACK_REM = 110;
  const labelPct = (p) => ((short(p).length * 0.62 + 2) / TRACK_REM) * 100;
  const rowsEnd = [];
  dated.forEach((d) => {
    const left = pct(d.a);
    let r = rowsEnd.findIndex((end) => end <= left);
    if (r === -1) r = rowsEnd.push(0) - 1;
    rowsEnd[r] = Math.max(pct(d.b), left + labelPct(d.p)) + 0.8;
    d.row = r;
  });
  // A project can belong to one organization or several (employer is a string or a list).
  const rolesOf = (p) => {
    const names = [p.employer ?? []].flat().map((n) => String(n).trim().toLowerCase());
    return roles.flatMap((r, i) =>
      names.includes(r.organization.trim().toLowerCase()) ? [i] : []
    );
  };

  const linked = state.projects.some((p) => rolesOf(p).length);

  const barsLane = dated.length
    ? `<div class="cm-lane cm-dated" style="height:${rowsEnd.length * 1.6 + 1.6}rem"><span class="cm-cap">Projects with a start date</span>${dated
        .map(
          (d) =>
            `<a class="cm-pb" title="${esc(short(d.p))}" href="/project?id=${d.p.id}" data-id="${d.p.id}" style="left:${pct(d.a)}%;width:${pct(d.b) - pct(d.a)}%;bottom:${0.4 + d.row * 1.6}rem"><span>${esc(short(d.p))}</span></a>`
        )
        .join('')}</div>`
    : '';
  const tallest = Math.max(1, ...[...undated.values()].map((a) => a.length));
  const dotsLane = undated.size
    ? `<div class="cm-lane cm-proj" style="height:${tallest * 1.5 + 1.8}rem"><span class="cm-cap">Projects known only by year</span>${[
        ...undated.entries(),
      ]
        .map(([y, arr]) =>
          arr
            .map(
              (p, i) =>
                `<a class="cm-dot" href="/project?id=${p.id}" data-id="${p.id}" style="left:${pct(y + 0.5)}%;bottom:${0.5 + i * 1.5}rem" aria-label="${esc(short(p))}, ${y}"><span>${esc(short(p))}</span></a>`
            )
            .join('')
        )
        .join('')}</div>`
    : '';
  const rolesSorted = roles
    .map((r, i) => ({ r, i, s: spans[i] }))
    .sort((a, b) => b.s[1] - a.s[1] || b.s[0] - a.s[0]);

  box.innerHTML = `
    <div class="cm-axis">${years
      .filter((y) => y >= tb || (y - t0) % 2 === 0)
      .map((y) => `<span style="left:${pct(y)}%">${y}</span>`)
      .join(
        ''
      )}${halves.map((t) => `<span class="hf" style="left:${pct(t)}%">Jul</span>`).join('')}</div>
    ${barsLane}${dotsLane}
    <div class="cm-roles">${rolesSorted
      .map(
        ({ r, i, s }) =>
          `<button type="button" class="cm-bar" data-i="${i}" title="${esc(r.role)}, ${esc(r.organization)} (${esc(r.period)})" style="left:${pct(s[0])}%;width:${pct(s[1]) - pct(s[0])}%"><b>${esc(r.role)}</b><em>${esc(r.organization)}</em></button>`
      )
      .join('')}</div>
    <div class="cm-grid" aria-hidden="true">${years.map((y) => `<i style="left:${pct(y)}%"></i>`).join('')}${halves.map((t) => `<i class="half" style="left:${pct(t)}%"></i>`).join('')}<i class="brk" style="left:${WC}%"></i></div>
    <div class="cm-head" aria-hidden="true"><i></i><span></span></div>
    <p class="cm-note">${
      linked
        ? 'Hover a role to see the projects built during it. Click a role for details.'
        : 'Bars show how long each project took. Dots mean only the year is known. Click a role for details.'
    }</p>`;
  box.hidden = false;

  const els = new Map([...box.querySelectorAll('[data-id]')].map((d) => [+d.dataset.id, d]));
  const light = (i) => {
    const mine = state.projects.filter((q) => rolesOf(q).includes(i)).map((q) => q.id);
    if (!mine.length) return;
    box.classList.add('on');
    els.forEach((d, id) => d.classList.toggle('hit', mine.includes(id)));
  };
  const off = () => {
    box.classList.remove('on');
    els.forEach((d) => d.classList.remove('hit'));
  };
  box.querySelectorAll('.cm-bar').forEach((b) => {
    const i = +b.dataset.i;
    if (linked) {
      b.addEventListener('mouseenter', () => light(i));
      b.addEventListener('focus', () => light(i));
      b.addEventListener('mouseleave', off);
      b.addEventListener('blur', off);
    }
    b.addEventListener('click', () => {
      const d = $('xp').querySelectorAll('details')[i];
      if (!d) return;
      if (!isWide()) d.open = true;
      d.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });
  });
  const head = box.querySelector('.cm-head');
  const label = head.querySelector('span');
  box.addEventListener('mousemove', (e) => {
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const t = unpct(x * 100);
    head.style.left = x * 100 + '%';
    head.classList.add('show');
    label.textContent = `${MONTHS[Math.max(0, Math.min(11, Math.floor((t % 1) * 12)))]} ${Math.floor(t)}`;
  });
  box.addEventListener('mouseleave', () => head.classList.remove('show'));
  if (!reduce) {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && (box.classList.add('drawn'), io.disconnect())),
      { threshold: 0.3 }
    );
    io.observe(box);
  } else box.classList.add('drawn');
}
