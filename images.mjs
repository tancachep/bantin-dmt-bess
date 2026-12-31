// Lấy ảnh đại diện (og:image) từ bài nguồn, chỉ ghi địa chỉ ảnh, không chép ảnh về repo.
// Dùng: node images.mjs data/2026-12-31.json [...]
import { readFileSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const curl = async (args) => (await run('curl', ['-sSL', '--max-time', '30', '--proto', '=https', '--proto-redir', '=https', '-A', 'Mozilla/5.0', ...args], { maxBuffer: 20e6 })).stdout;
// Ảnh logo, ảnh mặc định của trang thì không tính là ảnh bài.
const GENERIC = /(logo|default|no[-_]?image|noimg|placeholder|favicon)[^/]*$/i;
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#x2F;/gi, '/').replace(/&#47;/g, '/');

async function imageOf(page) {
  const html = await curl(['--fail', page]);
  const metas = html.match(/<meta\b[^>]*>/gi) || [];
  for (const key of ['og:image', 'og:image:secure_url', 'twitter:image']) {
    const tag = metas.find((m) => new RegExp(`(property|name)=["']${key}["']`, 'i').test(m));
    const value = tag?.match(/content=["']([^"']+)["']/i)?.[1];
    if (!value) continue;
    const url = new URL(decode(value), page).href.replace(/^http:/, 'https:');
    if (GENERIC.test(new URL(url).pathname) || /["<>\s]/.test(url)) continue;
    const type = await curl(['--fail', '-r', '0-1023', '-o', '/dev/null', '-w', '%{content_type}', url]).catch(() => '');
    if (/^image\/(jpe?g|png|webp|avif)/i.test(type)) return url;
  }
  return null;
}

const missing = [];
for (const file of process.argv.slice(2)) {
  const day = JSON.parse(readFileSync(file, 'utf8'));
  for (const p of day.posts) {
    if (p.image !== undefined) continue;
    for (const s of p.sources) {
      try {
        const url = await imageOf(s.url);
        if (url) { p.image = { url, credit: s.name, page: s.url }; break; }
      } catch { /* trang không mở được: thử nguồn kế tiếp */ }
    }
    if (!p.image) missing.push(`${file} ${p.id}`);
  }
  writeFileSync(file, JSON.stringify(day, null, 1) + '\n');
}
console.log(missing.length ? `Chưa có ảnh (giữ hình minh hoạ):\n${missing.join('\n')}` : 'Mọi tin đều có ảnh.');
