const USER = import.meta.env.VITE_LISTENBRAINZ_USER;
const API = `https://api.listenbrainz.org/1/user/${USER}`;
const CODE = ['KeyP', 'KeyL', 'KeyA', 'KeyY'];
const TURN = 6000;
const REFRESH = 30000;
const RECENT = 600;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const get = async (path) => {
  const res = await fetch(`${API}/${path}`);
  if (!res.ok) throw new Error(res.status);
  return (await res.json()).payload;
};

const ago = (ts) => {
  const min = Math.max(1, Math.round((Date.now() / 1000 - ts) / 60));
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
};

async function music() {
  try {
    const [now, last] = await Promise.all([get('playing-now'), get('listens?count=1')]);
    const live = now.listens[0];
    const item = live ?? last.listens[0];
    if (!item) return null;
    const meta = item.track_metadata;
    const at = live ? Date.now() / 1000 : item.listened_at;
    const length = (meta.additional_info?.duration_ms ?? 240000) / 1000;
    const age = Date.now() / 1000 - at;
    const playing = Boolean(live) || age < length + 90;
    const recent = age < RECENT;
    return {
      kind: 'music',
      live: playing || recent,
      lead: playing ? 'Listening to' : recent ? 'Just played' : 'Last played',
      title: meta.track_name,
      artist: meta.artist_name,
      at: playing ? null : at,
    };
  } catch {
    return null;
  }
}

async function watchlist() {
  try {
    const list = await (await fetch('/data/watchlist.json')).json();
    return list.map((w) => ({ title: w.title, old: w.year < 2015 }));
  } catch {
    return [];
  }
}

export function initNow() {
  const foot = document.querySelector('.foot');
  if (!foot || !USER) return;
  const box = document.createElement('div');
  box.className = 'now';
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML =
    '<div class="now-in"><span class="now-eq" aria-hidden="true"><i></i><i></i><i></i></span><svg class="now-film" aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="10" width="18" height="11" rx="1.5"/><g class="now-arm"><rect x="3" y="5" width="18" height="5" rx="1"/><path d="M8 5l-2 5M13 5l-2 5M18 5l-2 5"/></g></svg><span class="now-text"></span></div>';
  foot.querySelector('p').after(box);
  const text = box.querySelector('.now-text');

  let lines = [];
  let shown = 0;
  let turnTimer = 0;
  let refreshTimer = 0;
  let titles = [];
  let lastTitle = '';

  const pick = () => {
    const rest = titles.length > 1 ? titles.filter((x) => x.title !== lastTitle) : titles;
    const next = rest[Math.floor(Math.random() * rest.length)];
    lastTitle = next.title;
    return {
      kind: 'movie',
      lead: next.old ? 'Planning to rewatch' : 'Planning to watch',
      title: next.title,
      tail: '',
    };
  };

  let shownKey = '';
  let swap = 0;
  const inner = box.querySelector('.now-in');
  const fill = (line) => {
    const tail = line.artist ? `by ${line.artist}${line.at ? `, ${ago(line.at)}` : ''}` : '';
    text.replaceChildren(
      `${line.lead} `,
      Object.assign(document.createElement('b'), { textContent: line.title }),
      tail ? ` ${tail}` : ''
    );
  };
  const dress = (line) => {
    box.classList.toggle('live', Boolean(line.live));
    box.classList.toggle('movie', line.kind === 'movie');
  };

  const paint = (line) => {
    if (line.kind === 'movie') line = pick();
    const key = `${line.lead}|${line.title}`;
    if (key === shownKey) {
      dress(line);
      return fill(line);
    }
    shownKey = key;
    const id = ++swap;
    const show = () => {
      if (id !== swap) return;
      inner.getAnimations().forEach((a) => a.cancel());
      dress(line);
      fill(line);
      if (!reduce) {
        inner.animate(
          [
            { opacity: 0, transform: 'translateY(0.4rem)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 500, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
        );
      }
    };
    if (reduce || !text.hasChildNodes()) return show();
    inner
      .animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translateY(-0.4rem)' },
        ],
        { duration: 220, easing: 'ease-in', fill: 'forwards' }
      )
      .finished.then(show, () => {});
  };

  const turn = () => {
    if (lines.length < 2) return;
    shown = (shown + 1) % lines.length;
    paint(lines[shown]);
  };

  let lastMusic = null;
  const load = async () => {
    lastMusic = (await music()) ?? lastMusic;
    lines = [lastMusic, titles.length ? { kind: 'movie' } : null].filter(Boolean);
    if (!lines.length) {
      lines = [{ kind: 'music', lead: 'Nothing playing right now', title: '' }];
    }
    shown = Math.min(shown, lines.length - 1);
    if (!box.classList.contains('movie') || lines[shown].kind !== 'movie') paint(lines[shown]);
  };

  const open = () => {
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
    shown = 0;
    shownKey = '';
    swap++;
    inner.getAnimations().forEach((a) => a.cancel());
    text.replaceChildren();
    watchlist().then((list) => {
      titles = list;
      return load();
    });
    turnTimer = setInterval(turn, TURN);
    refreshTimer = setInterval(load, REFRESH);
  };
  const close = () => {
    box.classList.remove('open');
    box.setAttribute('aria-hidden', 'true');
    clearInterval(turnTimer);
    clearInterval(refreshTimer);
  };
  const toggle = () => (box.classList.contains('open') ? close() : open());

  let at = 0;
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    at = e.code === CODE[at] ? at + 1 : e.code === CODE[0] ? 1 : 0;
    if (at === CODE.length) {
      at = 0;
      toggle();
    }
  });
  foot.querySelector('p')?.addEventListener('click', toggle);
}
