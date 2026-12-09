// 생성물 — tools/bundle.mjs 가 skills/ppt-html-make/scripts/lib/build.mjs 에서 복사(직접 수정 금지)
// deck.json → 단일 HTML (기획서 §5.3, §6). 런타임·테마 CSS/JS 인라인, 웹폰트는 CDN <link> 유지.
import fs from 'node:fs';
import path from 'node:path';
import { getTemplate, lowRiskAlternatives } from './templates.mjs';
import { applyFontSuffix } from './fonts.mjs';
import {
  BUNDLED_TEMPLATES, VERSION, LAYOUTS, ROLES, ANIM_NAMES, ANIM_L1, L2_TO_L1, TRANSITIONS, INTENSITY, LIMITS,
  InputError, escapeHtml, inline, plain, readCssVars, toSeconds,
} from './util.mjs';

const SCHEMA = 'ppt-html.deck/v1';
const LAYOUT_LABEL = { cover: '표지', toc: '목차', content: '본문', 'two-col': '2단 비교', data: '데이터', quote: '인용', closing: '마무리', custom: '사용자 정의' };

/** deck.json 스키마 검사 → { errors, warnings } (build --check-spec) */
export function checkSpec(deck) {
  const errors = [], warnings = [];
  const E = m => errors.push(m), W = m => warnings.push(m);
  if (!deck || typeof deck !== 'object') { E('deck.json 이 객체가 아닙니다'); return { errors, warnings }; }
  if (deck.schema && deck.schema !== SCHEMA) W(`schema '${deck.schema}' — 지원 스키마는 '${SCHEMA}'`);
  if (!deck.template || typeof deck.template !== 'string') E('template(템플릿 id) 가 필요합니다');
  if (deck.intensity && !INTENSITY[deck.intensity]) E(`intensity 는 calm|standard|max 중 하나 (받은 값: ${deck.intensity})`);
  if (deck.transition != null && !TRANSITIONS.includes(deck.transition)) E(`transition 은 ${TRANSITIONS.join('|')} 또는 null`);
  if (deck.vars && (typeof deck.vars !== 'object' || Object.keys(deck.vars).some(k => !/^--[a-z0-9-]+$/i.test(k)))) E('vars 는 { "--변수": "값" } 형태여야 합니다');
  if (deck.vars) for (const [k, v] of Object.entries(deck.vars)) if (/[;{}<>]|url\s*\(|expression|@import/i.test(String(v))) E(`vars.${k} 값에 허용되지 않는 문자/구문이 있습니다`);
  if (!Array.isArray(deck.slides) || !deck.slides.length) { E('slides 배열(1장 이상)이 필요합니다'); return { errors, warnings }; }
  const checkAnim = (where, anim) => {
    if (!anim) return;
    if (typeof anim !== 'object') return E(`${where}.anim 은 { 역할: 애니메이션 } 객체`);
    for (const [role, name] of Object.entries(anim)) {
      if (!ROLES.includes(role)) E(`${where}.anim 의 역할 '${role}' 은 ${ROLES.join('|')} 중 하나`);
      if (!ANIM_NAMES.includes(name)) E(`${where}.anim.${role} = '${name}' 은 알 수 없는 애니메이션 (가능: ${ANIM_NAMES.join(', ')})`);
    }
  };
  deck.slides.forEach((s, i) => {
    const at = `slides[${i}]`;
    if (!s || typeof s !== 'object') return E(`${at} 가 객체가 아닙니다`);
    const L = s.layout;
    if (L !== 'custom' && !LAYOUTS.includes(L)) return E(`${at}.layout '${L}' — 가능: ${LAYOUTS.join(', ')}, custom`);
    if (s.transition != null && !TRANSITIONS.includes(s.transition)) E(`${at}.transition 은 ${TRANSITIONS.join('|')}`);
    checkAnim(at, s.anim);
    const need = (k, type = 'string') => { if (type === 'array' ? !Array.isArray(s[k]) || !s[k].length : typeof s[k] !== 'string' || !s[k].trim()) E(`${at} (${L}) 에 '${k}' 가 필요합니다`); };
    const titleLen = t => { if (typeof t !== 'string') return; const lines = t.split('\n'); const n = plain(t).replace(/\s+/g, ' ').length;
      if (n > LIMITS.titleChars * LIMITS.titleLines || lines.length > LIMITS.titleLines) W(`${at} 제목이 깁니다(${n}자/${lines.length}줄, 권장 ≤${LIMITS.titleChars}자·${LIMITS.titleLines}줄): "${plain(t).slice(0, 30)}…"`);
      else if (n > LIMITS.titleChars && lines.length === 1) W(`${at} 제목 ${n}자 — ${LIMITS.titleChars}자 초과(줄바꿈 \\n 으로 2줄 이내 권장)`); };
    switch (L) {
      case 'cover': need('title'); titleLen(s.title); if (s.meta && !Array.isArray(s.meta)) E(`${at}.meta 는 문자열 배열`); break;
      case 'closing': need('title'); break;
      case 'toc': need('items', 'array'); if (Array.isArray(s.items) && s.items.length > 8) W(`${at} 목차 항목 ${s.items.length}개 — 8개 이하 권장`); break;
      case 'content': {
        need('title'); titleLen(s.title);
        if (!Array.isArray(s.bullets) || !s.bullets.length) { if (!s.callout && !s.image) E(`${at} (content) 에 bullets 가 필요합니다`); }
        else {
          if (s.bullets.length > LIMITS.bullets) W(`${at} 불릿 ${s.bullets.length}개 — ${LIMITS.bullets}개 이하 권장(슬라이드 분할)`);
          s.bullets.forEach((b, j) => { const t = typeof b === 'string' ? b : `${b?.strong || ''} ${b?.text || ''}`; if (typeof b !== 'string' && (!b || typeof b !== 'object')) E(`${at}.bullets[${j}] 는 문자열 또는 {strong,text}`);
            if (plain(t).trim().length > LIMITS.bulletChars) W(`${at}.bullets[${j}] ${plain(t).trim().length}자 — ${LIMITS.bulletChars}자 이하 권장`); });
        }
        if (s.callout && (typeof s.callout !== 'object' || !s.callout.text)) E(`${at}.callout 은 { tag?, text } 객체`);
        if (s.image && (typeof s.image !== 'object' || !s.image.src)) E(`${at}.image 는 { src, alt } 객체`);
        if (s.image && !s.image.alt) W(`${at}.image.alt(대체 텍스트)가 없습니다`);
        break;
      }
      case 'two-col':
        need('title'); titleLen(s.title);
        if (!Array.isArray(s.cols) || s.cols.length !== 2) E(`${at} (two-col) 에 cols 2개가 필요합니다`);
        else s.cols.forEach((c, j) => { if (!c || !Array.isArray(c.bullets)) E(`${at}.cols[${j}] 는 { h, bullets[] }`); else if (c.bullets.length > LIMITS.bullets) W(`${at}.cols[${j}] 불릿 ${c.bullets.length}개 — ${LIMITS.bullets}개 이하 권장`); });
        break;
      case 'data':
        need('title'); titleLen(s.title);
        if (!(Array.isArray(s.kpis) && s.kpis.length) && !(Array.isArray(s.bars) && s.bars.length)) E(`${at} (data) 에 kpis 또는 bars 가 필요합니다`);
        if (Array.isArray(s.kpis)) { if (s.kpis.length > LIMITS.kpis) E(`${at} KPI ${s.kpis.length}개 — 최대 ${LIMITS.kpis}개`);
          s.kpis.forEach((k, j) => { if (!k || k.value == null || !k.label) E(`${at}.kpis[${j}] 는 { value, suffix?, label }`); }); }
        if (Array.isArray(s.bars)) { if (s.bars.length > 12) W(`${at} 막대 ${s.bars.length}개 — 12개 이하 권장`);
          s.bars.forEach((b, j) => { if (!b || !b.label || (b.v == null && b.value == null)) E(`${at}.bars[${j}] 는 { label, v(0~100) } 또는 { label, value }`);
            else if (b.v != null && !(Number(b.v) >= 0 && Number(b.v) <= 100)) E(`${at}.bars[${j}].v 는 0~100`); }); }
        break;
      case 'quote': need('quote'); break;
      case 'custom':
        if (typeof s.html !== 'string' || !/^\s*<section\b[^>]*class="[^"]*\bslide\b[^"]*"[^>]*data-layout="/i.test(s.html)) E(`${at} (custom) html 은 <section class="slide" data-layout="…"> 로 시작해야 합니다`);
        if (/<script\b/i.test(s.html || '')) E(`${at} (custom) 에 <script> 는 허용되지 않습니다`);
        if (/style="[^"]*animation\s*:/i.test(s.html || '')) E(`${at} (custom) 인라인 animation 스타일 금지(reduced-motion 이 깨짐) — data-anim 을 쓰세요`);
        break;
    }
  });
  if (deck.slide_overrides) for (const [k, o] of Object.entries(deck.slide_overrides)) {
    const n = Number(k); if (!Number.isInteger(n) || n < 1 || n > deck.slides.length) E(`slide_overrides 키 '${k}' 는 1~${deck.slides.length} 슬라이드 번호(1부터)`);
    checkAnim(`slide_overrides.${k}`, o && o.anim);
  }
  return { errors, warnings };
}

/* ---------- 마크업 생성 ---------- */
function makeCtx(deck, tpl, opts) {
  const intensity = INTENSITY[deck.intensity || 'standard'];
  const roleAnim = { ...(tpl.meta.animation && tpl.meta.animation.roles) };
  return { deck, tpl, intensity, roleAnim, pptx: !!deck.pptx, warnings: opts.warnings, i: 0 };
}
/** 역할 토큰 또는 명시 이름(덮어쓰기) → data-anim 값 */
function animAttr(ctx, role, ov) {
  let name = ov && ov[role];
  if (name && (ctx.pptx || !ctx.intensity.l2) && !ANIM_L1.includes(name)) {
    ctx.warnings.push(`'${name}' 은 ${ctx.pptx ? 'PPTX 호환(L1)' : 'calm 강도'} 에서 쓸 수 없어 '${L2_TO_L1[name]}' 로 바꿨습니다`); name = L2_TO_L1[name];
  }
  return ` data-anim="${name || role}"`;
}
const iStyle = (n, extra = '') => ` style="--i:${n}${extra ? ';' + extra : ''}"`;
function bulletHtml(b) {
  if (typeof b === 'string') return `<div>${inline(b)}</div>`;
  const strong = b.strong ? `<strong>${inline(b.strong)}</strong>` : '';
  const text = b.text ? `${strong ? ' ' : ''}<span>${strong ? '— ' : ''}${inline(b.text)}</span>` : '';
  return `<div>${strong}${text}</div>`;
}
function foot(ctx) {
  const f = ctx.deck.footer === false ? null : (ctx.deck.footer || ctx.deck.short_title || ctx.deck.title || '');
  return f === null ? '' : `\n  <div class="foot"><span>${inline(f)}</span><span data-page></span></div>`;
}
function kickerHtml(ctx, s, ov, i) { return s.kicker ? `\n  <div class="kicker"${animAttr(ctx, 'kicker', ov)}${iStyle(i)}>${inline(s.kicker)}</div>` : ''; }

function slideHtml(ctx, s, idx, info) {
  const ov = { ...(s.anim || {}), ...((ctx.deck.slide_overrides || {})[String(idx + 1)]?.anim || {}) };
  const L = s.layout;
  const label = escapeHtml(`${LAYOUT_LABEL[L] || L}: ${plain(s.title || s.quote || s.kicker || '').slice(0, 40)}`.replace(/:\s*$/, ''));
  const trans = info.transition ? ` data-transition="${info.transition}"` : '';
  const head = `<section class="slide" data-layout="${L}" aria-label="${label}"${trans}>`;
  const morph = info.morph ? ' data-morph="hero"' : '';
  const heroDeco = (info.heroAnim ? `${animAttr(ctx, 'deco', ov)}${iStyle(0)}` : '') + ' aria-hidden="true"';
  let n = 0, body = '';
  switch (L) {
    case 'cover':
      body += `\n  <div class="hero-shape pos-cover"${morph}${animAttr(ctx, 'deco', ov)}${iStyle(0)} aria-hidden="true"></div>`;
      body += kickerHtml(ctx, s, ov, n++);
      body += `\n  <h1 class="title hero"${animAttr(ctx, 'title', ov)}${iStyle(n++)}>${inline(s.title)}</h1>`;
      if (s.subtitle) body += `\n  <p class="subtitle"${animAttr(ctx, 'body', ov)}${iStyle(n++)}>${inline(s.subtitle)}</p>`;
      if (s.meta && s.meta.length) body += `\n  <div class="meta"${animAttr(ctx, 'body', ov)}${iStyle(n++)}>${s.meta.map(m => `<span>${inline(m)}</span>`).join('')}</div>`;
      return head + body + '\n</section>';
    case 'toc':
      body += `\n  <div class="hero-shape pos-toc"${morph}${heroDeco}></div>`;
      body += `\n  <div class="kicker"${animAttr(ctx, 'kicker', ov)}${iStyle(n++)}>${inline(s.kicker || 'Contents')}</div>`;
      body += `\n  <h2 class="title"${animAttr(ctx, 'title', ov)}${iStyle(n++)}>${inline(s.title || '목차')}</h2>`;
      body += `\n  <ol class="toc">${s.items.map((x, j) => `<li${animAttr(ctx, 'body', ov)}${iStyle(n + j)}><span class="num">${String(j + 1).padStart(2, '0')}</span><span>${inline(x)}</span></li>`).join('')}</ol>`;
      return head + body + foot(ctx) + '\n</section>';
    case 'content': {
      body += kickerHtml(ctx, s, ov, n); if (s.kicker) n++;
      body += `\n  <h2 class="title"${animAttr(ctx, 'title', ov)}${iStyle(n++)}>${inline(s.title)}</h2>`;
      const bullets = s.bullets || [];
      const steps = s.steps === true || (s.steps !== false && bullets.length >= ctx.intensity.stepsMin);
      const side = s.callout || s.image;
      const lis = bullets.map(b => steps ? `<li data-step>${bulletHtml(b)}</li>` : `<li${animAttr(ctx, 'body', ov)}${iStyle(n++)}>${bulletHtml(b)}</li>`).join('');
      let aside = '';
      if (s.callout) aside = `<aside class="card callout"${animAttr(ctx, 'card', ov)}${iStyle(n++)}>${s.callout.tag ? `<span class="tag">${inline(s.callout.tag)}</span>` : ''}<p class="lead">${inline(s.callout.text)}</p></aside>`;
      else if (s.image) aside = `<figure class="card media"${animAttr(ctx, 'card', ov)}${iStyle(n++)} style="margin:0"><img src="${escapeHtml(s.image.src)}" alt="${escapeHtml(s.image.alt || '')}" style="display:block;width:100%;height:auto;max-height:560px;object-fit:contain;border-radius:var(--radius-sm)">${s.image.caption ? `<figcaption class="cite" style="margin-top:20px">${inline(s.image.caption)}</figcaption>` : ''}</figure>`;
      body += `\n  <div class="row"${side ? '' : ' style="grid-template-columns:1fr"'}>${bullets.length ? `\n    <ul class="bullets">${lis}</ul>` : ''}${aside ? `\n    ${aside}` : ''}\n  </div>`;
      if (steps && bullets.length) info.steps = bullets.length;
      return head + body + foot(ctx) + '\n</section>';
    }
    case 'two-col':
      body += kickerHtml(ctx, s, ov, n); if (s.kicker) n++;
      body += `\n  <h2 class="title"${animAttr(ctx, 'title', ov)}${iStyle(n++)}>${inline(s.title)}</h2>`;
      body += `\n  <div class="cols">${s.cols.map(c => `<div class="card"${animAttr(ctx, 'card', ov)}${iStyle(n++)}>${c.h ? `<h3>${inline(c.h)}</h3>` : ''}<ul class="bullets">${c.bullets.map(b => `<li>${bulletHtml(b)}</li>`).join('')}</ul></div>`).join('')}</div>`;
      return head + body + foot(ctx) + '\n</section>';
    case 'data': {
      body += kickerHtml(ctx, s, ov, n); if (s.kicker) n++;
      body += `\n  <h2 class="title"${animAttr(ctx, 'title', ov)}${iStyle(n++)}>${inline(s.title)}</h2>`;
      const kpis = s.kpis || [];
      if (kpis.length) {
        const cols = kpis.length === 3 ? '' : ` style="grid-template-columns:repeat(${kpis.length},1fr)"`;
        body += `\n  <div class="kpis"${cols}>${kpis.map(k => {
          const num = String(k.value).replace(/,/g, ''); const isNum = /^-?\d+(\.\d+)?$/.test(num);
          const suf = k.suffix ? escapeHtml(k.suffix) : '';
          const v = isNum ? `<div class="v" data-count="${num}" data-suffix="${suf}">${escapeHtml(num)}${suf}</div>` : `<div class="v">${inline(String(k.value))}${suf}</div>`;
          return `<div class="kpi card"${animAttr(ctx, 'card', ov)}${iStyle(n++)}>${v}<div class="l">${inline(k.label)}${k.example ? ' <span class="tag" style="font-size:20px;padding:2px 12px;margin:0 0 0 8px">예시</span>' : ''}</div></div>`;
        }).join('')}</div>`;
      }
      const bars = s.bars || [];
      if (bars.length) {
        const maxV = Math.max(...bars.map(b => Number(b.value ?? b.v) || 0), 1);
        const vOf = b => b.v != null ? Number(b.v) : Math.round((Number(b.value) || 0) / maxV * 100);
        const aria = escapeHtml(s.chart_label || `${plain(s.title)} 막대 차트: ` + bars.map(b => `${plain(b.label)} ${b.value ?? b.v}`).join(', '));
        body += `\n  <div class="bars"${animAttr(ctx, 'chart', ov)} role="img" aria-label="${aria}">${bars.map((b, j) => `<div class="bar" style="--v:${vOf(b)};--j:${j}"><i></i><b>${inline(b.label)}</b></div>`).join('')}</div>`;
      }
      if (s.source) body += `\n  <div class="cite" style="margin-top:56px">${inline(s.source)}</div>`;
      return head + body + foot(ctx) + '\n</section>';
    }
    case 'quote':
      body += `\n  <div class="hero-shape pos-quote"${morph}${heroDeco}></div>`;
      body += `\n  <blockquote class="quote"${animAttr(ctx, 'quote', ov)}${iStyle(n++)}><span class="qmark" aria-hidden="true">“</span>${inline(s.quote)}</blockquote>`;
      if (s.cite) body += `\n  <div class="cite"${animAttr(ctx, 'body', ov)}${iStyle(n + 2)}>${inline(s.cite)}</div>`;
      return head + body + foot(ctx) + '\n</section>';
    case 'closing':
      body += `\n  <div class="hero-shape pos-closing"${morph}${heroDeco}></div>`;
      body += kickerHtml(ctx, s, ov, n++);
      body += `\n  <h1 class="title xl"${animAttr(ctx, 'title', ov)}${iStyle(n++)}>${inline(s.title)}</h1>`;
      if (s.subtitle) body += `\n  <p class="subtitle"${animAttr(ctx, 'body', ov)}${iStyle(n++)}>${inline(s.subtitle)}</p>`;
      return head + body + '\n</section>';
    case 'custom':
      return s.html.trim();
  }
}

const HERO_LAYOUTS = new Set(['cover', 'toc', 'quote', 'closing']);
/** 슬라이드별 부가 정보(모프·전환) 계산 */
function planSlides(deck, intensity) {
  const L = deck.slides.map(s => s.layout);
  let section = 0; const hasSections = deck.slides.some(s => s.section);
  return deck.slides.map((s, i) => {
    const info = { morph: false, heroAnim: false, transition: s.transition || null };
    if (intensity.morph && HERO_LAYOUTS.has(L[i]) && (HERO_LAYOUTS.has(L[i - 1]) || HERO_LAYOUTS.has(L[i + 1]))) info.morph = true;
    if (deck.intensity === 'max') {
      info.heroAnim = true;
      if (!info.transition && i > 0) { if (!hasSections || s.section) section++; info.transition = intensity.cycleTransitions[section % 3]; }
    }
    if (deck.pptx && info.transition) info.transition = info.transition; // 전환 6종은 PPTX 매핑 존재
    return info;
  });
}

/** 테마 + deck 설정 → :root 덮어쓰기 CSS */
function overrideCss(deck, tpl, ctx) {
  const themeVars = readCssVars(tpl.theme);
  const v = {};
  const dur = toSeconds(themeVars['--dur'], 0.8);
  if (ctx.intensity.durMul !== 1) v['--dur'] = `${+(dur * ctx.intensity.durMul).toFixed(3)}s`;
  if (ctx.intensity.stagger) v['--stagger'] = `${ctx.intensity.stagger}ms`;
  if (deck.transition) v['--transition'] = deck.transition;
  // PPTX 호환(L1) 또는 calm: 역할 토큰이 L2 키프레임으로 해석되면 L1 으로 대체
  if (ctx.pptx || !ctx.intensity.l2) for (const [role, name] of Object.entries(ctx.roleAnim)) {
    if (!ANIM_L1.includes(name) && L2_TO_L1[name]) { v[`--anim-${role}`] = `k-${L2_TO_L1[name]}`; ctx.warnings.push(`역할 '${role}' 의 템플릿 모션 '${name}' → '${L2_TO_L1[name]}' (${ctx.pptx ? 'PPTX 호환' : 'calm'})`); }
  }
  Object.assign(v, deck.vars || {});
  const decl = Object.entries(v).map(([k, x]) => `  ${k}: ${x};`).join('\n');
  return decl ? `:root {\n${decl}\n}` : '';
}

/** 메인: deck(객체) → { html, warnings, info } */
export function buildDeck(deck, opts = {}) {
  const warnings = [];
  const spec = checkSpec(deck);
  if (spec.errors.length) { const e = new InputError('deck.json 스키마 오류:\n  - ' + spec.errors.join('\n  - ')); e.details = spec; throw e; }
  warnings.push(...spec.warnings);
  const tpl = getTemplate(deck.template, opts);
  const ctx = makeCtx(deck, tpl, { warnings });
  if (deck.pptx && tpl.pptx_risk === 'high') warnings.push(`PPTX 고위험 템플릿 '${tpl.id}' — PPTX 에서 배경 패턴·블러·글로우 등이 손실될 수 있습니다. 저위험 대안: ${lowRiskAlternatives(tpl, opts).join(', ') || '없음'}`);
  const runtimeDir = path.join(BUNDLED_TEMPLATES, '_runtime');
  const css = applyFontSuffix(fs.readFileSync(path.join(runtimeDir, 'deck.css'), 'utf8'));
  const js = fs.readFileSync(path.join(runtimeDir, 'deck.js'), 'utf8');
  const theme = applyFontSuffix(tpl.theme);
  const plan = planSlides(deck, ctx.intensity);
  const sections = opts.slidesHtml ? [opts.slidesHtml.trim()] : deck.slides.map((s, i) => slideHtml(ctx, s, i, plan[i]));
  const fonts = (tpl.meta.fonts || []).map(f => `<link rel="stylesheet" href="${escapeHtml(f.css)}">`).join('\n');
  const lang = escapeHtml(deck.lang || 'ko');
  const title = escapeHtml(plain(deck.title || tpl.name));
  const over = overrideCss(deck, tpl, ctx);
  const html = `<!doctype html>
<html lang="${lang}" data-template="${escapeHtml(tpl.id)}" data-intensity="${deck.intensity || 'standard'}" data-pptx="${deck.pptx ? 1 : 0}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="ppt-html-make/${VERSION}">
<title>${title}</title>
<!-- ppt-html-make ${VERSION} · 템플릿 ${escapeHtml(tpl.id)} · 키: → ␣ 다음 / ← 이전 / F 전체화면 / M 모션 줄이기 · ?export 정지 모드 · ?reduce 모션 줄이기 -->
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
${fonts}
<style>
${css}
</style>
<style>
${theme}
</style>${over ? `\n<style>\n/* deck.json 설정(강도·전환·변수 덮어쓰기) */\n${over}\n</style>` : ''}
</head>
<body>
<div id="viewport"><main id="stage">

${sections.join('\n\n')}

</main></div>
<div id="progress" aria-hidden="true"></div>
<div id="status" role="status" aria-live="polite"></div>
<script>
${js}
</script>
</body>
</html>
`;
  return { html, warnings, info: { template: tpl.id, template_source: tpl.source, pptx_risk: tpl.pptx_risk, notice: tpl.notice, slides: sections.length && opts.slidesHtml ? (opts.slidesHtml.match(/<section\b/g) || []).length : deck.slides.length, intensity: deck.intensity || 'standard', steps: plan.reduce((a, p) => a + (p.steps || 0), 0) } };
}

/** 이미지: 상대경로 <img> 를 출력 폴더 assets/ 로 복사하거나(기본) data URI 로 인라인(--embed-images) */
export function processImages(html, { baseDir, outDir, embed = false }) {
  const warnings = []; let embedded = 0;
  const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
  const outHtml = html.replace(/<img\b([^>]*?)\bsrc="([^"]+)"/g, (m, pre, src) => {
    if (/^(data:|https?:|\/\/)/i.test(src)) { if (/^https?:|^\/\//i.test(src)) warnings.push(`외부 이미지 URL(오프라인에서 안 보임): ${src}`); return m; }
    const abs = path.resolve(baseDir, src.replace(/&amp;/g, '&'));
    if (!fs.existsSync(abs)) { warnings.push(`이미지 파일 없음: ${src}`); return m; }
    const ext = path.extname(abs).toLowerCase();
    if (embed) { const b = fs.readFileSync(abs); embedded += b.length; return `<img${pre}src="data:${MIME[ext] || 'application/octet-stream'};base64,${b.toString('base64')}"`; }
    const dest = path.join(outDir, 'assets', path.basename(abs)); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.copyFileSync(abs, dest);
    return `<img${pre}src="assets/${escapeHtml(path.basename(abs))}"`;
  });
  if (embedded > 5 * 1024 * 1024) warnings.push(`인라인 이미지 합계 ${(embedded / 1048576).toFixed(1)} MB — 5 MB 초과(파일이 무거움)`);
  return { html: outHtml, warnings };
}
