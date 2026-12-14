const REACTS = 'a, button, input, textarea, label, .part, .card';

export function initCursor() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(dot);

  const mouse = { x: 0, y: 0, big: false, face: null };
  let x = 0;
  let y = 0;
  let size = 1;
  let running = false;

  const moon = (box) => {
    const b = box.getBoundingClientRect();
    const m = new DOMMatrixReadOnly(getComputedStyle(box, '::after').transform);
    const turn = Math.atan2(m.b, m.a);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const radius = b.width / 2 + 0.9 * rem;
    return [
      b.left + b.width / 2 + Math.sin(turn) * radius,
      b.top + b.height / 2 - Math.cos(turn) * radius,
    ];
  };

  const frame = () => {
    const onFace = !!mouse.face?.isConnected;
    const [tx, ty] = onFace ? moon(mouse.face) : [mouse.x, mouse.y];
    const follow = onFace ? 0.4 : 0.2;
    x += (tx - x) * follow;
    y += (ty - y) * follow;
    size += ((onFace ? 0.8 : mouse.big ? 3 : 1) - size) * 0.2;
    dot.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
    dot.classList.toggle('big', mouse.big && !onFace);
    dot.classList.toggle('docked', onFace && Math.hypot(tx - x, ty - y) < 14);
    running = dot.classList.contains('on');
    if (running) requestAnimationFrame(frame);
  };

  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.big = !!e.target.closest?.(REACTS);
    mouse.face = e.target.closest?.('.face-box[data-live]') ?? null;
    if (!dot.classList.contains('on')) {
      x = mouse.x;
      y = mouse.y;
      dot.classList.add('on');
    }
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  });
  document.documentElement.addEventListener('pointerleave', () => dot.classList.remove('on'));
}
