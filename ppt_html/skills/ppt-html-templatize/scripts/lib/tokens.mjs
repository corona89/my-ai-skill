// T4: 측정값 → 테마 변수 초안(§8.3 역할 배정, §8.4 매핑). 결정적 규칙만 쓰고, 판단이 필요한 곳은 notes/confidence 로 남긴다.
import { parseColor, toHex, cluster, contrast, ensureContrast, chroma, lightness, mix, over, deltaE } from './color.mjs';
import { mapFont, kindOf, stack } from './fontmap.mjs';
import { motionFromAnims, mode } from './motion.mjs';

const q = (arr, p) => { if (!arr.length) return null; const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))]; };
const wmedian = (pairs) => { const s = pairs.filter(p => p[1] > 0).sort((a, b) => a[0] - b[0]); const tot = s.reduce((a, p) => a + p[1], 0); let acc = 0; for (const [v, w] of s) { acc += w; if (acc >= tot / 2) return v; } return null; };
const rnd = (v, step = 2) => Math.round(v / step) * step;
const clampN = (v, a, b, notes, name) => { if (v == null) return v; const c = Math.min(b, Math.max(a, v)); if (c !== v) notes.push(`${name} ${Math.round(v)}px → ${c}px (런타임 레이아웃 허용 범위 ${a}~${b}px 로 보정)`); return c; };

