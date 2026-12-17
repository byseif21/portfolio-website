// plays one short stretch of a track, between its start and end, fading in and out.
// only one clip plays at a time.
const FADE = 0.5; // seconds
const LOUD = 0.85;
const DEFAULT_LENGTH = 20; // seconds, when a track has no end

export function createClipPlayer() {
  let audio = null;
  let current = null;
  let frame = 0;
  let done = null;

  function release(a) {
    cancelAnimationFrame(frame);
    if (audio === a) {
      audio = null;
      current = null;
      const cb = done;
      done = null;
      cb?.();
    }
  }

  function stop() {
    const a = audio;
    if (!a) return;
    const from = a.volume;
    const t0 = performance.now();
    release(a);
    const fade = (now) => {
      const k = Math.min(1, (now - t0) / 200);
      a.volume = from * (1 - k);
      if (k < 1) requestAnimationFrame(fade);
      else a.pause();
    };
    requestAnimationFrame(fade);
  }

  // resolves true once the clip is playing, false when the browser or the file said no.
  async function play(item, onDone) {
    stop();
    const start = Math.max(0, Number(item.start) || 0);
    const end = Number(item.end) > start ? Number(item.end) : start + DEFAULT_LENGTH;
    const a = new Audio();
    a.preload = 'auto';
    a.volume = 0;
    audio = a;
    current = item;
    done = onDone ?? null;
    try {
      a.src = item.audio;
      await new Promise((resolve, reject) => {
        if (a.readyState >= 1) resolve();
        a.addEventListener('loadedmetadata', resolve, { once: true });
        a.addEventListener('error', reject, { once: true });
      });
      if (audio !== a) return false;
      a.currentTime = start;
      await a.play();
    } catch {
      release(a);
      return false;
    }
    if (audio !== a) {
      a.pause();
      return false;
    }
    const tick = () => {
      if (audio !== a) return;
      const t = a.currentTime;
      if (t >= end || a.ended) {
        a.pause();
        release(a);
        return;
      }
      a.volume = LOUD * Math.max(0, Math.min(1, (t - start) / FADE, (end - t) / FADE));
      frame = requestAnimationFrame(tick);
    };
    tick();
    return true;
  }

  return { play, stop, playing: () => audio !== null, current: () => current };
}
