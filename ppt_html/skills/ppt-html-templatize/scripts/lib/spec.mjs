// T5: template-spec.json 초안(모델이 편집하는 중간 파일, 기획서 §15.3) + 스키마·안전 검사
import fs from 'node:fs';
import path from 'node:path';
import { RUNTIME_VARS } from '../adapters/ours.mjs';
import { brandViolations, PERMISSIVE } from './source.mjs';
import { parseColor, deltaE } from './color.mjs';
import { loadTemplates } from '../shared/templates.mjs';
import { readCssVars } from '../shared/util.mjs';

export const KINDS = ['자체', '차용', '참고'];
const ROLES = ['kicker', 'title', 'body', 'card', 'chart', 'quote', 'deco'];
export const ANIMS = ['fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right', 'zoom-in', 'pop', 'blur-in', 'wipe-right', 'wipe-up', 'flip-up', 'glitch', 'type', 'stamp', 'grow-x', 'grow-y', 'drop', 'skew-in', 'pixel', 'rise'];
const TRANSITIONS = ['fade', 'slide', 'rise', 'zoom', 'wipe', 'none'];

/** 출처 분류(§8.9-2): attest → 자체, 허용 라이선스 확인 → 차용, 그 외 → 참고(강제) */
export function decideKind({ attest = false, kind, license, licenseConfirmed = false } = {}, hints = {}) {
  const warnings = [];
  if (attest) return { kind: '자체', attested: true, license: null, warnings };
  const lic = license || hints.permissive;
  if ((kind === '차용' || licenseConfirmed) && lic && PERMISSIVE.includes(lic) && !hints.restricted) return { kind: '차용', attested: false, license: lic, warnings };
  if (kind === '차용') warnings.push(`'차용' 요청이지만 허용 라이선스가 확인되지 않음(탐지: ${(hints.detected || []).join(', ') || '없음'}) → '참고' 모드로 진행`);
  if (kind === '자체') warnings.push("'자체' 는 --attest(본인 소유·사용 허락 확인)가 있어야 함 → '참고' 모드로 진행");
  if (hints.restricted) warnings.push('원본에 제한 표기(all rights reserved/대외비 등) 발견 → 참고 모드, 브랜드 식별 요소 제거');
  return { kind: '참고', attested: false, license: null, warnings };
}

export function propose(work, o = {}) {
  const ex = JSON.parse(fs.readFileSync(path.join(work, 'extract.json'), 'utf8'));
  const tk = JSON.parse(fs.readFileSync(path.join(work, 'tokens.json'), 'utf8'));
  const h6 = ex.input_sha256.slice(0, 6);
  const k = decideKind({ attest: o.attest, kind: o.kind, license: o.license, licenseConfirmed: o.licenseConfirmed }, ex.license);
  const sources = k.kind === '차용' ? [{ name: o.sourceName || '원본 덱(이름 미기재)', url: o.sourceUrl || null, license: k.license, copyright: o.copyright || ex.license.copyright || null }] : [];
  const spec = {
    schema: 'ppt-html.template-spec/v1', id: o.id || `extracted-${h6}`, name: o.name || `추출 스타일 ${h6}`, name_en: o.nameEn || `Extracted ${h6}`,
    use: o.use || '추출 템플릿 · 용도 미정', mood: o.mood || '원본 덱의 색·타이포·모션 성격',
    origin: { kind: k.kind, method: 'extracted', attested: k.attested, adapter: ex.adapter, note: o.note || null, sources },
    variables: filterVars(tk.vars), fonts: tk.fonts, layout_css: tk.layout_css,
    animation: { roles: tk.motion.roles, transition: tk.motion.transition, dur: tk.vars['--dur'] || null, stagger: tk.vars['--stagger'] || null, confidence: tk.confidence.motion },
    layout_map: ex.slides.map(s => ({ src_slide: s.index + 1, layout: s.layout, score: s.layout_score })),
    status: ex.static ? 'draft' : 'pending-verify', confidence: tk.confidence,
    notes_for_report: [...(ex.warnings || []), ...k.warnings, ...tk.notes, ...tk.corrections.map(c => '대비 보정: ' + c)],
    needs_review: [!o.use && 'use', !o.mood && 'mood', !o.name && 'name', ...(ex.unobserved || []).map(L => `layout:${L}(미관측)`)].filter(Boolean),
    similar_bundled: similar(tk.vars),
  };
  const problems = validateSpec(spec, { brandTokens: ex.brand_tokens });
  fs.writeFileSync(path.join(work, 'template-spec.json'), JSON.stringify(spec, null, 2));
  return { spec, problems };
}
function filterVars(v) { const o = {}; for (const k of RUNTIME_VARS) if (v[k] != null && v[k] !== '') o[k] = String(v[k]); return o; }
/** 번들 템플릿 중 배경·강조색이 가까운 것(용도 중복 점검 보조) */
export function similar(vars) {
  const bg = parseColor(vars['--slide-bg'] || vars['--bg']), ac = parseColor(vars['--accent']); if (!bg || !ac) return [];
  const { templates } = loadTemplates({ cwd: '/nonexistent', home: '/nonexistent', env: {} });
  return templates.map(t => { let v = {}; try { v = readCssVars(fs.readFileSync(path.join(t.dir, 'theme.css'), 'utf8')); } catch { /* 없음 */ }
    const b2 = parseColor(v['--slide-bg'] || v['--bg']), a2 = parseColor(v['--accent']); if (!b2 || !a2) return null;
    return { id: t.id, distance: +(deltaE(bg, b2) + deltaE(ac, a2)).toFixed(3), use: t.use }; }).filter(Boolean).sort((a, b) => a.distance - b.distance).slice(0, 3);
}