export function deriveTokens(ex) {
  const notes = [], corrections = [], conf = {};
  if (ex.adapter === 'ours' && ex.extras && ex.extras.root) return fromOurs(ex, notes);
  const slides = ex.slides;
  // ── 색
  const bgEntries = slides.map(s => ({ rgb: s.m.bg, weight: 3 * 100, role: 'bg', layout: s.layout }));
  const bgCl = cluster(bgEntries, 0.03); const mainBg = bgCl[0].rgb;
  const entries = [];
  for (const s of slides) {
    const bg = s.m.bg;
    for (const t of s.m.texts) { if (!t.color) continue; const inl = (t.inline_colors || []).reduce((a, x) => a + x.len, 0); const rgb = over(t.color, bg); entries.push({ rgb, weight: Math.max(1, t.len - inl) * (t.fs / 40) ** 2 * 2 * (t.heading ? 1 : 1.2), role: t.link ? 'link' : t.heading || t.fs >= 64 ? 'heading' : t.fs < 30 ? 'small' : 'text' });
      for (const x of t.inline_colors || []) entries.push({ rgb: over(x.color, bg), weight: x.len * (t.fs / 40) ** 2 * 2, role: x.link ? 'link' : 'text' }); }
    for (const b of s.m.boxes) { if (b.bg && !b.hero) entries.push({ rgb: over(b.bg, bg), weight: (b.rect.w * b.rect.h) / 20000, role: b.text_chars ? 'surface' : 'shape' });
      if (b.border_color && b.border_w > 0) entries.push({ rgb: over(b.border_color, bg), weight: (b.rect.w + b.rect.h) * b.border_w / 2000, role: 'border' }); if (b.hero && b.bg) entries.push({ rgb: over(b.bg, bg), weight: 50, role: 'shape' }); }
  }
  const cl = cluster(entries, 0.04);
  const roleW = (c, r) => c.roles[r] || 0;
  const textC = cl.filter(c => roleW(c, 'text') + roleW(c, 'heading') > 0 && deltaE(c.rgb, mainBg) > 0.08).sort((a, b) => (roleW(b, 'text') + roleW(b, 'heading') * 0.5) - (roleW(a, 'text') + roleW(a, 'heading') * 0.5));
  let text = textC[0]?.rgb || (lightness(mainBg) > 0.6 ? [20, 20, 20] : [240, 240, 240]);
  const heading = cl.filter(c => roleW(c, 'heading') > 0).sort((a, b) => roleW(b, 'heading') - roleW(a, 'heading'))[0]?.rgb || text;
  let text2 = textC.find(c => c !== textC[0] && contrast(c.rgb, mainBg) < contrast(text, mainBg) && chroma(c.rgb) < 0.08)?.rgb || mix(text, mainBg, 0.35);
  const accents = cl.filter(c => c.chroma >= 0.06 && deltaE(c.rgb, mainBg) > 0.1).sort((a, b) => (b.weight * (1 + 2 * roleW(b, 'link') / (b.weight || 1)) * (1 + b.chroma)) - (a.weight * (1 + 2 * roleW(a, 'link') / (a.weight || 1)) * (1 + a.chroma)));
  const acc = []; for (const c of accents) if (acc.every(a => deltaE(a, c.rgb) > 0.08)) acc.push(c.rgb);
  if (!acc.length) { acc.push(chroma(heading) >= 0.06 ? heading : lightness(mainBg) > 0.6 ? [31, 78, 156] : [76, 141, 255]); notes.push('채도 있는 강조색 미관측 → 기본 강조색 사용(모델 확인 필요)'); conf.accent = 'low'; }
  while (acc.length < 3) acc.push(rotate(acc[0], acc.length * 120));
  const surfaceC = cl.filter(c => roleW(c, 'surface') > 0 && deltaE(c.rgb, mainBg) > 0.015).sort((a, b) => roleW(b, 'surface') - roleW(a, 'surface'))[0];
  const surface = surfaceC?.rgb || mix(mainBg, text, 0.06); if (!surfaceC) notes.push('카드/패널 배경 미관측 → 배경과 글자색을 6% 섞은 값');
  const borderC = cl.filter(c => roleW(c, 'border') > 0).sort((a, b) => roleW(b, 'border') - roleW(a, 'border'))[0];
  const border = borderC?.rgb || mix(mainBg, text, 0.16);
  // 대비 보정(WCAG 4.5:1)
  const fix = (name, rgb, bg, min = 4.5) => { const r = ensureContrast(rgb, bg, min); if (r.changed) corrections.push(`${name} ${r.from} → ${r.to} (대비 ${contrast(rgb, bg).toFixed(2)} → ${r.ratio}:1)`); return r.rgb; };
  text = fix('--text', text, mainBg); text2 = fix('--text-2', text2, mainBg); const surfaceText = contrast(text, surface) < 4.5 ? corrections.push(`카드 위 글자 대비 ${contrast(text, surface).toFixed(2)}:1 — --surface 조정 권장`) : 0; void surfaceText;
  const accentInk = contrast([255, 255, 255], acc[0]) >= contrast([17, 17, 17], acc[0]) ? [255, 255, 255] : [17, 17, 17];
  const vars = {
    '--bg': toHex(mainBg), '--slide-bg': toHex(mainBg), '--bg-2': toHex(mix(mainBg, text, 0.04)), '--surface': toHex(surface), '--surface-2': toHex(mix(surface, text, 0.06)),
    '--text': toHex(text), '--text-2': toHex(text2), '--accent': toHex(acc[0]), '--accent-2': toHex(acc[1]), '--accent-3': toHex(acc[2]), '--accent-ink': toHex(accentInk), '--border': toHex(border),
    '--chart-1': toHex(acc[0]), '--chart-2': toHex(acc[1]), '--chart-3': toHex(acc[2]), '--chart-4': toHex(text2), '--card-bg': toHex(surface),
  };
  // 배경 이미지·그라디언트
  const bgImgs = slides.map(s => s.m.bg_image).filter(Boolean);
  if (bgImgs.some(b => b.kind === 'image')) notes.push(`배경 이미지 ${bgImgs.filter(b => b.kind === 'image').length}장 — 복사하지 않고 평균 배경색만 사용(§8.9-1)`);
  const pat = bgImgs.find(b => b.kind === 'pattern'); if (pat) { vars['--bg-pattern'] = pat.value; vars['--bg-pattern-size'] = pat.size || 'auto'; }
  // ── 타이포
  const T = slides.flatMap(s => s.m.texts.map(t => ({ ...t, layout: s.layout, si: s.index })));
  const headings = slides.filter(s => s.layout !== 'cover' && s.layout !== 'closing').map(s => { const o = s.m.texts.slice().sort((a, b) => b.fs - a.fs); return o.find(t => !t.numeric && t.len > 1) || o[0]; }).filter(Boolean);   // 큰 숫자(KPI)는 제목이 아님
  const coverMax = slides.filter(s => s.layout === 'cover').map(s => Math.max(...s.m.texts.map(t => t.fs), 0)).filter(Boolean);
  const body = T.filter(t => !t.heading && !t.in_code && !t.numeric && t.len >= 8 && t.fs < 70);
  const fsBody = wmedian(body.map(t => [t.fs, t.len])) ?? 40;
  const fsH2 = q(headings.map(t => t.fs), 0.5) ?? fsBody * 1.8;
  const fsHero = coverMax.length ? Math.max(...coverMax) : fsH2 * 1.6;
  const small = T.filter(t => t.fs < fsBody * 0.9 && !t.in_code).map(t => t.fs);
  const kick = T.filter(t => (t.transform === 'uppercase' || t.ls_em >= 0.08) && t.fs < fsH2 * 0.6);
  const kpis = T.filter(t => t.numeric && t.fs >= fsBody * 1.5).map(t => t.fs);
  const quotes = T.filter(t => t.in_quote).map(t => t.fs);
  const h3 = T.filter(t => t.htag === 'h3').map(t => t.fs);
  // 원본 비율 유지: 런타임 상한을 넘으면 전체를 같은 배율로 줄인 뒤 하한만 개별 보정
  const raw = { '--fs-body': fsBody, '--fs-h2': fsH2, '--fs-hero': fsHero, '--fs-small': q(small, 0.3) ?? fsBody * 0.7, '--fs-kicker': kick.length ? q(kick.map(t => t.fs), 0.5) : fsBody * 0.7,
    '--fs-kpi': kpis.length ? Math.max(...kpis) : fsH2 * 1.5, '--fs-quote': quotes.length ? q(quotes, 0.5) : fsH2 * 1.05, '--fs-h3': h3.length ? q(h3, 0.5) : fsH2 * 0.6 };
  const MAX = { '--fs-body': 52, '--fs-h2': 110, '--fs-hero': 176, '--fs-kpi': 150, '--fs-quote': 96, '--fs-h3': 64, '--fs-small': 34, '--fs-kicker': 40 };
  const MIN = { '--fs-body': 30, '--fs-h2': 56, '--fs-hero': 88, '--fs-kpi': 72, '--fs-quote': 52, '--fs-h3': 36, '--fs-small': 28, '--fs-kicker': 24 };
  const scale = Math.min(1, ...['--fs-body', '--fs-h2', '--fs-hero'].map(k2 => MAX[k2] / raw[k2]));
  if (scale < 1) notes.push(`글자 크기 전체를 ×${scale.toFixed(2)} 로 축소(원본 비율 유지, 본문 ${Math.round(raw['--fs-body'])}px → ${Math.round(raw['--fs-body'] * scale)}px)`);
  const sz = {}; for (const [k2, v] of Object.entries(raw)) sz[k2] = clampN(rnd(v * scale), MIN[k2], MAX[k2], notes, k2);
  sz['--fs-h1'] = Math.round(sz['--fs-hero'] * 1.15);
  for (const [k, v] of Object.entries(sz)) vars[k] = `${v}px`;
  if (!kpis.length) notes.push('큰 숫자(KPI) 미관측 → --fs-kpi 는 제목 크기에서 추정'); if (!quotes.length) notes.push('인용 미관측 → --fs-quote 는 제목 크기에서 추정');
  // 폰트
  const pickFam = arr => mode(arr.map(t => t.families).filter(Boolean));
  const famH = pickFam(headings.length ? headings : T), famB = pickFam(body.length ? body : T), famM = pickFam(T.filter(t => t.in_code));
  const fonts = [], original = [];
  const useFont = (fams, varName, kindHint) => { if (!fams) return null; const r = mapFont(fams); const kind = kindHint || kindOf(fams); original.push({ role: varName, original: r.original, replaced_with: r.family, reason: r.reason });
    if (!fonts.some(f => f.family === r.entry.family)) fonts.push({ family: r.entry.family, css: r.entry.css, license: r.entry.license, source: r.entry.source }); vars[varName] = stack(r.family, kind); return r; };
  useFont(famH, '--font-display'); useFont(famB, '--font-body'); if (famM) useFont(famM, '--font-mono', 'mono');
  const hw = headings.map(t => t.fw); vars['--fw-title'] = String(mode(hw.map(String)) || 800); vars['--fw-display'] = String(Math.max(+vars['--fw-title'], ...slides.filter(s => s.layout === 'cover').flatMap(s => s.m.texts.filter(t => t.fs >= fsHero * 0.9).map(t => t.fw)))); vars['--fw-body'] = String(mode(body.map(t => String(t.fw))) || 400);
  const hl = headings.map(t => t.ls_em); vars['--ls-display'] = `${(q(hl, 0.5) ?? -0.02).toFixed(3).replace(/\.?0+$/, '') || 0}em`;
  vars['--title-transform'] = mode(headings.map(t => t.transform)) === 'uppercase' ? 'uppercase' : 'none';
  if (kick.length) { vars['--ls-kicker'] = `${(q(kick.map(t => t.ls_em), 0.5) || 0.12).toFixed(2)}em`; vars['--kicker-transform'] = mode(kick.map(t => t.transform)) === 'uppercase' ? 'uppercase' : 'none'; }
  const lhs = body.map(t => t.lh).filter(v => v > 0.9 && v < 2.4); if (lhs.length) vars['--lh-body'] = String(q(lhs, 0.5));
  // ── 간격·모양
  // 레터박스 오프셋(비 16:9 원본)은 빼고 잰다 — 여백은 원본 캔버스 기준
  const off = s => s.m.fit_offset || [0, 0];
  const lefts = slides.flatMap(s => s.m.texts.filter(t => t.len > 2 && t.rect.w < 1800).map(t => t.rect.x - off(s)[0])), tops = slides.map(s => Math.min(...s.m.texts.map(t => t.rect.y), 1080) - off(s)[1]).filter(v => v < 1000);
  vars['--pad-x'] = `${clampN(rnd(q(lefts, 0.1) ?? 150, 10), 80, 240, notes, '--pad-x')}px`; vars['--pad-y'] = `${clampN(rnd(q(tops, 0.2) ?? 110, 10), 60, 180, notes, '--pad-y')}px`;
  const cards = slides.flatMap(s => s.m.boxes.filter(b => !b.hero && b.text_chars > 0));
  if (cards.length) {
    const rad = q(cards.map(b => b.radius), 0.5); vars['--radius'] = `${Math.round(Math.min(rad, 64))}px`; vars['--radius-sm'] = `${Math.round(Math.min(rad, 64) / 2)}px`;
    vars['--card-pad'] = `${clampN(rnd(q(cards.map(b => b.pad), 0.5) || 40), 20, 72, notes, '--card-pad')}px`;
    const sh = mode(cards.map(b => b.shadow || 'none')); vars['--card-shadow'] = sh === 'none' ? 'none' : scaleShadow(sh, ex.k || 1); vars['--shadow'] = vars['--card-shadow'] === 'none' ? '0 20px 50px rgba(0,0,0,.25)' : vars['--card-shadow'];
    const bws = cards.filter(b => b.border_w > 0 && b.border_sides.length === 4); vars['--border-w'] = `${bws.length > cards.length / 2 ? Math.max(1, Math.round(q(bws.map(b => b.border_w), 0.5))) : 1}px`;
    vars['--card-border'] = bws.length > cards.length / 2 ? `${vars['--border-w']} solid ${vars['--border']}` : 'none';
    if (cards.some(b => b.backdrop)) { vars['--card-blur'] = 'blur(16px)'; notes.push('backdrop-filter 사용 카드 → --card-blur (PPTX 위험)'); }
  } else { notes.push('카드/패널 미관측 → 모양 변수(--radius, --card-*) 는 런타임 기본값'); conf.shape = 'low'; }
  // ── 히어로 도형 · 레이아웃별 덮어쓰기
  const layoutCss = [];
  for (const L of ['cover', 'closing', 'quote']) {
    const s = slides.find(x => x.layout === L); if (!s) continue;
    const props = {};
    if (deltaE(s.m.bg, mainBg) > 0.03) { const lbg = s.m.bg; props['--slide-bg'] = toHex(lbg); const tt = s.m.texts.slice().sort((a, b) => b.fs * b.len - a.fs * a.len)[0];
      const lt = tt && tt.color ? ensureContrast(over(tt.color, lbg), lbg).rgb : (lightness(lbg) > 0.6 ? [20, 20, 20] : [245, 245, 245]); props['--text'] = toHex(lt); props['--text-2'] = toHex(ensureContrast(mix(lt, lbg, 0.3), lbg).rgb); }
    const shapes = s.m.boxes.filter(b => !b.text_chars && b.bg && b.opacity > 0.2).sort((a, b) => b.rect.w * b.rect.h - a.rect.w * a.rect.h);
    if (shapes[0] && (L === 'cover' || L === 'closing')) { const h = shapes[0]; const r = h.rect;
      layoutCss.push({ selector: `.slide[data-layout="${L}"] .hero-shape`, props: { left: `${Math.round(r.x)}px`, top: `${Math.round(r.y)}px`, width: `${Math.round(r.w)}px`, height: `${Math.round(r.h)}px`, right: 'auto', bottom: 'auto', background: toHex(over(h.bg, s.m.bg)), 'border-radius': h.radius >= Math.min(r.w, r.h) / 2 - 1 ? '50%' : `${Math.round(h.radius)}px`, opacity: '1' } });
      if (L === 'cover') vars['--hero-bg'] = toHex(over(h.bg, s.m.bg)); }
    if (Object.keys(props).length) layoutCss.push({ selector: `.slide[data-layout="${L}"]`, props });
  }
  if (!slides.some(s => s.layout === 'cover' && s.m.boxes.some(b => !b.text_chars && b.bg))) { notes.push('표지 히어로 도형 미관측 → 표지 도형 숨김(원본에 없는 장식을 만들지 않음)'); layoutCss.push({ selector: '.slide[data-layout="cover"] .hero-shape', props: { opacity: '0' } }, { selector: '.slide[data-layout="closing"] .hero-shape', props: { opacity: '0' } }); }
  const coverT = slides.find(s => s.layout === 'cover')?.m.texts || [];
  if (coverT.length) { const al = mode(coverT.map(t => t.align)); if (al === 'center') { vars['--cover-align'] = 'center'; vars['--cover-text-align'] = 'center'; } }
  // 가운데 정렬 덱(reveal center:true 등): 본문 레이아웃도 가운데로
  const withText = slides.filter(s => s.m.texts.some(x => x.len > 2));
  const centered = withText.filter(s => { const top = s.m.texts.filter(x => x.len > 2).sort((a, b) => b.fs - a.fs)[0]; return top.align === 'center' && Math.abs(top.rect.x + top.rect.w / 2 - 960) < 120; }).length;
  if (withText.length && centered >= withText.length * 0.6) { vars['--cover-align'] = 'center'; vars['--cover-text-align'] = 'center';
    for (const L of ['toc', 'content', 'two-col', 'data', 'quote']) layoutCss.push({ selector: `.slide[data-layout="${L}"]`, props: { 'justify-content': 'center', 'align-items': 'center', 'text-align': 'center' } });
    layoutCss.push({ selector: '.slide .bullets', props: { 'text-align': 'left' } }); notes.push(`가운데 정렬 슬라이드 ${centered}/${withText.length} → 본문 레이아웃을 가운데 정렬(justify/align center)`); }
  if (heading && deltaE(heading, text) > 0.06) layoutCss.push({ selector: '.slide .title', props: { color: toHex(ensureContrast(heading, mainBg).rgb) } });
  // ── 모션
  const motion = deriveMotion(ex, notes);
  Object.assign(vars, motion.vars);
  for (const L of ex.unobserved || []) notes.push(`레이아웃 '${L}' 미관측 → 변수 기본값 유지`);
  return { vars, layout_css: layoutCss, fonts, original_fonts: original, motion: motion.summary, notes, corrections, confidence: { colors: conf.accent || 'medium', typography: headings.length >= 2 ? 'medium' : 'low', shape: conf.shape || 'medium', motion: motion.summary.confidence } };
}
function deriveMotion(ex, notes) {
  const vars = {}; const summary = { roles: {}, transition: 'fade', confidence: 'low', source: ex.adapter };
  const allAnims = ex.slides.flatMap(s => s.m.anims);
  const m = motionFromAnims(allAnims);
  const R = { kicker: 'fade-right', title: 'fade-up', body: 'fade-up', card: 'fade-up', chart: 'grow-y', quote: 'fade-up', deco: 'fade' };
  if (ex.adapter === 'reveal') {
    const x = ex.extras || {}; summary.transition = x.transition || 'fade'; vars['--dur'] = `${x.dur || 0.8}s`; vars['--vt-dur'] = `${Math.min(0.8, x.dur || 0.6)}s`;
    const frag = (x.fragment_classes && x.fragment_classes.length ? x.fragment_classes : ex.slides.flatMap(s => s.m.fragments.flatMap(f => f.classes))); const fm = mode(frag.map(c => FRAG[c] || null).filter(Boolean));
    if (fm) { R.body = fm; summary.confidence = 'medium'; } else notes.push('프래그먼트 효과 미관측 → 본문 입장 모션 기본값(fade-up)');
    R.title = 'fade'; R.kicker = 'fade'; notes.push('reveal 은 제목 입장 애니메이션이 없음 → title/kicker 는 절제된 fade(신뢰도 낮음)');
    if (x.auto_animate_slides) notes.push(`auto-animate 슬라이드 ${x.auto_animate_slides}개 → 모프(data-morph)로 대응 가능`);
    summary.reveal = { transition: x.config?.transition, speed: x.config?.transitionSpeed };
  } else if (m.observed) {
    Object.assign(R, m.roles); summary.confidence = Object.values(m.confidence).includes('medium') ? 'medium' : 'low';
    if (m.dur_ms) vars['--dur'] = `${(m.dur_ms / 1000).toFixed(2)}s`; if (m.stagger_ms) vars['--stagger'] = `${Math.round(m.stagger_ms)}ms`; if (m.easing && /cubic-bezier|ease/.test(m.easing)) vars['--ease'] = m.easing;
  } else notes.push('측정 가능한 CSS 애니메이션 없음 → 모션 기본값(confidence: low). JS 구동 모션은 v1 에서 추출하지 않음');
  for (const [r, n] of Object.entries(R)) vars[`--anim-${r}`] = `k-${n}`;
  vars['--transition'] = summary.transition; summary.roles = R;
  return { vars, summary };
}
const FRAG = { 'fade-in': 'fade', 'fade-up': 'fade-up', 'fade-down': 'fade-down', 'fade-left': 'fade-left', 'fade-right': 'fade-right', 'zoom-in': 'zoom-in', grow: 'pop', 'fade-in-then-out': 'fade', 'fade-in-then-semi-out': 'fade' };
function rotate(rgb, deg) { const c = rgb.map(v => v / 255); const [r, g, b] = c; const max = Math.max(r, g, b), min = Math.min(r, g, b); let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) { const d = max - min; s = l > 0.5 ? d / (2 - max - min) : d / (max + min); h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  h = (h + deg) % 360; const C = (1 - Math.abs(2 * l - 1)) * Math.max(s, 0.45), X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = l - C / 2;
  const [R, G, B] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X]; return [(R + m) * 255, (G + m) * 255, (B + m) * 255]; }
