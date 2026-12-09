// T1~T4: 감지 → 정규화 렌더(1920×1080, light) → 측정 → 토큰 초안. 산출: <work>/{extract.json, tokens.json, layout-map.json, motion.json, src-shots/*.png}
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from '../shared/cdp.mjs';
import { DETECT_JS, settle } from '../adapters/common.mjs';
import { getAdapter } from '../adapters/index.mjs';
import { MEASURE_JS } from './measure.mjs';
import { classify, LAYOUTS } from './layout.mjs';
import { deriveTokens } from './tokens.mjs';
import { sha256, licenseHints, brandTokens } from './source.mjs';
import { readCssVars } from '../shared/util.mjs';

export async function detect(file, { chromePath } = {}) {
  const browser = await launch({ chromePath });
  try { const p = await browser.newPage(); await emulate(p); await p.goto(pathToFileURL(file).href); await settle(p, 500); const sig = await p.eval(DETECT_JS); await p.close(); return sig; }
  finally { await browser.close(); }
}
async function emulate(p, dark = false) { await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: 'no-preference' }] }); }

/** 층화 표본(§8.2 T2): 첫·끝 + 레이아웃 후보별 + 균등 간격, 최대 max 장 */
export function sampleIndices(n, max = 12) {
  if (n <= max) return [...Array(n).keys()];
  const s = new Set([0, n - 1]); for (let j = 1; s.size < max; j++) s.add(Math.round((j * (n - 1)) / (max - 1)) % n); return [...s].sort((a, b) => a - b).slice(0, max);
}

