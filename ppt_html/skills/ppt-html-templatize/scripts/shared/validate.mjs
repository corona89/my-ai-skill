// 생성물 — tools/bundle.mjs 가 skills/ppt-html-make/scripts/lib/validate.mjs 에서 복사(직접 수정 금지)
// 정적 검증 (기획서 §7.1 validate --level static, §10.4). 브라우저 없이 HTML 텍스트만 본다.
import { LAYOUTS, ROLES, ANIM_NAMES, ANIM_L1, INTENSITY, LIMITS, readCssVars, toSeconds, contrast, plain } from './util.mjs';

const ALLOWED_STYLE_HOSTS = ['fonts.googleapis.com', 'cdn.jsdelivr.net', 'fonts.gstatic.com', 'unpkg.com', 'cdnjs.cloudflare.com'];
const stripTags = s => s.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i')); return m ? m[1] : null; };

/** 슬라이드 <section> 들을 분리 (중첩 section 은 슬라이드 안에 쓰지 않는다는 계약) */
export function splitSlides(html) {
  const stage = html.match(/<main id="stage">([\s\S]*?)<\/main>/i);
  const src = stage ? stage[1] : '';
  const out = []; const re = /<section\b([^>]*)>([\s\S]*?)<\/section>/gi; let m;
  while ((m = re.exec(src))) out.push({ open: `<section${m[1]}>`, attrs: m[1], inner: m[2] });
  return { slides: out, hasStage: !!stage };
}

