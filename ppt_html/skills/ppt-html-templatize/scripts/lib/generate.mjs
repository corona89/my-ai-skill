// T6: spec → <out>/<id>/{theme.css, template.json, preview.html, preview.png, NOTICE?, provenance.json} + <out>/index.json 등록
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSpec } from './spec.mjs';
import { buildDeck } from '../shared/build.mjs';
import { validateStatic } from '../shared/validate.mjs';
import { ANIM_L1 } from '../shared/util.mjs';
import { kst } from './extract.mjs';
import { longestOverlap, localAssets } from './source.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LAYOUT_NAMES = { cover: '표지', toc: '목차', content: '본문', 'two-col': '2단 비교', data: '데이터·차트', quote: '인용', closing: '마무리' };
const PPTX_ANIM = { fade: 'fade-in', 'fade-up': 'fly-in to-up', 'fade-down': 'fly-in to-down', 'fade-left': 'fly-in to-left', 'fade-right': 'fly-in to-right', 'zoom-in': 'zoom-in', pop: 'zoom-in', 'blur-in': 'fade-in', 'wipe-right': 'wipe-in to-right', 'wipe-up': 'wipe-in to-up', 'flip-up': 'split-in horizontal', glitch: 'appear', stamp: 'zoom-in', type: 'wipe-in to-right', 'grow-x': 'wipe-in to-right', 'grow-y': 'wipe-in to-up', drop: 'bounce-in', 'skew-in': 'fly-in to-right', pixel: 'checkerboard-in', rise: 'fly-in to-up' };

export class SpecError extends Error { constructor(msg, list) { super(msg); this.code = 3; this.list = list; } }

