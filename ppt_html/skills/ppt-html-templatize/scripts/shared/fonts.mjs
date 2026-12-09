// 생성물 — tools/bundle.mjs 가 skills/ppt-html-make/scripts/lib/fonts.mjs 에서 복사(직접 수정 금지)
// 한글 시스템 폰트 폴백 접미사 규칙 (기획서 §7.4, 사용자 결정: mac/Linux 글꼴 추가)
// 정본 theme.css 는 고치지 않고, 번들(tools/bundle.mjs)과 build 단계에서 --font-* 스택 끝에 붙인다.
export const SUFFIX = {
  sans: ['"Apple SD Gothic Neo"', '"Malgun Gothic"', '"Noto Sans CJK KR"', '"Noto Sans KR"', '"NanumGothic"'],
  serif: ['"AppleMyungjo"', '"Batang"', '"Noto Serif CJK KR"', '"Noto Serif KR"', '"NanumMyeongjo"'],
  mono: ['ui-monospace', '"D2Coding"', '"Noto Sans Mono CJK KR"', '"Malgun Gothic"'],
};
const GENERIC = new Set(['sans-serif', 'serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-rounded']);

/** CSS font-family 값 → 항목 배열 (따옴표 보존) */
export function splitFamilies(value) {
  const out = []; let cur = '', q = null;
  for (const ch of value) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === ',') { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const norm = f => f.replace(/^['"]|['"]$/g, '').toLowerCase();

/** 스택 종류 판정: 마지막 generic 값 우선, 없으면 변수 이름(--font-mono)으로 */
export function kindOf(families, varName = '') {
  const gen = families.map(norm).filter(f => GENERIC.has(f) || f === 'ui-monospace');
  if (gen.includes('monospace') || gen.includes('ui-monospace') || /mono/.test(varName)) return 'mono';
  if (gen.includes('serif') && !gen.includes('sans-serif')) return 'serif';
  return 'sans';
}

/** 하나의 font-family 값에 접미사를 붙인다(이미 있는 이름은 건너뜀, generic 은 맨 끝) */
export function withKoreanFallback(value, varName = '') {
  if (/var\(/.test(value) || /^(inherit|initial|unset|revert)$/i.test(value.trim())) return value;   // 변수 참조·키워드는 그대로
  const fams = splitFamilies(value);
  const kind = kindOf(fams, varName);
  const named = fams.filter(f => !GENERIC.has(norm(f)) && norm(f) !== 'monospace');
  const have = new Set(named.map(norm));
  for (const s of SUFFIX[kind]) if (!have.has(norm(s))) { named.push(s); have.add(norm(s)); }
  const generic = kind === 'mono' ? 'monospace' : kind === 'serif' ? 'serif' : 'sans-serif';
  return [...named, generic].join(', ');
}

/** CSS 텍스트 안의 --font-display/--font-body/--font-mono 와 font-family 선언 전부에 적용 */
export function applyFontSuffix(css) {
  return css.replace(/((?:--font-(?:display|body|mono)|(?<![\w-])font-family)\s*:\s*)([^;}]+)([;}])/g,
    (m, pre, val, end) => pre + withKoreanFallback(val.trim(), pre) + end);
}
