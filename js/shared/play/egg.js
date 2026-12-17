const CODE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
];
const COLORS = ['#7b8cff', '#f4c542', '#ff6b6b', '#3ddc97', '#e3e1dc'];

function confetti() {
  for (let i = 0; i < 100; i++) {
    const bit = document.createElement('i');
    bit.className = 'confetti';
    bit.style.background = COLORS[i % COLORS.length];
    bit.style.left = `${Math.random() * 100}vw`;
    document.body.append(bit);
    const drift = (Math.random() - 0.5) * 240;
    bit
      .animate(
        [
          { transform: 'translate(0, -5vh) rotate(0deg)' },
          { transform: `translate(${drift}px, 105vh) rotate(${Math.random() * 900}deg)` },
        ],
        {
          duration: 2200 + Math.random() * 1800,
          delay: Math.random() * 400,
          easing: 'cubic-bezier(0.3, 0.2, 0.6, 1)',
          fill: 'both',
        }
      )
      .finished.then(() => bit.remove());
  }
}

export function initEgg() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let at = 0;
  document.addEventListener('keydown', (e) => {
    const key = e.code;
    at = key === CODE[at] ? at + 1 : key === CODE[0] ? 1 : 0;
    if (at === CODE.length) {
      at = 0;
      confetti();
    }
  });

  const mark = document.querySelector('.mark');
  let clicks = [];
  mark?.addEventListener('click', () => {
    const now = Date.now();
    clicks = [...clicks.filter((t) => now - t < 900), now];
    if (clicks.length < 3) return;
    clicks = [];
    mark.animate(
      [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(360deg) scale(1.15)' },
        { transform: 'rotate(720deg)' },
      ],
      { duration: 900, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
    );
  });
}