/** PPTX 위험 정적 분석(템플릿 정본의 detect_risks 규칙을 단순 포팅) */
export function pptxRisks(spec) {
  const v = spec.variables || {}, r = [];
  const l2 = Object.entries(spec.animation?.roles || {}).filter(([, n]) => !ANIM_L1.includes(n)); if (l2.length) r.push(`HTML 전용(L2) 모션: ${l2.map(([k, n]) => `${k}=${n}`).join(', ')}`);
  if (v['--card-blur'] && v['--card-blur'] !== 'none') r.push('backdrop-filter(유리 효과) — PPTX 에서 래스터/손실');
  if (v['--bg-pattern'] && v['--bg-pattern'] !== 'none') r.push('배경 패턴(gradient) — PPTX 에서 그림으로 들어감');
  if (/gradient/.test(v['--slide-bg'] || '') || /gradient/.test(v['--hero-bg'] || '')) r.push('그라디언트 배경/도형');
  if (/,\s*0 0 \d+px/.test(v['--card-shadow'] || '') || /inset/.test(v['--card-shadow'] || '')) r.push('복합 그림자');
  return { risk_level: r.length >= 3 ? 'high' : r.length ? 'mid' : 'low', risks: r };
}
export function themeCss(spec) {
  const o = spec.origin; const src = (o.sources || []).map(s => `${s.name}${s.url ? ` <${s.url}>` : ''} (${s.license})${s.copyright ? ' ' + s.copyright : ''}`).join('; ');
  const lines = [`/* ppt_html 템플릿: ${spec.id} — ${spec.name} (${spec.name_en})`, ` * 용도: ${spec.use} / 분위기: ${spec.mood}`,
    ` * 구분: ${o.kind} · 방법: extracted (ppt-html-templatize, 어댑터 ${o.adapter || '?'}) — 측정한 값만 사용, 원본 CSS·문구·이미지는 포함하지 않음`, ...(src ? [` * 출처: ${src}`] : []),
    ' * 사용: _runtime/deck.css 다음에 이 파일을 로드. */', ':root {', ...Object.entries(spec.variables).map(([k, v]) => `  ${k}: ${v};`), '}'];
  for (const r of spec.layout_css || []) lines.push(`${r.selector} { ${Object.entries(r.props).map(([p, v]) => `${p}: ${v};`).join(' ')} }`);
  return lines.join('\n') + '\n';
}
export function templateJson(spec, extra = {}) {
  const pptx = pptxRisks(spec); const roles = spec.animation.roles || {};
  return {
    id: spec.id, name: spec.name, name_en: spec.name_en, version: '0.1.0', use: spec.use, mood: spec.mood,
    origin: { kind: spec.origin.kind, method: 'extracted', note: spec.origin.note || `ppt-html-templatize 로 ${spec.origin.adapter} 덱에서 값만 추출`, sources: spec.origin.sources || [] },
    license: { template: 'MIT — 생성 도구 corona89/my-ai-skill (값 추출 결과물)', upstream: (spec.origin.sources || []).map(s => s.license), notice_file: spec.origin.kind === '차용' ? 'NOTICE' : null },
    fonts: spec.fonts, variables: spec.variables,
    animation: { roles, transition: spec.animation.transition, duration: spec.variables['--dur'] || '.8s', easing: spec.variables['--ease'] || 'cubic-bezier(.16,1,.3,1)', stagger: spec.variables['--stagger'] || '90ms', confidence: spec.animation.confidence,
      pptx_map: Object.fromEntries(Object.entries(roles).map(([r, n]) => [r, PPTX_ANIM[n] || 'fade-in'])), pptx_transition: { fade: 'slide-transition-fade', slide: 'slide-transition-push', rise: 'slide-transition-cover', zoom: 'slide-transition-zoom', wipe: 'slide-transition-wipe', none: '' }[spec.animation.transition] ?? '' },
    layouts: Object.entries(LAYOUT_NAMES).map(([id, name]) => ({ id, name, observed: (spec.layout_map || []).some(m => m.layout === id) })),
    pptx, status: extra.status || spec.status || 'draft', verify: extra.verify || null,
    files: { theme: 'theme.css', preview: 'preview.html', screenshot: 'preview.png', sheet: 'preview-sheet.png', notice: spec.origin.kind === '차용' ? 'NOTICE' : null, provenance: 'provenance.json', report: 'report.md', compare: 'compare.png' },
  };
}
function notice(spec) {
  const s = spec.origin.sources[0]; const lic = s.license; const tf = path.join(ROOT, 'assets', 'notice-templates', `${lic}.txt`);
  return fs.readFileSync(path.join(ROOT, 'assets', 'notice-templates', 'borrowed.txt'), 'utf8').replace('{{DATE}}', kst()).replace('{{SOURCE_NAME}}', s.name).replace('{{SOURCE_URL}}', s.url ? ` <${s.url}>` : '')
    .replace('{{LICENSE}}', lic).replace('{{COPYRIGHT}}', s.copyright || '(원본 저작권 행을 확인해 적으세요)').replace('{{LICENSE_TEXT}}', fs.existsSync(tf) ? fs.readFileSync(tf, 'utf8').trim() : '');
}
/** index.json 등록(upsert) */
export function register(outRoot, entry) {
  const f = path.join(outRoot, 'index.json'); const idx = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { schema: 'ppt_html.templates/v0.2', generated: kst(), note: 'ppt-html-templatize 가 관리. ppt-html-make 가 --templates-dir 또는 ./.ppt-html/templates 로 읽음', templates: [] };
  idx.templates = (idx.templates || []).filter(t => t.id !== entry.id).concat(entry).sort((a, b) => a.id.localeCompare(b.id)); idx.generated = kst();
  fs.writeFileSync(f, JSON.stringify(idx, null, 2) + '\n'); return f;
}
/** 폴더들로 index.json 재구성 */
export function reindex(outRoot) {
  const list = fs.readdirSync(outRoot, { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(path.join(outRoot, d.name, 'template.json')) && fs.existsSync(path.join(outRoot, d.name, 'theme.css')));
  for (const d of list) register(outRoot, indexEntry(JSON.parse(fs.readFileSync(path.join(outRoot, d.name, 'template.json'), 'utf8')), fs.existsSync(path.join(outRoot, d.name, 'NOTICE'))));
  return list.map(d => d.name);
}
export function indexEntry(tj, hasNotice) {
  return { id: tj.id, name: tj.name, name_en: tj.name_en, use: tj.use, mood: tj.mood, kind: tj.origin.kind, licenses: tj.license.upstream.length ? tj.license.upstream : ['MIT'], fonts: tj.fonts.map(f => f.family),
    transition: tj.animation.transition, pptx_risk: tj.pptx.risk_level, path: `${tj.id}/`, theme: `${tj.id}/theme.css`, meta: `${tj.id}/template.json`, preview: `${tj.id}/preview.html`, screenshot: `${tj.id}/preview.png`,
    keywords: [...new Set(`${tj.use} ${tj.mood}`.split(/[·,/\s]+/).filter(w => w.length >= 2))], status: tj.status, origin_method: 'extracted', has_notice: hasNotice, notice_required: tj.origin.kind === '차용', upstream_licenses: tj.license.upstream };
}
/** 덱 빌드용 content pack → preview.html */
export function previewDeck(id, pack = 'ko-default') { const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'content-packs', `${pack}.json`), 'utf8')); d.template = id; return d; }

