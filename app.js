import { check, renderMain, renderSide, renderDateline, MAX_DAYS } from './render.js';

// Tin hằng ngày đọc thẳng từ GitHub nên không cần deploy lại. Lỗi mạng thì giữ dữ liệu dựng sẵn.
const DATA = 'https://raw.githubusercontent.com/tancachep/bantin-dmt-bess/main/data/';
const $ = (s) => document.querySelector(s);
let { days, local } = JSON.parse($('#du-lieu').textContent);

function show() {
  const hash = location.hash;
  $('#main').innerHTML = renderMain(days, hash, local);
  $('#side').innerHTML = renderSide(days);
  $('.dateline').innerHTML = renderDateline(days);
  const here = hash.startsWith('#/tinh') ? '#/tinh' : hash.startsWith('#/muc/') ? hash : hash.length > 2 ? '' : '#/';
  document.querySelectorAll('.menu a').forEach((a) => {
    if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('hashchange', () => { show(); scrollTo(0, 0); });
$('#search').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = e.target.q.value.trim();
  location.hash = q ? `#/tim/${encodeURIComponent(q)}` : '#/';
});
show();

async function getJson(name) {
  const res = await fetch(DATA + name, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
}

async function refresh() {
  const names = (await getJson('index.json')).slice(0, MAX_DAYS);
  const fresh = await Promise.all(names.map(async (name) => {
    try {
      const day = await getJson(name);
      check(day, name);
      return day;
    } catch (e) { console.warn(e.message); return null; }
  }));
  // Ngày mới nhất hỏng thì giữ nguyên bản dựng sẵn.
  if (!fresh[0]) return;
  days = fresh.filter(Boolean);
  try {
    const store = await getJson('tinh-thanh.json');
    check(store, 'tinh-thanh.json');
    local = store.posts;
  } catch (e) { console.warn(e.message); }
  show();
}
refresh().catch((e) => console.warn(e.message));
