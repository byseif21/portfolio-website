export function renderNow(site) {
  const albums = (site.hobbies ?? [])
    .flatMap((h) => h.groups ?? [])
    .flatMap((g) => g.items ?? [])
    .filter((it) => it.label && /album/i.test(it.section ?? ''));
  const foot = document.querySelector('.foot');
  if (!albums.length || !foot) return;
  const pick = albums[Math.floor(Math.random() * albums.length)];
  const by = (pick.note ?? '').split(',')[0].trim();
  const line = document.createElement('p');
  line.className = 'now';
  line.textContent = `On repeat: ${pick.label}${by ? ` by ${by}` : ''}`;
  foot.querySelector('p').after(line);
}
