// Hình minh hoạ tự vẽ (không dùng ảnh báo chí). Chọn cảnh theo nội dung tin.
const sky = (a, b) => `<rect width="160" height="100" fill="${a}"/><rect y="38" width="160" height="30" fill="${b}"/>`;
const sun = (x, y) => `<circle cx="${x}" cy="${y}" r="14" fill="#ffd45c" opacity=".35"/><circle cx="${x}" cy="${y}" r="9" fill="#ffb300"/>`;
const hills = (c, d) => `<path d="M0 62 28 40 52 56 86 34 122 58 142 46 160 56V100H0Z" fill="${c}"/><path d="M0 68 36 54 70 70 110 52 160 68V100H0Z" fill="${d}"/>`;
const panel = (x, y, w) => `<g transform="translate(${x} ${y})"><path d="M${w * 0.14} 0H${w}L${w * 0.86} ${w * 0.4}H0Z" fill="#123f7a" stroke="#cfe3ff" stroke-width=".8"/><path d="M${w * 0.07} ${w * 0.2}H${w * 0.93}M${w * 0.43} 0 ${w * 0.29} ${w * 0.4}M${w * 0.71} 0 ${w * 0.57} ${w * 0.4}" stroke="#cfe3ff" stroke-width=".6" fill="none"/></g>`;
const rows = (list) => list.map(([x, y, w]) => panel(x, y, w)).join('');
const box = (x, y) => `<g transform="translate(${x} ${y})"><rect width="38" height="24" rx="2" fill="#f4f7f5" stroke="#31594b"/><path d="M6 4v16M12 4v16M18 4v16" stroke="#a9bdb4"/><path d="M29 4l-6 9h5l-2 8 7-11h-5Z" fill="#0a8f4f"/></g>`;

const SCENES = {
  solar: () => `${sky('#8fd0f5', '#c9ecfb')}${sun(128, 22)}${hills('#5c9c6a', '#77b255')}${rows([[14, 66, 40], [60, 66, 40], [106, 66, 40], [2, 83, 46], [54, 83, 46], [106, 83, 46]])}`,
  floating: () => `${sky('#7cc4ee', '#c4e8fa')}${sun(28, 22)}${hills('#3f7d55', '#2f6b4a')}<rect y="66" width="160" height="34" fill="#1d7fa6"/><path d="M8 72h24M120 76h30M60 96h28" stroke="#8fd3e8" stroke-width="1"/>${rows([[30, 70, 34], [66, 70, 34], [102, 70, 34], [22, 84, 34], [58, 84, 34], [94, 84, 34]])}`,
  bess: () => `${sky('#a9ddf2', '#e3f4fb')}${sun(132, 20)}${hills('#7fb08c', '#8cbf6a')}<rect y="74" width="160" height="26" fill="#c9c3b0"/>${box(12, 58)}${box(58, 58)}${box(104, 58)}${rows([[20, 86, 30], [64, 86, 30], [108, 86, 30]])}`,
  policy: () => `${sky('#0b6b45', '#0d7a4f')}<rect width="160" height="100" fill="#0b6b45"/>${sun(124, 30)}<rect x="42" y="14" width="66" height="78" rx="4" fill="#fff"/><path d="M52 28h46M52 38h46M52 48h34M52 58h46M52 68h26" stroke="#9db4a9" stroke-width="3"/><circle cx="96" cy="76" r="11" fill="#d9261c"/><path d="M90 76l4 4 8-8" stroke="#fff" stroke-width="2.5" fill="none"/>${panel(104, 70, 46)}`,
  market: () => `<rect width="160" height="100" fill="#0d4f8b"/><path d="M14 86H150M14 66H150M14 46H150M14 26H150" stroke="#fff" opacity=".18"/><path d="M22 86V64h14v22ZM48 86V54h14v32ZM74 86V60h14v26ZM100 86V42h14v44ZM126 86V30h14v56Z" fill="#ffb300"/><path d="M20 56 55 40 82 46 108 26 142 14" stroke="#7ff0b0" stroke-width="3" fill="none"/><path d="M132 12l12 1-5 11Z" fill="#7ff0b0"/>`,
  product: () => `<rect width="160" height="100" fill="#eef3f1"/><circle cx="80" cy="50" r="44" fill="#ffd45c" opacity=".35"/><rect x="34" y="20" width="40" height="62" rx="5" fill="#fff" stroke="#31594b" stroke-width="1.5"/><rect x="42" y="28" width="24" height="12" rx="2" fill="#123f7a"/><circle cx="54" cy="52" r="3" fill="#0a8f4f"/><rect x="86" y="38" width="42" height="44" rx="4" fill="#31594b"/><path d="M92 48h30M92 58h30M92 68h30" stroke="#7ff0b0" stroke-width="3"/><path d="M54 82v8h53v-8" stroke="#e07b00" stroke-width="2" fill="none"/>`,
};

export function sceneOf(p) {
  const text = `${p.title} ${p.summary}`.toLowerCase();
  if (p.topic === 'chinh-sach') return 'policy';
  if (p.topic === 'thi-truong') return 'market';
  if (p.topic === 'san-pham') return 'product';
  if (/nổi|hồ thủy điện|mặt nước/.test(text)) return 'floating';
  return p.tech === 'bess' ? 'bess' : 'solar';
}

export const art = (p) => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hình minh hoạ">${SCENES[sceneOf(p)]()}</svg>`;
