// Dùng chung cho build.mjs (kiểm tra, dựng sẵn) và trình duyệt (dựng lại từ dữ liệu mới trên GitHub).
const TOPICS = { 'chinh-sach': 'Chính sách', 'thi-truong': 'Thị trường/giá', 'du-an': 'Dự án', 'san-pham': 'Sản phẩm mới' };
const TECH = { pv: 'ĐMT', bess: 'BESS', both: 'ĐMT & BESS' };
const STATUS = { confirmed: ['đã xác nhận', 'ok'], single: ['một nguồn', 'one'], unconfirmed: ['chưa xác nhận', 'none'] };
export const MAX_DAYS = 30;
import { art } from './art.js';

export const REGIONS = {
  'Miền Bắc': ['Hà Nội', 'Hải Phòng', 'Quảng Ninh', 'Bắc Ninh', 'Hưng Yên', 'Ninh Bình', 'Phú Thọ', 'Thái Nguyên', 'Lạng Sơn', 'Cao Bằng', 'Tuyên Quang', 'Lào Cai', 'Lai Châu', 'Điện Biên', 'Sơn La'],
  'Miền Trung và Tây Nguyên': ['Thanh Hóa', 'Nghệ An', 'Hà Tĩnh', 'Quảng Trị', 'Huế', 'Đà Nẵng', 'Quảng Ngãi', 'Gia Lai', 'Đắk Lắk', 'Khánh Hòa', 'Lâm Đồng'],
  'Miền Nam': ['TP.HCM', 'Đồng Nai', 'Tây Ninh', 'Vĩnh Long', 'Đồng Tháp', 'Cần Thơ', 'Cà Mau', 'An Giang'],
};
const PROVINCES = Object.values(REGIONS).flat();
const fail = (msg) => { throw new Error(msg); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vnDate = (d) => d.split('-').reverse().join('/');
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
const num = (v) => String(v).replace('.', ',');

export function check(day, file) {
  // tinh-thanh.json: kho tin theo địa phương, không gắn với một ngày.
  const local = file === 'tinh-thanh.json';
  if (!isDate(day.date) || (!local && file !== `${day.date}.json`)) fail(`${file}: trường date phải trùng tên file`);
  if (!Array.isArray(day.posts)) fail(`${file}: thiếu posts`);
  if (!day.posts.length && !day.note) fail(`${file}: ngày không có tin phải ghi note`);
  const ids = new Set();
  for (const p of day.posts) {
    const at = `${file} / ${p.id}`;
    if (!/^[a-z0-9-]+$/.test(p.id || '') || ids.has(p.id)) fail(`${at}: id sai hoặc trùng`);
    ids.add(p.id);
    if (!isDate(p.date) || p.date > day.date) fail(`${at}: ngày sai`);
    if (p.province ? !PROVINCES.includes(p.province) : local) fail(`${at}: tỉnh thành sai`);
    if (!TOPICS[p.topic]) fail(`${at}: topic sai`);
    if (!TECH[p.tech]) fail(`${at}: tech sai`);
    if (!STATUS[p.status]) fail(`${at}: status sai`);
    if (!p.title || !p.summary) fail(`${at}: thiếu tiêu đề hoặc tóm tắt`);
    if (!p.sources?.length || p.sources.some((s) => !s.name || !/^https:\/\/[^\s"<>]+$/.test(s.url))) fail(`${at}: cần nguồn https`);
    const im = p.image;
    if (im && !(/^https:\/\/[^\s"<>]+$/.test(im.url || '') && /^https:\/\/[^\s"<>]+$/.test(im.page || '') && im.credit)) fail(`${at}: ảnh sai`);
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

const link = (p) => `#/bai/${p.day}/${p.id}`;
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const slug = (s) => fold(s).replace(/[^a-z0-9]+/g, '-');
const provinceLink = (name) => `#/tinh/${slug(name)}`;
const badge = (p) => `<span class="st ${STATUS[p.status][1]}">${STATUS[p.status][0]}</span>`;
const meta = (p) => `<div class="meta"><time datetime="${p.date}">${vnDate(p.date)}</time> · ${TECH[p.tech]}${p.province ? ` · <a href="${provinceLink(p.province)}">${p.province}</a>` : ''} ${badge(p)}</div>`;
const title = (p, tag = 'h3') => `<${tag}><a href="${link(p)}">${esc(p.title)}</a></${tag}>`;
// Ảnh lấy từ bài nguồn (chỉ dẫn link). Ảnh hỏng thì lộ hình minh hoạ nằm bên dưới.
// Địa chỉ ảnh không tải được trên máy người xem, app.js ghi vào đây.
export const broken = new Set();
const hasPhoto = (p) => Boolean(p.image) && !broken.has(p.image.url);
// Tin chính ưu tiên tin có ảnh thật, không có thì lấy tin đầu danh sách.
const pickLead = (list) => list.find((p) => p.day === list[0].day && hasPhoto(p)) || list.find(hasPhoto) || list[0];
const photo = (p) => hasPhoto(p) ? `<img src="${esc(p.image.url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.pic').classList.add('nophoto');this.remove()">` : '';
const credit = (p) => hasPhoto(p) ? `<small class="credit">Ảnh: <a href="${esc(p.image.page)}" target="_blank" rel="noopener noreferrer">${esc(p.image.credit)}</a></small>` : '';
const thumb = (p) => `<div class="pic"><a class="thumb" href="${link(p)}" tabindex="-1" aria-hidden="true">${art(p)}${photo(p)}</a>${credit(p)}</div>`;
const head = (text, href) => `<h2 class="sec">${href ? `<a href="${href}">${esc(text)} »</a>` : esc(text)}</h2>`;
const item = (p) => `<article class="item">${thumb(p)}<div>${title(p)}${meta(p)}<p>${esc(p.summary)}</p></div></article>`;

// Gộp các ngày thành một danh sách tin, mới nhất trước, giữ thứ tự biên tập trong từng ngày.
export const flatten = (days) => days.slice(0, MAX_DAYS).flatMap((d) => d.posts.map((p) => ({ ...p, day: d.date })));

function home(posts) {
  if (!posts.length) return '<p class="note">Chưa có tin.</p>';
  const lead = pickLead(posts);
  const rest = posts.filter((p) => p !== lead);
  const top = rest.slice(0, 4);
  const sections = Object.entries(TOPICS).map(([key, name]) => {
    const list = posts.filter((p) => p.topic === key);
    if (!list.length) return '';
    const first = pickLead(list);
    const more = list.filter((p) => p !== first);
    return `<section class="block">${head(name, `#/muc/${key}`)}${title(first)}<div class="split"><div>${thumb(first)}${meta(first)}</div>
<ul>${more.slice(0, 4).map((p) => `<li><a href="${link(p)}">${esc(p.title)}</a></li>`).join('') || `<li class="plain">${esc(first.summary)}</li>`}</ul></div></section>`;
  }).join('');
  return `<section class="lead">${head('Tin nổi bật')}${thumb(lead)}${title(lead)}${meta(lead)}<p>${esc(lead.summary)} <a href="${link(lead)}">Xem tiếp</a></p></section>
<section class="quad">${top.map((p) => `<article>${thumb(p)}${title(p)}</article>`).join('')}</section>${sections}`;
}

const sources = (p) => `<ul class="src">${p.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a></li>`).join('')}</ul>`;

function article(posts, day, id) {
  const p = posts.find((x) => x.day === day && x.id === id);
  if (!p) return '<p class="note">Không tìm thấy bài này. <a href="#/">Về trang chủ</a></p>';
  const related = posts.filter((x) => x.topic === p.topic && x !== p).slice(0, 4);
  return `<article class="full">${head(TOPICS[p.topic], `#/muc/${p.topic}`)}<h1>${esc(p.title)}</h1>${meta(p)}
<p class="sapo">${esc(p.summary)}</p><figure class="cover pic"><div class="thumb">${art(p)}${photo(p)}</div>${p.image ? `<figcaption class="credit">Ảnh: <a href="${esc(p.image.page)}" target="_blank" rel="noopener noreferrer">${esc(p.image.credit)}</a></figcaption>` : ''}<figcaption class="drawn">Hình minh hoạ, không phải ảnh hiện trường.</figcaption></figure>
${visual(p.visual, p.tech)}${p.caveat ? `<p class="caveat"><b>Lưu ý:</b> ${esc(p.caveat)}</p>` : ''}<h4>Nguồn</h4>${sources(p)}</article>
${related.length ? `<section class="block">${head('Tin cùng chuyên mục')}${related.map(item).join('')}</section>` : ''}`;
}


const newest = (a, b) => b.date.localeCompare(a.date);

// Trang tỉnh thành: gồm kho tin địa phương và tin hằng ngày có ghi tỉnh.
function provinces(all, key) {
  const tagged = all.filter((p) => p.province).sort(newest);
  const count = (name) => tagged.filter((p) => p.province === name).length;
  const picker = Object.entries(REGIONS).map(([region, names]) => `<section class="region"><h3>${region}</h3><div class="provs">${names.map((n) => `<a href="${provinceLink(n)}"${slug(n) === key ? ' aria-current="page"' : ''}${count(n) ? '' : ' class="zero"'}>${n}${count(n) ? ` <b>${count(n)}</b>` : ''}</a>`).join('')}</div></section>`).join('');
  const name = PROVINCES.find((n) => slug(n) === key);
  const body = name
    ? `${head(name, '#/tinh')}${tagged.filter((p) => p.province === name).map(item).join('') || '<p class="note">Chưa tìm thấy tin từ 01/12/2026.</p>'}`
    : Object.entries(REGIONS).map(([region, names]) => `${head(region)}${tagged.filter((p) => names.includes(p.province)).map(item).join('') || '<p class="note">Chưa có tin.</p>'}`).join('');
  return `${name ? body : ''}${head('Chọn tỉnh, thành')}<p class="note">Tin và chính sách từ 01/12/2026. Số bên cạnh là số tin.</p>${picker}${name ? '' : body}`;
}

export function renderMain(days, hash = '', local = []) {
  const posts = flatten(days);
  const all = [...posts, ...local.map((p) => ({ ...p, day: 'tinh' }))];
  const [, kind, a, b] = hash.split('/');
  if (kind === 'bai') return article(all, a, b);
  if (kind === 'tinh') return provinces(all, a);
  if (kind === 'muc' && TOPICS[a]) {
    const list = posts.filter((p) => p.topic === a);
    return `${head(TOPICS[a])}${list.map(item).join('') || '<p class="note">Chưa có tin thuộc chuyên mục này.</p>'}`;
  }
  if (kind === 'tim') {
    let q = '';
    try { q = decodeURIComponent(a || ''); } catch { /* địa chỉ gõ tay sai mã */ }
    const list = all.filter((p) => fold(`${p.title} ${p.summary} ${p.province || ''}`).includes(fold(q)));
    return `${head(`Kết quả tìm: ${q}`)}${list.map(item).join('') || '<p class="note">Không có tin phù hợp.</p>'}`;
  }
  const near = all.filter((p) => p.province).sort(newest).slice(0, 5);
  return `${home(posts)}${near.length ? `<section class="block">${head('Tỉnh thành', '#/tinh')}${near.map(item).join('')}</section>` : ''}`;
}

export function renderSide(days) {
  const posts = flatten(days);
  const stats = posts.filter((p) => p.visual?.type === 'stat').slice(0, 4);
  return `<section>${head('Tin mới nhất')}<ul class="latest">${posts.slice(0, 6).map((p) => `<li><a href="${link(p)}">${esc(p.title)}</a><time>${vnDate(p.date)}</time></li>`).join('')}</ul></section>
${stats.length ? `<section>${head('Con số đáng chú ý')}${stats.map((p) => `<a class="num" href="${link(p)}"><strong>${esc(p.visual.value)} ${esc(p.visual.unit || '')}</strong><span>${esc(p.visual.caption || p.title)}</span></a>`).join('')}</section>` : ''}
<section>${head('Cách đọc nhãn')}<p class="legend"><span class="st ok">đã xác nhận</span> Văn bản gốc hoặc hai nguồn độc lập.</p><p class="legend"><span class="st one">một nguồn</span> Mới có một nguồn thứ cấp.</p><p class="legend"><span class="st none">chưa xác nhận</span> Dự kiến hoặc chưa kiểm được.</p></section>`;
}

export function renderDateline(days) {
  const d = days[0];
  const [y, m, n] = d.date.split('-').map(Number);
  const thu = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][new Date(Date.UTC(y, m - 1, n)).getUTCDay()];
  return `${thu} ${vnDate(d.date)}${d.checkedAt ? ` · cập nhật ${esc(d.checkedAt)}` : ''}${d.note ? ` · ${esc(d.note)}` : ''}`;
}

export const renderNav = () => [['', 'Trang chủ'], ...Object.entries(TOPICS)].map(([k, l]) => `<a href="#/${k ? `muc/${k}` : ''}">${l}</a>`).join('') + '<a href="#/tinh">Tỉnh thành</a>';
