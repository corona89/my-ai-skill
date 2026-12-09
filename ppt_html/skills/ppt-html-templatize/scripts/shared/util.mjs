// 생성물 — tools/bundle.mjs 가 skills/ppt-html-make/scripts/lib/util.mjs 에서 복사(직접 수정 금지)
// 공용 유틸 (Node >= 18, 외부 의존성 없음)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '0.1.0';
export const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const BUNDLED_TEMPLATES = path.join(SKILL_ROOT, 'assets', 'templates');
export const EXIT = { OK: 0, FAIL: 1, NODEP: 2, INPUT: 3 };

export const LAYOUTS = ['cover', 'toc', 'content', 'two-col', 'data', 'quote', 'closing'];
export const ROLES = ['kicker', 'title', 'body', 'card', 'chart', 'quote', 'deco'];
export const ANIM_NAMES = ['fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right', 'zoom-in', 'pop', 'blur-in', 'wipe-right', 'wipe-up',
  'flip-up', 'glitch', 'stamp', 'type', 'grow-x', 'grow-y', 'drop', 'skew-in', 'pixel', 'rise'];
// L1 = PPTX 와 거의 1:1 (기획서 §6.2), L2 = 근사/HTML 전용
export const ANIM_L1 = ['fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right', 'zoom-in', 'wipe-right', 'wipe-up', 'grow-x', 'grow-y', 'drop', 'rise'];
export const L2_TO_L1 = { 'blur-in': 'fade', glitch: 'fade', type: 'wipe-right', pop: 'zoom-in', stamp: 'zoom-in', 'flip-up': 'fade-up', pixel: 'fade', 'skew-in': 'fade-right' };
export const TRANSITIONS = ['fade', 'slide', 'rise', 'zoom', 'wipe', 'none'];
export const INTENSITY = {
  calm: { durMul: 0.8, stagger: 60, stepsMin: Infinity, morph: false, l2: false, maxTotal: 2.0, maxEls: 6 },
  standard: { durMul: 1.0, stagger: null, stepsMin: 4, morph: true, l2: true, maxTotal: 3.0, maxEls: 8 },
  max: { durMul: 1.15, stagger: 120, stepsMin: 3, morph: true, l2: true, maxTotal: 3.5, maxEls: 12, cycleTransitions: ['slide', 'rise', 'zoom'] },
};
export const LIMITS = { titleChars: 28, titleLines: 2, bullets: 6, bulletChars: 40, kpis: 4, minFontPx: 28 };

export class InputError extends Error { constructor(msg) { super(msg); this.code = EXIT.INPUT; } }
export class DepError extends Error { constructor(msg) { super(msg); this.code = EXIT.NODEP; } }

/** 아주 단순한 인자 파서: --k v, --k=v, --flag, 위치 인자 */
export function parseArgs(argv, flags = []) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const k = eq > 0 ? a.slice(2, eq) : a.slice(2);
      if (eq > 0) out[k] = a.slice(eq + 1);
      else if (flags.includes(k) || i + 1 >= argv.length || argv[i + 1].startsWith('--')) out[k] = true;
      else out[k] = argv[++i];
    } else if (a === '-o') out.o = argv[++i];
    else out._.push(a);
  }
  return out;
}

export const readJSON = p => JSON.parse(fs.readFileSync(p, 'utf8'));
export const exists = p => { try { fs.accessSync(p); return true; } catch { return false; } };

export function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
/** 텍스트 → 안전한 HTML: 이스케이프 후 줄바꿈(\n)→<br>, **굵게**→<strong> 만 허용 */
export function inline(s) {
  return escapeHtml(s).replace(/\r?\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}
export const plain = s => String(s ?? '').replace(/\*\*/g, '').replace(/\r?\n/g, ' ');

export function slugify(s) {
  const slug = String(s || '').toLowerCase().normalize('NFC')
    .replace(/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/g, '');
  return slug || 'deck';
}

/** 덮어쓰지 않는 출력 폴더: ./ppt-out/<slug>/ → 있으면 <slug>-2, -3 … */
export function uniqueDir(base, slug) {
  let d = path.join(base, slug), n = 2;
  while (exists(d) && fs.readdirSync(d).length) d = path.join(base, `${slug}-${n++}`);
  return d;
}
/** 덮어쓰지 않는 파일 경로: deck.html → deck-2.html … */
export function uniqueFile(p) {
  if (!exists(p)) return p;
  const { dir, name, ext } = path.parse(p); let n = 2, q;
  do q = path.join(dir, `${name}-${n++}${ext}`); while (exists(q));
  return q;
}

export function levenshtein(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** CSS 시간 문자열 → 초 */
export function toSeconds(v, dflt = 0.8) {
  const s = String(v || '').trim(); const n = parseFloat(s);
  if (!Number.isFinite(n)) return dflt;
  return s.endsWith('ms') ? n / 1000 : n;
}
/** theme.css 의 :root 블록에서 변수 읽기(첫 번째 :root 블록 기준, 정적 근사) */
export function readCssVars(css) {
  const vars = {}; const re = /:root\s*\{([^}]*)\}/g; let m;
  while ((m = re.exec(css))) for (const d of m[1].split(';')) { const i = d.indexOf(':'); if (i > 0) { const k = d.slice(0, i).trim(); if (k.startsWith('--')) vars[k] = d.slice(i + 1).trim(); } }
  return vars;
}

// WCAG 대비율 (hex/rgb 만, 그 외는 null)
export function parseColor(c) {
  c = String(c || '').trim().toLowerCase();
  let m = c.match(/^#([0-9a-f]{3,8})$/);
  if (m) { let h = m[1]; if (h.length <= 4) h = [...h].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? [parseInt(h.slice(6, 8), 16) / 255] : [1]); }
  m = c.match(/^rgba?\(([^)]+)\)$/);
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p[3] ?? 1]; }
  if (c === 'white') return [255, 255, 255, 1]; if (c === 'black') return [0, 0, 0, 1];
  return null;
}
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
export function contrast(fg, bg) {
  const a = parseColor(fg), b = parseColor(bg); if (!a || !b) return null;
  const blend = a[3] < 1 ? a.slice(0, 3).map((v, i) => v * a[3] + b[i] * (1 - a[3])) : a;
  const L1 = lum(blend), L2 = lum(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

export function out(obj, asJson = true) { process.stdout.write((asJson ? JSON.stringify(obj, null, 2) : String(obj)) + '\n'); }
