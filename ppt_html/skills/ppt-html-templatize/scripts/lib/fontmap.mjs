// 폰트 대체(§8.9-4): 원본 폰트 이름은 provenance 에만 기록하고, 템플릿에는 레지스트리의 OFL 폰트만 쓴다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const REGISTRY = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'font-registry.json'), 'utf8')).fonts;
const byFamily = new Map(REGISTRY.map(f => [f.family.toLowerCase(), f]));
const ALIAS = { pretendard: 'Pretendard Variable', 'noto sans cjk kr': 'Noto Sans KR', 'noto serif cjk kr': 'Noto Serif KR', 'nanumgothiccoding': 'Nanum Gothic Coding', 'source sans pro': 'Pretendard Variable', 'source sans 3': 'Pretendard Variable',
  'helvetica neue': 'Pretendard Variable', helvetica: 'Pretendard Variable', arial: 'Pretendard Variable', inter: 'Pretendard Variable', roboto: 'Pretendard Variable', 'segoe ui': 'Pretendard Variable', 'apple sd gothic neo': 'Pretendard Variable', 'malgun gothic': 'Pretendard Variable',
  georgia: 'Noto Serif KR', 'times new roman': 'Noto Serif KR', times: 'Noto Serif KR', palatino: 'Noto Serif KR', garamond: 'Cormorant Garamond', 'eb garamond': 'Cormorant Garamond', lato: 'Pretendard Variable', 'open sans': 'Pretendard Variable', montserrat: 'Pretendard Variable',
  'league gothic': 'Bebas Neue', oswald: 'Bebas Neue', 'news cycle': 'Pretendard Variable', quicksand: 'Gowun Dodum', 'source code pro': 'JetBrains Mono', menlo: 'JetBrains Mono', monaco: 'JetBrains Mono', consolas: 'JetBrains Mono', courier: 'JetBrains Mono', 'courier new': 'JetBrains Mono', 'fira code': 'JetBrains Mono', 'sf mono': 'JetBrains Mono' };
const GENERIC = { sans: 'Pretendard Variable', serif: 'Noto Serif KR', mono: 'JetBrains Mono' };
export function kindOf(families) { const s = String(families || '').toLowerCase(); return /monospace|mono|code|courier|consolas|menlo/.test(s) ? 'mono' : /(^|,|\s)serif|georgia|times|myeongjo|batang|garamond|palatino|명조|바탕/.test(s.replace(/sans-serif/g, '')) ? 'serif' : 'sans'; }
/** families(computed font-family 문자열) → { family, entry, original, replaced, reason } */
export function mapFont(families) {
  const list = String(families || '').split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  const original = list[0] || null;
  for (const f of list) { const e = byFamily.get(f.toLowerCase()); if (e) return { family: e.family, entry: e, original, replaced: f !== original, reason: f === original ? '레지스트리 OFL 폰트' : `목록의 '${f}' 사용` }; }
  for (const f of list) { const a = ALIAS[f.toLowerCase()]; if (a) { const e = byFamily.get(a.toLowerCase()); return { family: e.family, entry: e, original, replaced: true, reason: `'${f}' → 유사 OFL 폰트` }; } }
  const k = kindOf(families); const e = byFamily.get(GENERIC[k].toLowerCase());
  return { family: e.family, entry: e, original, replaced: true, reason: `알 수 없는 폰트 → ${k} 기본 OFL 폰트` };
}
export function stack(family, kind) { const tail = kind === "mono" ? ["Nanum Gothic Coding", "ui-monospace", "monospace"] : kind === "serif" ? ["Noto Serif KR", "serif"] : ["Pretendard Variable", "Noto Sans KR", "sans-serif"]; const q = f => /^(ui-monospace|monospace|serif|sans-serif)$/.test(f) ? f : `"${f}"`; return [...new Set([family, ...tail])].map(q).join(", "); }
