// Kiểm tra data/*.json, ghi data/index.json và dựng dist/. Dữ liệu sai thì dừng với mã lỗi.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { check, renderMain, renderSide, renderDateline, renderNav, MAX_DAYS } from './render.js';

const fail = (msg) => { console.error('LỖI DỮ LIỆU: ' + msg); process.exit(1); };
const files = readdirSync('data').filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse();
if (!files.length) fail('không có file dữ liệu');
const days = files.map((f) => {
  try {
    const day = JSON.parse(readFileSync(`data/${f}`, 'utf8'));
    check(day, f);
    return day;
  } catch (e) { fail(`${f}: ${e.message}`); }
});

// Trình duyệt đọc danh sách này để biết cần tải những ngày nào.
writeFileSync('data/index.json', JSON.stringify(files.slice(0, MAX_DAYS)) + '\n');

mkdirSync('dist', { recursive: true });
const recent = days.slice(0, MAX_DAYS);
let local = [];
try {
  const store = JSON.parse(readFileSync('data/tinh-thanh.json', 'utf8'));
  check(store, 'tinh-thanh.json');
  local = store.posts;
} catch (e) { fail(`tinh-thanh.json: ${e.message}`); }
const parts = { NAV: renderNav(), DATE: renderDateline(recent), MAIN: renderMain(recent, '', local), SIDE: renderSide(recent), DATA: JSON.stringify({ days: recent, local }).replaceAll('<', '\\u003c') };
writeFileSync('dist/index.html', readFileSync('template.html', 'utf8').replace(/<!--(NAV|DATE|MAIN|SIDE|DATA)-->/g, (_, k) => parts[k]));
for (const f of ['style.css', 'app.js', 'render.js', 'art.js']) copyFileSync(f, `dist/${f}`);
for (const f of readdirSync('icons')) copyFileSync(`icons/${f}`, `dist/${f}`);
writeFileSync('dist/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log(`OK: ${days.length} ngày, ${days[0].posts.length} tin ngày ${days[0].date}`);
