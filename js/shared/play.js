import '../../styles/play.css';
import { initTab } from './play/tab.js';
import { initEgg } from './play/egg.js';
import { initCursor } from './play/cursor.js';
import { initNow } from './play/now.js';
import { initSmooth, smooth } from './smooth.js';

export function initPlay() {
  initTab();
  initEgg();
  initCursor();
  initNow();
  initSmooth();
  document.querySelector('.totop')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (smooth.lenis) smooth.lenis.scrollTo(0, { duration: 1.4 });
    else scrollTo({ top: 0 });
  });
}
