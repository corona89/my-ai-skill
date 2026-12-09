// 색 유틸: 파싱 · sRGB↔OKLab · ΔE · 결정적 응집 군집(기획서 §8.3 c) · WCAG 대비 · 최소 명도 보정
export function parseColor(c) {
  if (c == null) return null; c = String(c).trim().toLowerCase();
  if (c === 'transparent') return [0, 0, 0, 0];
  let m = c.match(/^#([0-9a-f]{3,8})$/);
  if (m) { let h = m[1]; if (h.length <= 4) h = [...h].map(x => x + x).join('');
    const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1]; }
  m = c.match(/^rgba?\(([^)]+)\)$/);
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean); const v = p.map((x, i) => x.endsWith('%') ? (i < 3 ? parseFloat(x) * 2.55 : parseFloat(x) / 100) : parseFloat(x)); return [v[0], v[1], v[2], v[3] ?? 1]; }
  return null;
}
const clamp = (v, a = 0, b = 255) => Math.min(b, Math.max(a, v));
export const toHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.round(clamp(v)).toString(16).padStart(2, '0')).join('');
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const unlin = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export function toOklab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
export function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [unlin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), unlin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), unlin(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)].map(v => clamp(v));
}
export const deltaE = (c1, c2) => { const a = toOklab(c1), b = toOklab(c2); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
export const chroma = c => { const [, a, b] = toOklab(c); return Math.hypot(a, b); };
export const lightness = c => toOklab(c)[0];
/** 반투명 색을 배경 위에 합성 */
export const over = (fg, bg) => { const a = fg[3] ?? 1; return [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a)).concat(1); };
export const mix = (c1, c2, t) => [0, 1, 2].map(i => c1[i] * (1 - t) + c2[i] * t).concat(1);

/** 가중 색 목록 → ΔE(OKLab) 임계 이하끼리 응집 병합. 결정적(입력 순서와 무관하게 무게순 처리) */
export function cluster(entries, threshold = 0.04) {
  const items = entries.filter(e => e.rgb && e.weight > 0).map(e => ({ ...e, lab: toOklab(e.rgb) })).sort((a, b) => b.weight - a.weight || toHex(a.rgb).localeCompare(toHex(b.rgb)));
  const out = [];
  for (const it of items) {
    let best = null, bd = Infinity;
    for (const c of out) { const d = Math.hypot(...c.lab.map((v, i) => v - it.lab[i])); if (d < bd) { bd = d; best = c; } }
    if (best && bd <= threshold) { best.weight += it.weight; best.roles[it.role] = (best.roles[it.role] || 0) + it.weight; best.count++; }
    else out.push({ rgb: it.rgb.slice(0, 3), lab: it.lab, weight: it.weight, roles: { [it.role]: it.weight }, count: 1 });
  }
  return out.sort((a, b) => b.weight - a.weight).map(c => ({ hex: toHex(c.rgb), rgb: c.rgb, weight: +c.weight.toFixed(2), roles: c.roles, count: c.count, chroma: +chroma(c.rgb).toFixed(3), L: +lightness(c.rgb).toFixed(3) }));
}

const rl = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const contrast = (a, b) => { const x = rl(a), y = rl(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** fg 의 OKLab 명도만 최소한으로 움직여 bg 대비 min 이상 → { rgb, changed, from, to } */
export function ensureContrast(fg, bg, min = 4.5) {
  const c0 = contrast(fg, bg); if (c0 >= min) return { rgb: fg.slice(0, 3), changed: false, ratio: +c0.toFixed(2) };
  const [L, a, b] = toOklab(fg); const dir = lightness(bg) > 0.6 ? -1 : 1;
  for (let step = 1; step <= 100; step++) {
    for (const s of [dir, -dir]) {
      const L2 = L + s * step * 0.01; if (L2 < 0 || L2 > 1) continue;
      const rgb = fromOklab([L2, a, b]); const r = contrast(rgb, bg);
      if (r >= min) return { rgb, changed: true, ratio: +r.toFixed(2), from: toHex(fg), to: toHex(rgb) };
    }
  }
  const bw = contrast([0, 0, 0], bg) > contrast([255, 255, 255], bg) ? [0, 0, 0] : [255, 255, 255];
  return { rgb: bw, changed: true, ratio: +contrast(bw, bg).toFixed(2), from: toHex(fg), to: toHex(bw) };
}
/** CIELAB ΔE76 (M1 지표용) */
export function lab76(c) {
  const [R, G, B] = c.map(lin).slice(0, 3);
  let x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, y = 0.2126 * R + 0.7152 * G + 0.0722 * B, z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; x = f(x); y = f(y); z = f(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const deltaE76 = (a, b) => { const p = lab76(a), q = lab76(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
