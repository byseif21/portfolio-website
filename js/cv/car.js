import { spot } from '../shared/play/spot.js';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const PARKED = 110;

export function createCar(stage) {
  const layer = document.createElement('canvas');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  stage.querySelector('.road-hud').before(layer);
  const ctx = layer.getContext('2d');
  const car = {
    x: 0,
    y: 0,
    w: PARKED,
    alpha: 0,
    lean: 0,
    brake: 1,
    back: 0,
    here: false,
    pop: 0.3,
    popV: 0,
    burst: 0,
    flash: 0,
  };
  let running = false;
  let last = 0;

  let dpr = 1;
  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    layer.width = Math.round(stage.clientWidth * dpr);
    layer.height = Math.round(stage.clientHeight * dpr);
  };
  fit();
  addEventListener('resize', fit);

  const paint = (colors) => {
    const w = car.w;
    const h = w * 0.62;
    const box = (bx, by, bw, bh, r, fill, outline) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, r);
      ctx.fill();
      if (!outline) return;
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = w * 0.02;
      ctx.lineJoin = 'round';
      ctx.stroke();
    };
    ctx.save();
    if (car.burst > 0) {
      ctx.globalAlpha = car.burst * 0.8;
      ctx.strokeStyle = colors.sig;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(car.x, car.y - w * 0.31, w * (0.2 + 0.55 * (1 - car.burst)), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = car.alpha;
    ctx.translate(car.x, car.y);
    ctx.rotate(car.lean);
    ctx.translate(0, -w * 0.31);
    ctx.scale(car.pop, car.pop);
    ctx.translate(0, w * 0.31);
    const lit = car.flash > 0 ? Math.abs(Math.sin(car.flash * Math.PI * 2)) : 0;
    if (lit > 0.02) {
      const pool = (cy, rx, ry, strength) => {
        ctx.save();
        ctx.translate(0, cy);
        ctx.scale(1, ry / rx);
        const light = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        light.addColorStop(0, `rgba(255, 176, 32, ${strength * lit})`);
        light.addColorStop(0.55, `rgba(255, 176, 32, ${strength * lit * 0.35})`);
        light.addColorStop(1, 'rgba(255, 176, 32, 0)');
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      pool(-h * 0.02, w * 1.7, h * 0.8, 0.42);
      pool(-h * 0.5, w * 1, h * 0.9, 0.16);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.55, h * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    box(-w * 0.5, -h * 0.32, w * 0.16, h * 0.32, h * 0.05, '#111', true);
    box(w * 0.34, -h * 0.32, w * 0.16, h * 0.32, h * 0.05, '#111', true);
    box(-w * 0.34, -h, w * 0.68, h * 0.34, h * 0.1, colors.sig, true);
    box(-w / 2, -h * 0.74, w, h * 0.54, h * 0.12, colors.sig, true);
    box(-w * 0.27, -h * 0.95, w * 0.54, h * 0.22, h * 0.06, '#16161c', true);
    const lamps = [-w * 0.45, w * 0.25];
    lamps.forEach((lx) => box(lx, -h * 0.6, w * 0.2, h * 0.1, h * 0.03, '#5a2222'));
    const glow = (amount, fill) => {
      if (amount < 0.02) return;
      ctx.globalAlpha = car.alpha * amount;
      ctx.shadowColor = fill;
      ctx.shadowBlur = w * 0.25;
      lamps.forEach((lx) => box(lx, -h * 0.6, w * 0.2, h * 0.1, h * 0.03, fill));
      ctx.shadowBlur = 0;
      ctx.globalAlpha = car.alpha;
    };
    glow(car.brake * (1 - car.back), '#ff3b3b');
    glow(car.back, '#ffffff');
    if (lit > 0.02) glow(lit, '#ffb020');
    box(-w * 0.1, -h * 0.42, w * 0.2, h * 0.08, h * 0.02, colors.fg);
    ctx.restore();
  };

  const aim = () => {
    const lane = spot.lane;
    if (!lane) return { tx: spot.px, ty: spot.py + PARKED * 0.31, tw: PARKED };
    const box = stage.getBoundingClientRect();
    const tw = lane.w * 0.14;
    const reach = lane.w * 0.6;
    const tx = clamp(
      spot.px,
      Math.max(lane.x - reach, tw),
      Math.min(lane.x + reach, innerWidth - tw)
    );
    return { tx, ty: box.top + lane.y, tw };
  };

  const frame = (now) => {
    const steps = Math.min((now - last) / 16.67, 3);
    last = now;
    const ease = (k) => 1 - Math.pow(1 - k, steps);
    const box = stage.getBoundingClientRect();
    ctx.setTransform(dpr, 0, 0, dpr, -box.left * dpr, -box.top * dpr);
    ctx.clearRect(box.left, box.top, stage.clientWidth, stage.clientHeight);
    const { tx, ty, tw } = aim();
    const here = spot.over && spot.arrived;
    if (here && !car.here) {
      car.pop = 0.4;
      car.popV = 0;
      car.burst = 1;
    }
    car.here = here;
    car.alpha += ((here ? 1 : 0) - car.alpha) * ease(here ? 0.5 : 0.3);
    car.popV = (car.popV + ((here ? 1 : 0.3) - car.pop) * 0.18 * steps) * Math.pow(0.78, steps);
    car.pop += car.popV * steps;
    car.burst = Math.max(car.burst - 0.045 * steps, 0);
    car.flash = Math.max(car.flash - 0.022 * steps, 0);
    if (car.alpha < 0.05 && !here) {
      car.x = tx;
      car.y = ty;
      car.w = tw;
    }
    const before = car.x;
    car.x += (tx - car.x) * ease(0.2);
    car.y += (ty - car.y) * ease(0.2);
    car.w += (tw - car.w) * ease(0.12);
    car.lean = clamp(car.lean + ((car.x - before) * 0.012 - car.lean) * 0.3, -0.18, 0.18);
    car.brake += ((Math.abs(spot.speed) < 0.02 ? 1 : 0) - car.brake) * ease(0.2);
    car.back += ((spot.speed < -0.02 ? 1 : 0) - car.back) * ease(0.2);
    spot.x = car.x;
    spot.y = car.y - car.w * 0.31;
    spot.shown = car.alpha > 0.2;

    if (car.alpha > 0.01 || car.burst > 0 || car.flash > 0) {
      const s = getComputedStyle(document.documentElement);
      paint({
        sig: s.getPropertyValue('--sig').trim(),
        fg: s.getPropertyValue('--fg').trim(),
        line: getComputedStyle(stage).getPropertyValue('--road-line').trim(),
      });
    }
    running = spot.over || car.alpha > 0.01 || car.burst > 0 || car.flash > 0;
    if (running) requestAnimationFrame(frame);
  };

  stage.addEventListener('click', (e) => {
    if (e.target.closest('a, button, .road-card') || !(spot.over && spot.arrived)) return;
    car.flash = 1;
    car.pop = 0.85;
    car.popV = 0;
  });

  spot.wake = () => {
    const { tx, ty, tw } = aim();
    car.x = tx;
    car.y = ty;
    car.w = tw;
    spot.x = tx;
    spot.y = ty - tw * 0.31;
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  };
}
