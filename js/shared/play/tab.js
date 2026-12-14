export function initTab() {
  let saved = document.title;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      saved = document.title;
      document.title = "Come back, I'm still here";
    } else {
      document.title = saved;
    }
  });
}