export async function extract(file, { work, maxSlides = 12, adapter: forced, selector, dark = false, chromePath, shots = true } = {}) {
  file = path.resolve(file); fs.mkdirSync(work, { recursive: true });
  const html = fs.readFileSync(file, 'utf8');
  const base = { schema: 'ppt-html.extract/v1', created: kst(), input_sha256: sha256(fs.readFileSync(file)), license: licenseHints(file), warnings: [] };
  const browser = await launch({ chromePath });
  try {
    const page = await browser.newPage(); await emulate(page, dark);
    await page.goto(pathToFileURL(file).href); await settle(page, 600);
    const sig = await page.eval(DETECT_JS);
    const name = forced || sig.adapter; const ad = getAdapter(name);
    if (ad.note) base.warnings.push(ad.note);
    // 일반 덱은 로드 직후 애니메이션을 먼저 수집(활성화 직후 상태)
    await page.eval(MEASURE_JS);
    await ad.open(page, file, { selector }); await page.eval(MEASURE_JS);
    const n = await ad.count(page); if (!n) { const e = new Error('슬라이드를 찾지 못했습니다'); e.code = 3; throw e; }
    const idx = sampleIndices(n, maxSlides); const slides = [];
    if (shots) fs.mkdirSync(path.join(work, 'src-shots'), { recursive: true });
    for (const i of idx) {
      await ad.show(page, i);
      const m = await page.eval('window.__ptMeasure(window.__ptCur.slide, window.__ptCur.canvas, { bgEl: window.__ptCur.bgEl })', 60000);
      let shot = null; if (shots) { shot = path.join(work, 'src-shots', `slide-${String(i + 1).padStart(2, '0')}.png`); fs.writeFileSync(shot, await ad.shot(page, i)); }
      slides.push({ index: i, m, shot });
    }
    const extras = await ad.extras(page);
    await page.close();
    // 비 16:9 경고(§8.1)
    const aspect = slides[0].m.aspect; if (Math.abs(aspect - 16 / 9) > 0.05) base.warnings.push(`원본 캔버스 비율 ${aspect} (${Math.round(slides[0].m.css_w)}×${Math.round(slides[0].m.css_h)}) — 16:9 가 아님. 1920×1080 에 레터박스로 맞춰 측정(여백은 원본 캔버스 기준, 비교 정확도 저하)`);
    // 레이아웃 분류
    for (const s of slides) { const c = classify(s.m, s.index, n); s.layout = c.layout; s.layout_score = c.score; s.layout_scores = c.scores; s.layout_why = c.why; }
    // 반복 요소(로고·꼬리말) 탐지
    const rep = repeated(slides);
    const ex = { ...base, adapter: ad.name, adapter_confidence: ad.confidence, signals: sig, slide_count: n, sampled: idx.map(i => i + 1), k: slides[0].m.k, extras, slides, repeated: rep,
      brand_tokens: brandTokens(html, rep.texts), unobserved: LAYOUTS.filter(L => !slides.some(s => s.layout === L)) };
    writeOutputs(work, ex); return ex;
  } finally { await browser.close(); }
}
/** 모든 슬라이드의 같은 위치에 반복되는 텍스트/미디어 → 로고·꼬리말로 보고 제외(§8.9-3) */
function repeated(slides) {
  if (slides.length < 3) return { texts: [], media: 0, note: null };
  const key = r => `${Math.round(r.x / 40)}:${Math.round(r.y / 40)}:${Math.round(r.w / 40)}`;
  const tc = {}, mc = {};
  for (const s of slides) { for (const k of new Set(s.m.texts.map(t => key(t.rect) + '|' + t.text))) tc[k] = (tc[k] || 0) + 1; for (const k of new Set(s.m.media.map(x => key(x.rect)))) mc[k] = (mc[k] || 0) + 1; }
  const th = Math.max(3, Math.ceil(slides.length * 0.6));
  const texts = Object.entries(tc).filter(([, c]) => c >= th).map(([k]) => k.split('|')[1]);
  const media = Object.values(mc).filter(c => c >= th).length;
  return { texts, media, note: texts.length || media ? `반복 요소 제외: 텍스트 ${texts.length}개, 이미지/SVG ${media}개(로고·꼬리말 후보 — 템플릿에 넣지 않음)` : null };
}
function writeOutputs(work, ex) {
  fs.writeFileSync(path.join(work, 'extract.json'), JSON.stringify(ex, null, 1));
  const tokens = deriveTokens(ex); if (ex.repeated.note) tokens.notes.push(ex.repeated.note);
  fs.writeFileSync(path.join(work, 'tokens.json'), JSON.stringify(tokens, null, 2));
  fs.writeFileSync(path.join(work, 'layout-map.json'), JSON.stringify(ex.slides.map(s => ({ src_slide: s.index + 1, layout: s.layout, score: s.layout_score, scores: s.layout_scores, why: s.layout_why })), null, 2));
  fs.writeFileSync(path.join(work, 'motion.json'), JSON.stringify(tokens.motion, null, 2));
}
/** Chrome 없음(§8.8-6, 부정 테스트 ⑦): 정적 CSS 파싱 저신뢰 모드 — 변수·폰트 이름만, 항상 draft */
export function extractStatic(file, { work }) {
  file = path.resolve(file); fs.mkdirSync(work, { recursive: true });
  const html = fs.readFileSync(file, 'utf8');
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  const v = readCssVars(css); const known = Object.fromEntries(Object.entries(v).filter(([k, val]) => /^--/.test(k) && !/url\(|expression|javascript:/i.test(val) && val.length < 200));
  const ex = { schema: 'ppt-html.extract/v1', created: kst(), input_sha256: sha256(fs.readFileSync(file)), license: licenseHints(file), adapter: 'static', adapter_confidence: 'low', static: true, slides: [], slide_count: 0, sampled: [],
    repeated: { texts: [], media: 0 }, brand_tokens: brandTokens(html), unobserved: LAYOUTS, warnings: ['Chrome 없음 → 정적 CSS 파싱 저신뢰 모드(변수만, 검증 생략, status=draft)'] };
  fs.writeFileSync(path.join(work, 'extract.json'), JSON.stringify(ex, null, 1));
  const tokens = { vars: known, layout_css: [], fonts: [], original_fonts: [], motion: { roles: {}, transition: known['--transition'] || 'fade', confidence: 'low', source: 'static' }, notes: ['정적 모드: computed style 미측정, 원본 :root 변수 중 런타임과 이름이 같은 것만 사용'], corrections: [], confidence: { colors: 'low', typography: 'low', shape: 'low', motion: 'low' }, static: true };
  fs.writeFileSync(path.join(work, 'tokens.json'), JSON.stringify(tokens, null, 2));
  return ex;
}
export const kst = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().replace('T', ' ').slice(0, 16) + ' KST'; };
