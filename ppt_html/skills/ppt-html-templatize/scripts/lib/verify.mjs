// T7: 원본 vs 생성 템플릿 비교(§8.8). parity 덱(원본 문자열로 7 레이아웃을 채운 임시 덱, 작업 폴더에만 저장) → 같은 조건 캡처 → 브라우저 canvas 로 지표 계산.
import fs from 'node:fs';
import path from 'node:path';
import { launch } from '../shared/cdp.mjs';
import { buildDeck, checkSpec } from '../shared/build.mjs';
import { parseColor, contrast } from './color.mjs';
import oursAdapter from '../adapters/ours.mjs';
import { MEASURE_JS } from './measure.mjs';

export const THRESH = { m1_avg: 8, m1_bg: 4, m2_diff: 0.12, m2_corr: 0.6, m3_iou: 0.5, m4_err: 0.15, m5_dur: 0.3, m6: 4.5, pass_ratio: 0.7 };
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/** 원본 슬라이드 측정값 + 레이아웃 → parity 덱 슬라이드 */
export function paritySlide(s, repeatedTexts = []) {
  const T = s.m.texts.filter(t => !repeatedTexts.includes(t.text) && !t.in_foot && t.text.length > 0 && !/^\d+\s*\/\s*\d+$/.test(t.text)).sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x);
  const byFs = T.filter(t => !t.in_quote || s.layout !== 'quote').slice().sort((a, b) => b.fs - a.fs); const title = (s.layout === 'data' ? byFs.find(t => !t.numeric && t.len > 1) : null) || byFs[0]; const rest = T.filter(t => t !== title);
  const titleText = cut(title?.text || '제목', 28);
  const kick = rest.find(t => (t.kicker_like || t.transform === 'uppercase' || t.ls_em >= 0.08) && title && t.rect.y < title.rect.y && t.fs < title.fs * 0.6);
  const body = rest.filter(t => t !== kick && !t.in_code && !t.in_aside && !/(^|\s)num(\s|$)/.test(t.cls));
  // 같은 li 안의 조각(strong + 본문)은 한 항목으로
  const items = []; const seen = new Map();
  for (const t of body) { if (t.in_li && t.li_id >= 0) { if (seen.has(t.li_id)) { items[seen.get(t.li_id)].text += ' ' + t.text; continue; } seen.set(t.li_id, items.length); items.push({ text: t.text, li: true, t }); } else items.push({ text: t.text, li: false, t }); }
  const li = items.filter(i => i.li).map(i => cut(i.text, 40)); const others = items.filter(i => !i.li).map(i => cut(i.text, 40));
  const list = (li.length ? li : others).filter(Boolean).slice(0, 6);
  const aside = rest.filter(t => t.in_aside); const callout = aside.length ? { tag: cut(aside.length > 1 ? aside[0].text : '메모', 6), text: cut(aside[aside.length - 1].text, 40) } : undefined;
  const fallback = { layout: 'content', title: titleText, bullets: list.length ? list : ['(원본 본문 없음)'] };
  let sl;
  switch (s.layout) {
    case 'cover': { const sub = items.filter(i => !i.li).sort((a, b) => b.t.fs * 100 + b.text.length - (a.t.fs * 100 + a.text.length))[0]; const meta = items.filter(i => !i.li && i !== sub && sub && i.t.rect.y > sub.t.rect.y).slice(0, 2).map(i => cut(i.text, 24));
      sl = { layout: 'cover', kicker: kick ? cut(kick.text, 30) : undefined, title: titleText, subtitle: sub ? cut(sub.text, 60) : undefined, meta: meta.length ? meta : undefined }; break; }
    case 'closing': sl = { layout: 'closing', kicker: kick ? cut(kick.text, 30) : undefined, title: titleText, subtitle: cut(others[0] || '', 60) || undefined }; break;
    case 'toc': sl = { layout: 'toc', kicker: kick ? cut(kick.text, 30) : undefined, title: titleText, items: list.slice(0, 6).map(x => cut(x.replace(/^\s*\d{1,2}[.)]?\s+/, ''), 24)) }; break;
    case 'quote': { const qt = T.filter(t => t.in_quote && !/^[“”"«»„]+$/.test(t.text)); const q = qt.map(t => t.text).join(' ') || title?.text; sl = { layout: 'quote', quote: cut(q, 70), cite: cut(T.filter(t => !t.in_quote)[0]?.text || '', 30) || undefined }; break; }
    case 'two-col': { const L = items.filter(i => i.t.rect.x < 900).map(i => cut(i.text, 30)), R = items.filter(i => i.t.rect.x >= 900).map(i => cut(i.text, 30));
      sl = L.length && R.length ? { layout: 'two-col', title: titleText, cols: [{ h: L[0], bullets: (L.slice(1).length ? L.slice(1) : ['—']).slice(0, 4) }, { h: R[0], bullets: (R.slice(1).length ? R.slice(1) : ['—']).slice(0, 4) }] } : fallback; break; }
    case 'data': { const nums = rest.filter(t => t.numeric).slice(0, 3).map(t => { const m = t.text.match(/([\d.,]+)\s*(.*)$/); return { value: +(m ? m[1].replace(/,/g, '') : 0) || 0, suffix: m ? m[2].trim().slice(0, 3) : '', label: cut(rest.find(x => !x.numeric && x.rect.y > t.rect.y && Math.abs(x.rect.x - t.rect.x) < 300)?.text || '지표', 16) }; });
      const bars = s.m.boxes.filter(b => /(^|\s)bar(\s|$)/.test(b.cls) || (b.bg && !b.text_chars && b.rect.w < 400 && b.rect.h > 40 && b.rect.y + b.rect.h > 700)); const mh = Math.max(1, ...bars.map(b => b.rect.h));
      sl = nums.length ? { layout: 'data', title: titleText, kpis: nums, ...(bars.length >= 2 ? { bars: bars.slice(0, 8).sort((a, b) => a.rect.x - b.rect.x).map((b, i) => ({ label: String(i + 1), value: Math.round(b.rect.h / mh * 100) })) } : {}) } : fallback; break; }
    default: sl = { ...fallback, kicker: kick ? cut(kick.text, 30) : undefined, callout };
  }
  for (const k of Object.keys(sl)) if (sl[k] === undefined) delete sl[k];
  return checkSpec({ template: 'x', slides: [sl] }).errors.length ? fallback : sl;
}

// 페이지 안 지표 계산(디코더 불필요: <img> → canvas)
const METRICS_JS = String.raw`window.__ptCompare = async (a, b, label) => {
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const [A, B] = await Promise.all([load(a), load(b)]);
  const px = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  const lab = (r, g, b) => { const R = lin(r), G = lin(g), Bb = lin(b); let x = (.4124*R + .3576*G + .1805*Bb) / .95047, y = .2126*R + .7152*G + .0722*Bb, z = (.0193*R + .1192*G + .9505*Bb) / 1.08883; const f = t => t > .008856 ? Math.cbrt(t) : 7.787*t + 16/116; x = f(x); y = f(y); z = f(z); return [116*y - 16, 500*(x - y), 200*(y - z)]; };
  const dE = (p, q) => Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]);
  const palette = d => { const h = new Map(); for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 3) << 10 | (d[i+1] >> 3) << 5 | (d[i+2] >> 3); const e = h.get(k) || [0, 0, 0, 0]; e[0] += d[i]; e[1] += d[i+1]; e[2] += d[i+2]; e[3]++; h.set(k, e); }
    const cl = []; for (const e of [...h.values()].sort((x, y) => y[3] - x[3])) { const c = [e[0]/e[3], e[1]/e[3], e[2]/e[3]]; const L = lab(...c); const t = cl.find(k => dE(k.lab, L) < 10); if (t) t.n += e[3]; else cl.push({ rgb: c, lab: L, n: e[3] }); }
    return cl.sort((x, y) => y.n - x.n).slice(0, 5); };
  const da = px(A, 192, 108), db = px(B, 192, 108); const pa = palette(da), pb = palette(db);
  const m1 = pa.map(c => Math.min(...pb.map(d => dE(c.lab, d.lab)))); const m1avg = m1.reduce((s, v) => s + v, 0) / m1.length; const m1bg = dE(pa[0].lab, pb[0].lab);
  const lum = d => { const o = new Float32Array(d.length / 4); for (let i = 0; i < o.length; i++) o[i] = (.2126*d[i*4] + .7152*d[i*4+1] + .0722*d[i*4+2]) / 255; return o; };
  const la = lum(px(A, 64, 36)), lb = lum(px(B, 64, 36)); let diff = 0; for (let i = 0; i < la.length; i++) diff += Math.abs(la[i] - lb[i]); diff /= la.length;
  const sob = L => { const W = 64, H = 36, o = new Float32Array(W*H); for (let y = 1; y < H-1; y++) for (let x = 1; x < W-1; x++) { const g = (dx, dy) => L[(y+dy)*W + x+dx]; const gx = g(1,-1) + 2*g(1,0) + g(1,1) - g(-1,-1) - 2*g(-1,0) - g(-1,1); const gy = g(-1,1) + 2*g(0,1) + g(1,1) - g(-1,-1) - 2*g(0,-1) - g(1,-1); o[y*W+x] = Math.hypot(gx, gy); } return o; };
  const ea = sob(la), eb = sob(lb); const mean = v => v.reduce((s, x) => s + x, 0) / v.length; const ma = mean(ea), mb = mean(eb); let num = 0, sa = 0, sb = 0;
  for (let i = 0; i < ea.length; i++) { num += (ea[i]-ma)*(eb[i]-mb); sa += (ea[i]-ma)**2; sb += (eb[i]-mb)**2; } const corr = sa && sb ? num / Math.sqrt(sa*sb) : 0;
  // 비교 패널: 원본 | 생성 | 차이 히트맵 (각 640×360)
  const W = 640, H = 360, c = document.createElement('canvas'); c.width = W*3 + 32; c.height = H + 44; const x = c.getContext('2d'); x.fillStyle = '#1b1d22'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(A, 8, 36, W, H); x.drawImage(B, W + 16, 36, W, H);
  const pA = px(A, W, H), pB = px(B, W, H), hm = x.createImageData(W, H);
  for (let i = 0; i < pA.length; i += 4) { const d = (Math.abs(pA[i]-pB[i]) + Math.abs(pA[i+1]-pB[i+1]) + Math.abs(pA[i+2]-pB[i+2])) / 765; hm.data[i] = Math.min(255, d*2*255); hm.data[i+1] = Math.min(255, d*0.6*255); hm.data[i+2] = 40; hm.data[i+3] = 255; }
  x.putImageData(hm, W*2 + 24, 36); x.fillStyle = '#ddd'; x.font = '600 18px system-ui, sans-serif'; x.fillText(label, 10, 24);
  x.fillText('원본', W*0.5 - 10, 24); x.fillText('생성 템플릿(parity)', W*1.5 - 40, 24); x.fillText('차이 히트맵', W*2.5 - 20, 24);
  return { m1_avg: +m1avg.toFixed(2), m1_bg: +m1bg.toFixed(2), m2_diff: +diff.toFixed(3), m2_corr: +corr.toFixed(3), panel: c.toDataURL('image/png'),
    palette_src: pa.map(c => '#' + c.rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')), palette_gen: pb.map(c => '#' + c.rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')) };
};
window.__ptStack = async (panels) => { const imgs = await Promise.all(panels.map(src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; })));
  const c = document.createElement('canvas'); c.width = imgs[0].width; c.height = imgs.reduce((s, i) => s + i.height, 0); const x = c.getContext('2d'); let y = 0; for (const i of imgs) { x.drawImage(i, 0, y); y += i.height; } return c.toDataURL('image/png'); };
true`;

const grid = (texts) => { const g = new Uint8Array(64 * 36); for (const t of texts) { const r = t.rect; for (let y = Math.max(0, Math.floor(r.y / 30)); y < Math.min(36, Math.ceil((r.y + r.h) / 30)); y++) for (let x = Math.max(0, Math.floor(r.x / 30)); x < Math.min(64, Math.ceil((r.x + r.w) / 30)); x++) g[y * 64 + x] = 1; } return g; };
export function iou(a, b) { const A = grid(a), B = grid(b); let i = 0, u = 0; for (let k = 0; k < A.length; k++) { if (A[k] && B[k]) i++; if (A[k] || B[k]) u++; } return u ? +(i / u).toFixed(3) : 1; }
const ratio = (m, ex = []) => { const T = m.texts.filter(t => t.len > 0 && !t.in_foot && !ex.includes(t.text) && !/^\d+\s*\/\s*\d+$/.test(t.text)); if (!T.length) return null; const mx = Math.max(...T.map(t => t.fs)); const body = T.filter(t => t.fs < mx * 0.8 && t.len >= 4).map(t => t.fs).sort((a, b) => a - b); return body.length ? mx / body[Math.floor(body.length / 2)] : null; };
const family = n => /^fade|rise|drop|skew/.test(n) ? 'fade' : /zoom|pop|stamp/.test(n) ? 'zoom' : /wipe|type|grow/.test(n) ? 'wipe' : n;

export async function verify(work, { out, id, chromePath, keepCompare = true } = {}) {
  const ex = JSON.parse(fs.readFileSync(path.join(work, 'extract.json'), 'utf8'));
  const tk = JSON.parse(fs.readFileSync(path.join(work, 'tokens.json'), 'utf8'));
  const spec = JSON.parse(fs.readFileSync(path.join(work, 'template-spec.json'), 'utf8')); id = id || spec.id;
  const dir = path.join(out, id);
  if (ex.static) return { skipped: true, reason: 'Chrome 없음/정적 모드 — 비교 검증 생략', pass: false };
  // parity 덱(작업 폴더에만)
  const deck = { schema: 'ppt-html.deck/v1', title: 'parity', lang: 'ko', template: id, intensity: 'standard', footer: false, slides: ex.slides.map(s => paritySlide(s, ex.repeated?.texts || [])) };
  const { html } = buildDeck(deck, { templatesDir: out, cwd: out }); const parity = path.join(work, 'parity.html'); fs.writeFileSync(parity, html);
  const browser = await launch({ chromePath }); const pairs = [];
  try {
    const page = await browser.newPage(); const ad = Object.create(oursAdapter); await ad.open(page, parity); await page.eval(MEASURE_JS);
    fs.mkdirSync(path.join(work, 'gen-shots'), { recursive: true });
    const gen = [];
    for (let i = 0; i < ex.slides.length; i++) { await ad.show(page, i); const m = await page.eval('window.__ptMeasure(window.__ptCur.slide, window.__ptCur.canvas, {})'); const f = path.join(work, 'gen-shots', `slide-${String(i + 1).padStart(2, '0')}.png`); fs.writeFileSync(f, await ad.shot(page, i)); gen.push({ m, f }); }
    // 렌더 자체 검증(넘침) — parity 덱
    const overflow = await page.eval(`[...document.querySelectorAll('#stage > .slide')].map((s, i) => { const r = s.getBoundingClientRect(); return [...s.querySelectorAll('*')].filter(e => { if (e.closest('.hero-shape')) return false; const b = e.getBoundingClientRect(); return b.width && (b.right > r.right + 2 || b.bottom > r.bottom + 2); }).length; })`);
    await page.close();
    const cp = await browser.newPage(); await cp.goto('about:blank'); await cp.eval(METRICS_JS);
    const panels = [];
    for (let i = 0; i < ex.slides.length; i++) {
      const s = ex.slides[i]; const g = gen[i]; const toUrl = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
      const r = await cp.eval(`window.__ptCompare(${JSON.stringify(toUrl(s.shot))}, ${JSON.stringify(toUrl(g.f))}, ${JSON.stringify(`원본 ${s.index + 1}번 → ${s.layout}`)})`, 120000);
      panels.push(r.panel); delete r.panel;
      const m3 = iou(s.m.texts.filter(t => !t.in_foot && !(ex.repeated?.texts || []).includes(t.text)), g.m.texts.filter(t => !t.in_foot));
      const rs = ratio(s.m, ex.repeated?.texts || []), rg = ratio(g.m); const m4 = rs && rg ? +Math.abs(rg / rs - 1).toFixed(3) : null;
      const p = { src_slide: s.index + 1, layout: s.layout, ...r, m3_iou: m3, m4_err: m4, overflow: overflow[i] };
      p.pass_m1 = r.m1_avg <= THRESH.m1_avg && r.m1_bg <= THRESH.m1_bg; p.pass_m2 = r.m2_diff <= THRESH.m2_diff && r.m2_corr >= THRESH.m2_corr; p.pass_m3 = m3 >= THRESH.m3_iou; p.pass_m4 = m4 == null || m4 <= THRESH.m4_err;
      p.pass = p.pass_m1 && (p.pass_m2 || p.pass_m3); pairs.push(p);
    }
    const sheet = await cp.eval(`window.__ptStack(${JSON.stringify(panels)})`, 120000); await cp.close();
    const comparePng = path.join(work, 'compare.png'); fs.writeFileSync(comparePng, Buffer.from(sheet.split(',')[1], 'base64'));
    // M5 모션 · M6 접근성(템플릿 변수 기준)
    const v = spec.variables; const roles = spec.animation.roles || {}; const srcRoles = tk.motion.roles || {};
    const m5 = { same_family: Object.keys(srcRoles).every(r => !roles[r] || family(roles[r]) === family(srcRoles[r])), dur_err: (() => { const a = parseFloat(tk.vars['--dur']), b = parseFloat(v['--dur']); return a && b ? +Math.abs(b / a - 1).toFixed(2) : 0; })(), confidence: tk.motion.confidence };
    m5.pass = m5.same_family && m5.dur_err <= THRESH.m5_dur;
    const m6 = [['기본', v['--text'], v['--slide-bg'] || v['--bg']], ...(spec.layout_css || []).filter(r => r.props['--slide-bg'] || r.props['--text']).map(r => [r.selector, r.props['--text'] || v['--text'], r.props['--slide-bg'] || v['--slide-bg']])]
      .map(([where, fg, bg]) => { const a = parseColor(fg), b = parseColor(bg); return { where, ratio: a && b ? +contrast(a, b).toFixed(2) : null }; });
    const m6pass = m6.every(x => x.ratio == null || x.ratio >= THRESH.m6);
    const passed = pairs.filter(p => p.pass).length; const ratioOk = passed / pairs.length >= THRESH.pass_ratio;
    const result = { pass: m6pass && ratioOk && pairs.every(p => !p.overflow), pairs, m5, m6, m6_pass: m6pass, passed, total: pairs.length, thresholds: THRESH, compare_png: comparePng, hints: hints(pairs, ex, tk) };
    if (keepCompare && dir && fs.existsSync(dir) && spec.origin.kind !== '참고') fs.copyFileSync(comparePng, path.join(dir, 'compare.png'));
    return result;
  } finally { await browser.close(); }
}
function hints(pairs, ex) {
  const h = [];
  for (const p of pairs) {
    if (!p.pass_m1 && p.m1_bg > THRESH.m1_bg) h.push({ metric: 'M1', src_slide: p.src_slide, layout: p.layout, fix: 'slide-bg', value: p.palette_src[0], note: `배경 ΔE ${p.m1_bg} — 원본 배경 ${p.palette_src[0]} 로 --slide-bg 재보정` });
    if (!p.pass_m4 && p.m4_err != null) h.push({ metric: 'M4', src_slide: p.src_slide, layout: p.layout, fix: 'type-scale', note: `제목/본문 비율 오차 ${(p.m4_err * 100).toFixed(0)}% — --fs-h2/--fs-body 재보정` });
    if (!p.pass_m3 && !p.pass_m2) h.push({ metric: 'M3', src_slide: p.src_slide, layout: p.layout, fix: 'spacing', note: `텍스트 배치 IoU ${p.m3_iou} — --pad-x/--pad-y/--gap 또는 레이아웃 분류(${p.layout}) 재검토` });
    if (p.overflow) h.push({ metric: 'render', src_slide: p.src_slide, fix: 'overflow', note: `parity 슬라이드 넘침 ${p.overflow}개 — 글자 크기를 낮추세요` });
  }
  void ex; return h;
}
/** 보정 힌트 → spec 자동 수정(최대 3회 루프에서 사용, 모델이 직접 고쳐도 됨) */
export function applyHints(spec, result, ex) {
  const changes = []; const v = spec.variables;
  for (const h of result.hints) {
    if (h.fix === 'slide-bg') { const sel = `.slide[data-layout="${h.layout}"]`; let r = spec.layout_css.find(x => x.selector === sel); if (!r) { r = { selector: sel, props: {} }; spec.layout_css.push(r); }
      if (r.props['--slide-bg'] !== h.value) { r.props['--slide-bg'] = h.value; const bg = parseColor(h.value), t = parseColor(r.props['--text'] || v['--text']); if (bg && t && contrast(t, bg) < 4.5) { const w = contrast([255, 255, 255], bg) >= contrast([17, 17, 17], bg) ? '#ffffff' : '#111111'; r.props['--text'] = w; r.props['--text-2'] = w === '#ffffff' ? '#d0d0d0' : '#444444'; } changes.push(`${sel} --slide-bg → ${h.value}`); } }
    if (h.fix === 'overflow' || h.fix === 'type-scale') { const p = result.pairs.find(x => x.src_slide === h.src_slide); const s = ex.slides.find(x => x.index + 1 === h.src_slide); void s;
      if (h.fix === 'overflow') for (const k of ['--fs-body', '--fs-h2']) { const n = parseFloat(v[k]); if (n > 32) { v[k] = `${Math.round(n * 0.9)}px`; changes.push(`${k} ${n}px → ${v[k]} (넘침)`); } }
      else if (p && p.m4_err > 0) { /* 비율 오차는 방향을 알 수 없으므로 모델 판단에 맡김 */ } }
  }
  return [...new Set(changes)];
}
export function reportMd(spec, result, ex, tk, rounds = []) {
  const L = []; const yes = b => b ? '✅' : '❌';
  L.push(`# 추출 템플릿 보고서 — ${spec.id}`, '', `- 이름: ${spec.name} (${spec.name_en}) · 용도: ${spec.use} · 분위기: ${spec.mood}`, `- 구분: **${spec.origin.kind}** · 방법: extracted · 어댑터: ${ex.adapter} (신뢰도 ${ex.adapter_confidence}) · 원본 슬라이드 ${ex.slide_count}장 중 표본 ${ex.sampled.length}장`,
    `- 상태: **${result.pass ? 'final' : 'draft'}** · 대응 쌍 통과 ${result.passed}/${result.total} (기준 ${THRESH.pass_ratio * 100}%) · M6 ${yes(result.m6_pass)}`, `- 생성: ${ex.created}`, '');
  L.push('## 지표 (초기 가설 합격선)', '', `M1 팔레트 평균 ΔE ≤ ${THRESH.m1_avg}·배경 ≤ ${THRESH.m1_bg} · M2 휘도 차 ≤ ${THRESH.m2_diff}·에지 상관 ≥ ${THRESH.m2_corr} · M3 IoU ≥ ${THRESH.m3_iou} · M4 ±${THRESH.m4_err * 100}% · 통과 = M1 + (M2 또는 M3)`, '',
    '| 원본 | 레이아웃 | M1 평균/배경 | M2 차/상관 | M3 IoU | M4 오차 | 넘침 | 통과 |', '|---|---|---|---|---|---|---|---|',
    ...result.pairs.map(p => `| ${p.src_slide} | ${p.layout} | ${p.m1_avg} / ${p.m1_bg} ${yes(p.pass_m1)} | ${p.m2_diff} / ${p.m2_corr} ${yes(p.pass_m2)} | ${p.m3_iou} ${yes(p.pass_m3)} | ${p.m4_err ?? '—'} ${yes(p.pass_m4)} | ${p.overflow} | ${yes(p.pass)} |`), '');
  L.push(`- M5 모션: 같은 계열 ${yes(result.m5.same_family)} · duration 오차 ${result.m5.dur_err} · 추정 신뢰도 ${result.m5.confidence}`, `- M6 대비: ${result.m6.map(x => `${x.where} ${x.ratio}:1`).join(' · ')}`, '');
  if (rounds.length) L.push('## 보정 내역', '', ...rounds.map((r, i) => `- ${i + 1}회차: ${r.length ? r.join(', ') : '변경 없음'}`), '');
  L.push('## 미관측·낮은 신뢰도·주의', '', ...(spec.notes_for_report || []).map(n => `- ${n}`), ...Object.entries(tk.confidence || {}).filter(([, c]) => c === 'low').map(([k]) => `- 신뢰도 낮음: ${k}`), '');
  L.push('## 라이선스·고지', '', spec.origin.kind === '차용' ? `- 차용: ${spec.origin.sources.map(s => `${s.name} (${s.license}) ${s.copyright || ''}`).join('; ')} → NOTICE 포함` : spec.origin.kind === '자체' ? '- 자체: 사용자가 소유/사용 허락을 확인함(attested)' : '- 참고: 라이선스 불명/제한 → 값만 사용, 비교 이미지(compare.png)는 작업 폴더에만 둠',
    '- 원본 CSS·문구·이미지·로고·폰트 파일은 복사하지 않음. provenance.json 에는 경로·URL·제목 대신 SHA-256 만 기록', '');
  L.push('## 사용법', '', `- \`ppt-html-make\` 의 deck.json 에서 \`"template": "${spec.id}"\` (템플릿 폴더가 ./.ppt-html/templates 가 아니면 \`--templates-dir <폴더>\`)`, '');
  return L.join('\n');
}