export function generate(work, { out, spec: specFile, force = false, input } = {}) {
  const spec = JSON.parse(fs.readFileSync(specFile || path.join(work, 'template-spec.json'), 'utf8'));
  const ex = JSON.parse(fs.readFileSync(path.join(work, 'extract.json'), 'utf8'));
  const { errors } = validateSpec(spec, { brandTokens: ex.brand_tokens }); if (errors.length) throw new SpecError(`template-spec 검사 실패 ${errors.length}건:\n- ${errors.join('\n- ')}`, errors);
  const dir = path.join(out, spec.id);
  if (fs.existsSync(dir) && !force) { const tj = path.join(dir, 'template.json'); const ours = fs.existsSync(tj) && JSON.parse(fs.readFileSync(tj, 'utf8')).origin?.method === 'extracted';
    if (!ours) throw new SpecError(`이미 있는 폴더(추출 템플릿 아님): ${dir} — 다른 id 를 쓰거나 --force`, []); }
  fs.mkdirSync(dir, { recursive: true });
  const css = themeCss(spec); fs.writeFileSync(path.join(dir, 'theme.css'), css);
  const status = ex.static ? 'draft' : (spec.status === 'final' ? 'final' : 'draft');
  const tj = templateJson(spec, { status }); fs.writeFileSync(path.join(dir, 'template.json'), JSON.stringify(tj, null, 2) + '\n');
  const hasNotice = spec.origin.kind === '차용'; if (hasNotice) fs.writeFileSync(path.join(dir, 'NOTICE'), notice(spec)); else if (fs.existsSync(path.join(dir, 'NOTICE'))) fs.rmSync(path.join(dir, 'NOTICE'));
  // 비공개 메타(§8.9-6): 경로·URL·제목을 기록하지 않는다
  fs.writeFileSync(path.join(dir, 'provenance.json'), JSON.stringify({ schema: 'ppt-html.provenance/v1', created: kst(), input_sha256: ex.input_sha256, adapter: ex.adapter, adapter_version: ex.signals?.reveal_version || null,
    slide_count: ex.slide_count, sampled: ex.sampled, kind: spec.origin.kind, attested: !!spec.origin.attested, license_detected: ex.license?.detected || [], license_used: (spec.origin.sources || []).map(s => s.license),
    original_fonts: JSON.parse(fs.readFileSync(path.join(work, 'tokens.json'), 'utf8')).original_fonts?.map(f => ({ role: f.role, original: f.original, replaced_with: f.replaced_with })) || [],
    excluded: { repeated_texts: ex.repeated?.texts?.length || 0, repeated_media: ex.repeated?.media || 0, images_copied: 0 } }, null, 2) + '\n');
  register(out, indexEntry(tj, hasNotice));
  const { html, warnings } = buildDeck(previewDeck(spec.id), { templatesDir: out, cwd: out });
  fs.writeFileSync(path.join(dir, 'preview.html'), html);
  const v = validateStatic(html);
  // 20자 연속 일치 검사(자체가 아닐 때, §8.9-1)
  let overlap = [];
  if (spec.origin.kind !== '자체' && input && fs.existsSync(input)) { const srcHtml = fs.readFileSync(input, 'utf8'); const srcs = [srcHtml, ...localAssets(input, srcHtml).filter(p => /\.css$/i.test(p)).map(p => fs.readFileSync(p, 'utf8'))];
    overlap = longestOverlap({ 'theme.css': css.split('\n').filter(l => !l.startsWith(' *') && !l.startsWith('/*')).join('\n'), 'template.json': JSON.stringify(tj.variables) }, srcs, 20, runtimeCorpus()); }
  return { dir, id: spec.id, files: fs.readdirSync(dir), static: v, build_warnings: warnings, pptx: tj.pptx, overlap, status };
}
/** 20자 일치 검사에서 제외할 우리 쪽 공통 CSS(런타임 deck.css + 내장 템플릿 theme.css) */
function runtimeCorpus() {
  const T = path.join(ROOT, 'assets', 'templates'); const out = [];
  try { out.push(fs.readFileSync(path.join(T, '_runtime', 'deck.css'), 'utf8')); for (const d of fs.readdirSync(T)) { const f = path.join(T, d, 'theme.css'); if (fs.existsSync(f)) out.push(fs.readFileSync(f, 'utf8')); } } catch { /* 번들 없음 */ }
  return out;
}