export function validateStatic(html, { maxBytes = 300 * 1024 } = {}) {
  const errors = [], warnings = [], E = (m, slide) => errors.push(slide ? `[${slide}] ${m}` : m), W = (m, slide) => warnings.push(slide ? `[${slide}] ${m}` : m);
  const stats = { slides: 0, anim: 0, steps: 0, bytes: Buffer.byteLength(html), bytes_no_images: 0 };
  const htmlTag = (html.match(/<html\b[^>]*>/i) || [''])[0];
  const intensityName = attr(htmlTag, 'data-intensity') || 'standard';
  const intensity = INTENSITY[intensityName] || INTENSITY.standard;
  const pptx = attr(htmlTag, 'data-pptx') === '1';
  if (!attr(htmlTag, 'lang')) W('<html lang> 이 없습니다(접근성)');

  // 외부 스크립트·스타일
  for (const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)) E(`외부 스크립트 금지(단일 파일·무의존 계약): ${m[1]}`);
  for (const m of html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/gi)) {
    let host = ''; try { host = new URL(m[1]).hostname; } catch { E(`로컬 스타일시트 참조(단일 파일 계약 위반): ${m[1]}`); continue; }
    if (!ALLOWED_STYLE_HOSTS.includes(host)) W(`허용 목록 밖의 외부 스타일시트: ${m[1]}`);
  }
  if (!/window\.__deck|__deck\s*=/.test(html)) E('런타임 deck.js 가 인라인되어 있지 않습니다');

  const noImg = html.replace(/data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+/g, '');
  stats.bytes_no_images = Buffer.byteLength(noImg);
  if (stats.bytes_no_images > maxBytes) W(`파일 크기 ${(stats.bytes_no_images / 1024).toFixed(0)} KB(이미지 제외) — 권장 ≤ ${maxBytes / 1024} KB`);

  // 대비(정적 근사): 마지막 :root 값 기준 --text vs --slide-bg/--bg
  const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  const vars = readCssVars(styles);
  const resolve = (v, d = 0) => (v && /^var\((--[\w-]+)\)$/.test(v) && d < 5) ? resolve(vars[v.match(/^var\((--[\w-]+)\)$/)[1]], d + 1) : v;
  const cr = contrast(resolve(vars['--text']), resolve(vars['--slide-bg']) || resolve(vars['--bg']));
  if (cr != null) { stats.contrast_text = +cr.toFixed(2); if (cr < 4.5) W(`본문 대비 ${cr.toFixed(2)}:1 < 4.5:1 (--text vs --slide-bg)`); }
  const dur = toSeconds(vars['--dur'], 0.8), stagger = toSeconds(vars['--stagger'] || '90ms', 0.09), delayBase = toSeconds(vars['--delay-base'] || '120ms', 0.12);

  const { slides, hasStage } = splitSlides(html);
  if (!hasStage) E('<main id="stage"> 가 없습니다');
  if (!slides.length) E('슬라이드(<section class="slide">)가 없습니다');
  stats.slides = slides.length;
  const morphBySlide = [];
  slides.forEach((s, i) => {
    const n = `슬라이드 ${i + 1}`;
    if (!/\bclass="[^"]*\bslide\b/.test(s.open)) E('section 에 class="slide" 가 없습니다', n);
    const layout = attr(s.open, 'data-layout');
    if (!layout) E('data-layout 이 없습니다', n);
    else if (!LAYOUTS.includes(layout)) E(`알 수 없는 data-layout '${layout}' (가능: ${LAYOUTS.join(', ')})`, n);
    if (!attr(s.open, 'aria-label')) W('aria-label 이 없습니다', n);
    const tr = attr(s.open, 'data-transition'); if (tr && !['fade', 'slide', 'rise', 'zoom', 'wipe', 'none'].includes(tr)) E(`알 수 없는 data-transition '${tr}'`, n);
    if (/<script\b/i.test(s.inner)) E('슬라이드 안 <script> 금지', n);
    if (/style="[^"]*\banimation(-name)?\s*:/i.test(s.inner)) E('인라인 animation 스타일 금지(reduced-motion·정지 모드가 깨짐) — data-anim 사용', n);
    if (/<style\b[\s\S]*?content\s*:\s*["'][^"']+["']/i.test(s.inner)) E('슬라이드 안 텍스트 의사요소(content:"…") 금지 — 정지 모드/PPTX 에서 손실·중복', n);
    // data-anim
    const anims = [...s.inner.matchAll(/\sdata-anim="([^"]*)"([^>]*)>/g)];
    let lastEnd = 0;
    for (const a of anims) {
      const v = a[1];
      if (!ROLES.includes(v) && !ANIM_NAMES.includes(v)) E(`알 수 없는 data-anim '${v}' (역할: ${ROLES.join('/')} · 이름 20종)`, n);
      else if (pptx && ANIM_NAMES.includes(v) && !ANIM_L1.includes(v)) W(`PPTX 호환 덱인데 L2 애니메이션 '${v}' 사용(PPTX 에서 근사 처리)`, n);
      const im = (a[0].match(/--i:\s*(\d+)/) || [])[1]; const idx = im ? +im : 0;
      lastEnd = Math.max(lastEnd, idx * stagger + delayBase + dur);
    }
    const bars = [...s.inner.matchAll(/class="bar"[^>]*--j:\s*(\d+)/g)].map(m => +m[1]);
    if (bars.length && /class="bars"[^>]*data-anim/.test(s.inner)) lastEnd = Math.max(lastEnd, 0.4 + Math.max(...bars) * stagger + dur);
    stats.anim += anims.length;
    const nAnim = anims.filter(a => !/class="bars"/.test(a[0])).length;
    if (anims.length > intensity.maxEls) W(`동시 입장 요소 ${anims.length}개 > ${intensityName} 상한 ${intensity.maxEls}`, n);
    if (lastEnd > intensity.maxTotal + 1e-6) W(`총 입장 시간 ${lastEnd.toFixed(2)}s > ${intensityName} 상한 ${intensity.maxTotal}s`, n);
    void nAnim;
    stats.steps += (s.inner.match(/\sdata-step\b/g) || []).length;
    // data-count
    for (const c of s.inner.matchAll(/data-count="([^"]*)"/g)) if (!/^-?\d+(\.\d+)?$/.test(c[1])) E(`data-count="${c[1]}" 는 숫자여야 합니다`, n);
    // 모프
    morphBySlide.push(new Set([...s.inner.matchAll(/data-morph="([^"]+)"/g)].map(m => m[1])));
    // 콘텐츠 한도
    const title = s.inner.match(/<h[12][^>]*class="[^"]*\btitle\b[^"]*"[^>]*>([\s\S]*?)<\/h[12]>/i);
    if (title) { const t = stripTags(title[1]); const lines = t.split('\n'); const len = plain(t).replace(/\s+/g, ' ').trim().length;
      if (lines.length > LIMITS.titleLines) W(`제목 ${lines.length}줄 > ${LIMITS.titleLines}줄`, n);
      if (len > LIMITS.titleChars * LIMITS.titleLines) W(`제목 ${len}자 — 권장 ≤ ${LIMITS.titleChars}자/줄`, n); }
    const ul = s.inner.match(/<ul class="bullets">([\s\S]*?)<\/ul>/);
    if (ul && layout === 'content') { const lis = [...ul[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(m => stripTags(m[1]).trim());
      if (lis.length > LIMITS.bullets) W(`불릿 ${lis.length}개 > ${LIMITS.bullets}`, n);
      lis.forEach((t, j) => { if (t.length > LIMITS.bulletChars) W(`불릿 ${j + 1} ${t.length}자 > ${LIMITS.bulletChars}`, n); }); }
    const kpis = (s.inner.match(/class="kpi card"/g) || []).length; if (kpis > LIMITS.kpis) E(`KPI ${kpis}개 > ${LIMITS.kpis}`, n);
    if (/<img\b(?![^>]*\balt=)/i.test(s.inner)) W('alt 없는 <img>', n);
  });
  // 모프 짝: 같은 값이 인접 슬라이드에 있어야 의미가 있다
  morphBySlide.forEach((set, i) => { for (const v of set) if (!(morphBySlide[i - 1]?.has(v) || morphBySlide[i + 1]?.has(v))) W(`data-morph="${v}" 가 인접 슬라이드에 짝이 없습니다(모프 안 됨)`, `슬라이드 ${i + 1}`); });
  return { level: 'static', ok: errors.length === 0, errors, warnings, stats };
}
