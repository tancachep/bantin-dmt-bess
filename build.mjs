// Kiểm tra data/*.json rồi dựng dist/index.html. Dữ liệu sai thì dừng, để Netlify giữ bản cũ.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';

const TOPICS = { 'chinh-sach': 'Chính sách', 'thi-truong': 'Thị trường/giá', 'du-an': 'Dự án', 'san-pham': 'Sản phẩm mới' };
const TECH = { pv: 'ĐMT', bess: 'BESS', both: 'ĐMT & BESS' };
const STATUS = { confirmed: ['đã xác nhận', 'ok'], single: ['một nguồn', 'one'], unconfirmed: ['chưa xác nhận', 'none'] };
const MAX_DAYS = 30;

const fail = (msg) => { console.error('LỖI DỮ LIỆU: ' + msg); process.exit(1); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vnDate = (d) => d.split('-').reverse().join('/');
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
const num = (v) => String(v).replace('.', ',');

function check(day, file) {
  if (!isDate(day.date) || file !== `${day.date}.json`) fail(`${file}: trường date phải trùng tên file`);
  if (!Array.isArray(day.posts)) fail(`${file}: thiếu posts`);
  if (!day.posts.length && !day.note) fail(`${file}: ngày không có tin phải ghi note`);
  const ids = new Set();
  for (const p of day.posts) {
    const at = `${file} / ${p.id}`;
    if (!/^[a-z0-9-]+$/.test(p.id || '') || ids.has(p.id)) fail(`${at}: id sai hoặc trùng`);
    ids.add(p.id);
    if (!isDate(p.date) || p.date > day.date) fail(`${at}: ngày sai`);
    if (!TOPICS[p.topic]) fail(`${at}: topic sai`);
    if (!TECH[p.tech]) fail(`${at}: tech sai`);
    if (!STATUS[p.status]) fail(`${at}: status sai`);
    if (!p.title || !p.summary) fail(`${at}: thiếu tiêu đề hoặc tóm tắt`);
    if (!p.sources?.length || p.sources.some((s) => !s.name || !/^https:\/\/[^\s"<>]+$/.test(s.url))) fail(`${at}: cần nguồn https`);
    const v = p.visual;
    if (v && v.type === 'bars' && !(v.bars?.length && v.bars.every((b) => b.label && Number.isFinite(b.value) && b.value >= 0))) fail(`${at}: biểu đồ sai`);
    if (v && v.type === 'stat' && !v.value) fail(`${at}: thẻ số sai`);
    if (v && !['bars', 'stat'].includes(v.type)) fail(`${at}: loại hình sai`);
  }
}

function visual(v, tech) {
  if (!v) return '';
  const tone = tech === 'bess' ? 'bess' : 'pv';
  if (v.type === 'stat') {
    return `<figure class="stat ${tone}"><strong>${esc(v.value)}</strong> <span>${esc(v.unit || '')}</span><figcaption>${esc(v.caption || '')}</figcaption></figure>`;
  }
  const max = Math.max(...v.bars.map((b) => b.value)) || 1;
  const rows = v.bars.map((b) => `<div class="row"><span class="lb">${esc(b.label)}</span><span class="tr"><i style="width:${(b.value / max * 100).toFixed(1)}%"></i></span><span class="vl">${esc(num(b.value) + (v.unit || ''))}</span></div>`).join('');
  return `<figure class="bars ${tone}"><figcaption>${esc(v.title || '')}</figcaption>${rows}</figure>`;
}

const card = (p) => `<article class="card" data-topic="${p.topic}">
<header><span class="av ${p.tech}" aria-hidden="true">${p.tech === 'pv' ? '☀' : p.tech === 'bess' ? '▮' : '⚡'}</span><div><b>${TOPICS[p.topic]} · ${TECH[p.tech]}</b><time datetime="${p.date}">${vnDate(p.date)}</time></div><span class="st ${STATUS[p.status][1]}">${STATUS[p.status][0]}</span></header>
<h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${p.caveat ? `<p class="caveat"><b>Lưu ý:</b> ${esc(p.caveat)}</p>` : ''}${visual(p.visual, p.tech)}
<footer>Nguồn: ${p.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>`).join(' · ')}</footer></article>`;

const files = readdirSync('data').filter((f) => f.endsWith('.json')).sort().reverse();
if (!files.length) fail('không có file dữ liệu');
const days = files.map((f) => {
  let day;
  try { day = JSON.parse(readFileSync(`data/${f}`, 'utf8')); } catch (e) { fail(`${f}: ${e.message}`); }
  check(day, f);
  return day;
});

const feed = days.slice(0, MAX_DAYS).map((d) => `<section class="day"><h2>Bản tin ngày ${vnDate(d.date)}${d.checkedAt ? ` · cập nhật ${esc(d.checkedAt)}` : ''}</h2>${d.note ? `<p class="daynote">${esc(d.note)}</p>` : ''}${d.posts.map(card).join('\n')}</section>`).join('\n');
const chips = [['all', 'Tất cả'], ...Object.entries(TOPICS)].map(([k, l], i) => `<button type="button" data-f="${k}" aria-pressed="${i === 0}">${l}</button>`).join('');

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', readFileSync('template.html', 'utf8').replace('<!--CHIPS-->', () => chips).replace('<!--FEED-->', () => feed));
copyFileSync('style.css', 'dist/style.css');
copyFileSync('app.js', 'dist/app.js');
writeFileSync('dist/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log(`OK: ${days.length} ngày, ${days[0].posts.length} tin ngày ${days[0].date}`);