function scaleShadow(s, k) { return s.replace(/(-?[\d.]+)px/g, (_, n) => `${Math.round(parseFloat(n) * k)}px`); }

/** ours 어댑터: 런타임 변수를 그대로 읽는다(자기 런타임 라운드트립) */
function fromOurs(ex, notes) {
  const root = ex.extras.root; const vars = {};
  for (const [k, v] of Object.entries(root)) { if (!v) continue; if (/url\(/i.test(v)) { vars[k] = k === '--bg-pattern' ? 'none' : ''; notes.push(`${k} 의 이미지/SVG(url) 값은 복사하지 않음 → ${k === '--bg-pattern' ? 'none' : '기본값'}(§8.9-1)`); if (!vars[k]) delete vars[k]; continue; } vars[k] = v.replace(/\s+/g, ' '); }
  const fonts = []; const original = [];
  for (const k of ['--font-display', '--font-body', '--font-mono']) { if (!vars[k]) continue; const r = mapFont(vars[k]); original.push({ role: k, original: r.original, replaced_with: r.family, reason: r.reason });
    if (!fonts.some(f => f.family === r.entry.family)) fonts.push({ family: r.entry.family, css: r.entry.css, license: r.entry.license, source: r.entry.source }); if (r.replaced) vars[k] = stack(r.family, kindOf(vars[k])); }
  const layoutCss = [];
  for (const [L, o] of Object.entries(ex.extras.layouts || {})) {
    if (Object.keys(o.vars).length) layoutCss.push({ selector: `.slide[data-layout="${L}"]`, props: o.vars });
    if (o.hero) { const h = o.hero; layoutCss.push({ selector: `.slide[data-layout="${L}"] .hero-shape`, props: { left: `${h.left}px`, top: `${h.top}px`, width: `${h.width}px`, height: `${h.height}px`, right: 'auto', bottom: 'auto', background: toHex(parseColor(h.background) || [0, 0, 0]), 'border-radius': h.radius, opacity: h.opacity } }); }
  }
  // 구조 요소 색 덮어쓰기(예: .kpi .v 가 accent-2) — 모든 관측 레이아웃에서 같으면 공통 규칙, 아니면 레이아웃별
  const bySel = {};
  for (const [L, o] of Object.entries(ex.extras.layouts || {})) for (const [sel, c] of Object.entries(o.colors || {})) { const rgb = parseColor(c); if (!rgb || (rgb[3] ?? 1) < 0.99) continue; (bySel[sel] ||= []).push([L, toHex(rgb)]); }
  for (const [sel, list] of Object.entries(bySel)) {
    const present = Object.values(ex.extras.layouts || {}).filter(o => o.colors && sel in o.colors).length;
    const uniq = [...new Set(list.map(x => x[1]))];
    if (uniq.length === 1 && present === list.length && list.length >= 2) layoutCss.push({ selector: `.slide ${sel}`, props: { color: uniq[0] } });
    else for (const [L, hex] of list) layoutCss.push({ selector: `.slide[data-layout="${L}"] ${sel}`, props: { color: hex } });
    notes.push(`${sel} 색이 런타임 기본 규칙과 다름 → layout_css 로 이식(${list.map(x => x.join(':')).join(', ')})`);
  }
  const roles = Object.fromEntries(['kicker', 'title', 'body', 'card', 'chart', 'quote', 'deco'].map(r => [r, String(vars[`--anim-${r}`] || 'k-fade-up').replace(/^k-/, '')]));
  for (const L of ex.unobserved || []) notes.push(`레이아웃 '${L}' 미관측 → 변수 기본값 유지`);
  notes.push('ours 어댑터: 런타임 CSS 변수·레이아웃별 계산값을 직접 읽음(장식 의사요소 ::before/::after 는 옮기지 않음)');
  return { vars, layout_css: layoutCss, fonts, original_fonts: original, motion: { roles, transition: vars['--transition'] || 'fade', confidence: 'high', source: 'ours' }, notes, corrections: [], confidence: { colors: 'high', typography: 'high', shape: 'high', motion: 'high' } };
}
