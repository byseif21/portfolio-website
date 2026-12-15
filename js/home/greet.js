const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Africa/Cairo',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
const hours = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo',
  hour: '2-digit',
  hourCycle: 'h23',
});

const ABOUT_TIME = {
  morning: ["Good morning.\nIt's {t} in Alexandria.", "It's {t} here.\nThe day is just starting."],
  afternoon: [
    "Good afternoon.\nIt's {t} in Alexandria.",
    "It's {t} here.\nMiddle of the day, middle of a project.",
  ],
  evening: [
    "Good evening.\nIt's {t} in Alexandria.",
    "It's {t} here.\nUsually a good time to build things.",
  ],
  night: [
    "It's {t} in Alexandria.\nI'm probably asleep.",
    "It's {t} here.\nIf I'm awake, I'm debugging.",
  ],
};

const IDLE = ["You waited.\nMost people don't.", 'Hi again.\nStill me.'];

// clicking the photo again and again, quickly, gives away more and more.
const LADDER = [
  [3, "There's hidden stuff on this site.\nYou'll have to find it."],
  [6, 'Not everything is a button.\nSome things just react.'],
  [9, 'Some of it likes a keyboard.\nSome of it likes patience.'],
  [12, 'Look at the corners.\nThen look at the very end.'],
  [15, 'Warmer. Keep going.'],
  [18, "Almost there.\nOr stop, it's more fun to find it."],
];
const REVEALS = [
  'Fine, one of them:\nscroll to the very bottom\nand type play.',
  'Fine, one of them:\ntriple-click my name\nin the top corner.',
  'Fine, one of them:\n\u2191\uFE0E \u2191\uFE0E \u2193\uFE0E \u2193\uFE0E \u2190\uFE0E \u2192\uFE0E \u2190\uFE0E \u2192\uFE0E B A',
  'Fine, one of them:\non my story page,\nclick the car.',
];
const REVEAL_AT = 21;
const FIRST = 350;
const GAP = 700;

function lines() {
  const now = new Date();
  const h = Number(hours.format(now));
  const part =
    h >= 5 && h < 12
      ? 'morning'
      : h >= 12 && h < 17
        ? 'afternoon'
        : h >= 17 && h < 22
          ? 'evening'
          : 'night';
  const t = clock.format(now);
  return [...ABOUT_TIME[part].map((s) => s.replace('{t}', t)), ...IDLE];
}

// rest on the photo for a couple of seconds and it says something. it never repeats the last line.
export function initGreet() {
  const box = document.querySelector('.face-box');
  const hi = document.querySelector('.hi');
  if (!box || !hi) return;
  const talk = document.createElement('span');
  talk.className = 'hi talk';
  talk.setAttribute('aria-hidden', 'true');
  box.append(talk);
  let wait;
  let hold;
  let last = '';
  let clicks = 0;
  let locked = false;
  let hushed = false;
  let streak;
  let tail;

  const say = (text) => {
    hi.classList.remove('on');
    talk.textContent = text;
    talk.classList.add('say');
  };
  const show = () => {
    if (!box.hasAttribute('data-live') || clicks) return;
    const pool = lines().filter((s) => s !== last);
    last = pool[Math.floor(Math.random() * pool.length)];
    say(last);
  };
  const open = () => {
    clearTimeout(hold);
    clearTimeout(wait);
    wait = setTimeout(show, 2500);
  };
  const close = () => {
    clearTimeout(wait);
    hold = setTimeout(() => talk.classList.remove('say'), 500);
  };
  if (matchMedia('(hover: hover)').matches) {
    box.addEventListener('mouseenter', open);
    box.addEventListener('focus', open);
    box.addEventListener('mouseleave', close);
    box.addEventListener('blur', close);
  }

  const go = () => {
    const href = box.getAttribute('href');
    document.querySelector(href)?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    history.pushState(null, '', href);
  };
  const nudge = () => {
    talk.classList.remove('nudge');
    void talk.offsetWidth;
    talk.classList.add('nudge');
  };
  box.addEventListener('click', (e) => {
    if (!box.hasAttribute('data-live') || e.detail === 0 || e.ctrlKey || e.metaKey || e.shiftKey)
      return;
    e.preventDefault();
    clearTimeout(streak);
    clearTimeout(wait);
    clearTimeout(tail);
    if (locked) {
      streak = setTimeout(() => (locked = false), GAP);
      tail = setTimeout(() => talk.classList.remove('say'), 7000);
      return;
    }
    clicks++;
    if (talk.classList.contains('say')) hushed = true;
    if (clicks < 3) {
      streak = setTimeout(() => {
        if (clicks < 3 && !hushed && !talk.classList.contains('say')) go();
        clicks = 0;
        hushed = false;
      }, FIRST);
      return;
    }
    const step = LADDER.find(([n]) => n === clicks);
    if (clicks >= REVEAL_AT) {
      const pool = REVEALS.filter((s) => s !== last);
      last = pool[Math.floor(Math.random() * pool.length)];
      say(last);
      nudge();
      clicks = 0;
      locked = true;
      streak = setTimeout(() => (locked = false), GAP);
      tail = setTimeout(() => talk.classList.remove('say'), 7000);
      return;
    }
    if (step) {
      say(step[1]);
      last = step[1];
    }
    nudge();
    streak = setTimeout(() => {
      clicks = 0;
      hushed = false;
    }, GAP);
    tail = setTimeout(() => talk.classList.remove('say'), 4500);
  });
}
