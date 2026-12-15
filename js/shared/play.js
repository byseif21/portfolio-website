import '../../styles/play.css';
import { initTab } from './play/tab.js';
import { initEgg } from './play/egg.js';
import { initCursor } from './play/cursor.js';
import { initNow } from './play/now.js';
import { initSmooth } from './smooth.js';

export function initPlay() {
  initTab();
  initEgg();
  initCursor();
  initNow();
  initSmooth();
}
