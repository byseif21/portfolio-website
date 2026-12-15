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

const SECRETS = [
  "You waited.\nMost people don't.",
  'Hi again.\nStill me.',
  'Try triple-clicking my name\nin the top corner.',
  "On my story page\nthere's a road you can drive.",
  'Scroll to the very bottom\nand type play.',
];

function lines() {
  const now = new Date();
  const h = Number(hours.format(now));
  const part =
    h >= 5 && h < 12
      ? 'morning'
      : h < 17 && h >= 12
        ? 'afternoon'
        : h >= 17 && h < 22
          ? 'evening'
          : 'night';
  const t = clock.format(now);
  return [...ABOUT_TIME[part].map((s) => s.replace('{t}', t)), ...SECRETS];
}

// rest on the photo for a couple of seconds and it says something. it never repeats the last line.
export function initGreet() {
  const box = document.querySelector('.face-box');
  const hi = document.querySelector('.hi');
  if (!box || !hi || !matchMedia('(hover: hover)').matches) return;
  const talk = document.createElement('span');
  talk.className = 'hi talk';
  talk.setAttribute('aria-hidden', 'true');
  box.append(talk);
  let wait;
  let hold;
  let last = '';
  const show = () => {
    if (!box.hasAttribute('data-live')) return;
    const pool = lines().filter((s) => s !== last);
    last = pool[Math.floor(Math.random() * pool.length)];
    hi.classList.remove('on');
    talk.textContent = last;
    talk.classList.add('say');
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
  box.addEventListener('mouseenter', open);
  box.addEventListener('focus', open);
  box.addEventListener('mouseleave', close);
  box.addEventListener('blur', close);
}
