import { check, renderFeed } from './render.js';

// Tin hằng ngày đọc thẳng từ GitHub nên không cần deploy lại. Lỗi mạng thì giữ bản dựng sẵn.
const DATA = 'https://raw.githubusercontent.com/tancachep/bantin-dmt-bess/main/data/';
const chips = document.querySelectorAll('.chips button');
let filter = 'all';

function apply() {
  chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.f === filter)));
  let shown = 0;
  document.querySelectorAll('.day').forEach((day) => {
    let n = 0;
    day.querySelectorAll('.card').forEach((card) => {
      card.hidden = filter !== 'all' && card.dataset.topic !== filter;
      if (!card.hidden) n++;
    });
    day.hidden = filter !== 'all' && n === 0;
    shown += n;
  });
  document.querySelector('.empty').hidden = filter === 'all' || shown > 0;
}
chips.forEach((b) => b.addEventListener('click', () => { filter = b.dataset.f; apply(); }));

async function getJson(name) {
  const res = await fetch(DATA + name, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
}

async function refresh() {
  const names = await getJson('index.json');
  const days = await Promise.all(names.map(async (name) => {
    try {
      const day = await getJson(name);
      check(day, name);
      return day;
    } catch (e) { console.warn(e.message); return null; }
  }));
  // Ngày mới nhất hỏng thì giữ nguyên bản dựng sẵn.
  if (!days[0]) return;
  document.querySelector('#feed').innerHTML = renderFeed(days.filter(Boolean));
  apply();
}
refresh().catch((e) => console.warn(e.message));