const SEL_OK = /^\.slide(\[data-layout="(cover|toc|content|two-col|data|quote|closing)"\])?(:not\(\[data-layout="[a-z-]+"\]\))*( (\.(hero-shape|title|kicker|subtitle|bullets|card|callout|kpi|kpis|bar|bars|toc|num|quote|cite|cols|meta|foot|v|l|tag|row|qmark)|h[1-3]|li|blockquote))*$/;
const PROP_OK = /^(--[a-z0-9-]+|color|background|background-color|width|height|top|left|right|bottom|opacity|border(-(top|right|bottom|left))?(-(width|color|style))?|border-radius|box-shadow|font-size|font-weight|letter-spacing|line-height|text-transform|text-align|justify-content|align-items|padding(-(top|right|bottom|left))?|margin(-(top|right|bottom|left))?)$/;
const BAD_VAL = /url\(|expression\s*\(|javascript:|@import|[{};<>]|\\/i;
export function validateSpec(spec, { brandTokens = [] } = {}) {
  const errors = [], warnings = [];
  if (spec.schema !== 'ppt-html.template-spec/v1') errors.push('schema 는 ppt-html.template-spec/v1');
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(spec.id || '') || spec.id.length > 40) errors.push(`id '${spec.id}' 는 소문자 kebab-case(최대 40자)`);
  for (const f of ['name', 'use', 'mood']) if (!spec[f] || String(spec[f]).length > 80) errors.push(`${f} 는 1~80자`);
  if (!KINDS.includes(spec.origin?.kind)) errors.push(`origin.kind 는 ${KINDS.join('/')}`);
  if (spec.origin?.kind === '차용' && !(spec.origin.sources || []).length) errors.push('차용 템플릿은 origin.sources(이름·라이선스·저작권 행)가 필요');
  if (spec.origin?.kind === '차용') for (const s of spec.origin.sources) if (!PERMISSIVE.includes(s.license)) errors.push(`차용 출처 라이선스 '${s.license}' 는 허용 목록(${PERMISSIVE.join(', ')})이 아님`);
  for (const v of brandViolations({ id: spec.id, name: spec.name, name_en: spec.name_en, use: spec.use, mood: spec.mood }, brandTokens)) errors.push(v + ' — 특정 덱·회사를 연상시키는 이름 금지(§8.9-3)');
  for (const [k, v] of Object.entries(spec.variables || {})) { if (!RUNTIME_VARS.includes(k)) errors.push(`알 수 없는 변수 ${k}`); if (BAD_VAL.test(v)) errors.push(`변수 ${k} 값에 허용되지 않는 구문`); }
  for (const r of spec.layout_css || []) { if (!SEL_OK.test(r.selector)) errors.push(`허용되지 않는 선택자 '${r.selector}' (.slide[data-layout] 하위 + 런타임 구조 클래스만)`);
    for (const [p, v] of Object.entries(r.props || {})) { if (!PROP_OK.test(p)) errors.push(`허용되지 않는 속성 '${p}' (${r.selector})`); if (BAD_VAL.test(String(v))) errors.push(`허용되지 않는 값 '${p}: ${v}'`); } }
  for (const [r, n] of Object.entries(spec.animation?.roles || {})) { if (!ROLES.includes(r)) errors.push(`알 수 없는 모션 역할 ${r}`); if (!ANIMS.includes(n)) errors.push(`알 수 없는 애니메이션 '${n}' (${r})`); }
  if (spec.animation?.transition && !TRANSITIONS.includes(spec.animation.transition)) errors.push(`전환 '${spec.animation.transition}' 는 ${TRANSITIONS.join('/')}`);
  for (const f of spec.fonts || []) if (!/^OFL|^Apache|^MIT/.test(f.license || '')) errors.push(`폰트 '${f.family}' 라이선스 '${f.license}' — 오픈 라이선스 폰트만`);
  if ((spec.fonts || []).some(f => f.css && !/^https:\/\//.test(f.css))) errors.push('폰트 css 는 https CDN 링크만(폰트 파일 복사·재배포 금지)');
  return { errors, warnings };
}
