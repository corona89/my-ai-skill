// 페이지 안에서 실행되는 측정 스크립트(T3). 원본 CSS 텍스트는 읽지 않고 computed style·박스·애니메이션 값만 수집한다(§8.3, §8.9-1).
// window.__ptMeasure(slideEl, canvasEl, { bgEl }) → 슬라이드 1장의 측정값. 좌표는 1920×1080 정규화, 크기(px)는 k = 1920 / canvas CSS 폭 배율 적용.
export const MEASURE_JS = String.raw`(() => {
  if (window.__ptMeasure) return true;
  const parse = c => { if (!c) return null; const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p[3] ?? 1]; };
  const px = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
  const visible = (el, cs) => cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05;
  const effOpacity = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
  const firstFamily = f => String(f || '').split(',')[0].trim().replace(/^["']|["']$/g, '');
  window.__ptMeasure = (slide, canvas, opts = {}) => {
    canvas = canvas || slide;
    const cr = canvas.getBoundingClientRect(); const cssW = canvas.offsetWidth || cr.width; const cssH = canvas.offsetHeight || cr.height;
    // 캔버스를 1920×1080 에 레터박스로 맞춘 좌표(스크린샷과 같은 좌표계). k = CSS px → 1920 기준 px
    const fit = Math.min(1920 / cr.width, 1080 / cr.height); const ox = (1920 - cr.width * fit) / 2, oy = (1080 - cr.height * fit) / 2;
    const k = (cr.width / cssW) * fit;
    const norm = r => ({ x: (r.left - cr.left) * fit + ox, y: (r.top - cr.top) * fit + oy, w: r.width * fit, h: r.height * fit });
    const out = { css_w: cssW, css_h: cssH, k, fit_offset: [Math.round(ox), Math.round(oy)], aspect: +(cssW / cssH).toFixed(3), bg: null, bg_image: null, texts: [], boxes: [], media: [], anims: [], fragments: [], attrs: {} };
    // 배경: bgEl → 슬라이드 → 조상
    const chain = [opts.bgEl, slide, ...(() => { const a = []; for (let e = slide.parentElement; e; e = e.parentElement) a.push(e); return a; })()].filter(Boolean);
    for (const e of chain) { const cs = getComputedStyle(e); if (!out.bg_image && cs.backgroundImage && cs.backgroundImage !== 'none') out.bg_image = { kind: /url\(/.test(cs.backgroundImage) ? 'image' : /repeating-/.test(cs.backgroundImage) ? 'pattern' : 'gradient', value: /url\(/.test(cs.backgroundImage) ? null : cs.backgroundImage, size: cs.backgroundSize };
      const c = parse(cs.backgroundColor); if (c && c[3] > 0.5) { out.bg = c; break; } }
    if (!out.bg) out.bg = [255, 255, 255, 1];
    out.attrs = { layout: slide.getAttribute('data-layout'), transition: slide.getAttribute('data-transition'), classes: String(slide.className || '') };
    const all = slide.querySelectorAll('*'); const lis = [...slide.querySelectorAll('li')];
    // 텍스트 블록: 텍스트 노드를 가장 가까운 블록 조상 단위로 묶는다(인라인 링크·코드·강조가 문단을 쪼개지 않게)
    const blocks = new Map(); const tw = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const txt = n.textContent.replace(/\s+/g, ' ').trim(); if (!txt) continue; let b = n.parentElement; const par = b;
      while (b && b !== slide && /^inline/.test(getComputedStyle(b).display) && getComputedStyle(b).display !== 'inline-block' ) b = b.parentElement;
      if (!b || ['SCRIPT', 'STYLE', 'TEMPLATE'].includes(b.tagName)) continue; if (!blocks.has(b)) blocks.set(b, []);
      const pc = par !== b ? parse(getComputedStyle(par).color) : null; blocks.get(b).push({ text: txt, color: pc, link: !!par.closest('a') }); }
    for (const el of all) {
      const cs = getComputedStyle(el); if (!visible(el, cs)) continue;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const tag = el.tagName.toLowerCase();
      if (['script', 'style', 'template', 'noscript'].includes(tag)) continue;
      const nr = norm(r);
      if (['img', 'svg', 'canvas', 'video', 'iframe', 'picture'].includes(tag) || (cs.backgroundImage && /url\(/.test(cs.backgroundImage))) {
        if (!el.closest('svg') || tag === 'svg') out.media.push({ tag, rect: nr, src_kind: tag === 'img' ? 'img' : tag });
        if (tag !== 'div') continue;
      }
      if (blocks.has(el) && !el.closest('svg')) {
        const segs = blocks.get(el); const t = segs.map(x => x.text).join(' ').replace(/\s+/g, ' ').trim();
        const op = effOpacity(el);
        if (t && op > 0.05) out.texts.push({ tag, cls: String(el.className || '').slice(0, 80), text: t.slice(0, 200), len: t.length, rect: nr, inline_colors: segs.filter(x => x.color).map(x => ({ color: x.color, len: x.text.length, link: x.link })),
          fs: px(cs.fontSize) * k, family: firstFamily(cs.fontFamily), families: cs.fontFamily, fw: +cs.fontWeight || 400, color: parse(cs.color), opacity: op,
          ls_em: cs.letterSpacing === 'normal' ? 0 : +(px(cs.letterSpacing) / px(cs.fontSize)).toFixed(3), lh: cs.lineHeight === 'normal' ? 1.2 : +(px(cs.lineHeight) / px(cs.fontSize)).toFixed(2),
          transform: cs.textTransform, align: cs.textAlign, italic: cs.fontStyle === 'italic',
          in_li: !!el.closest('li'), li_id: el.closest('li') ? lis.indexOf(el.closest('li')) : -1, in_aside: !!el.closest('aside, .callout'), in_foot: !!el.closest('.foot, footer, .footer, .slide-number'), kicker_like: /kicker|eyebrow|overline/.test(String(el.className || '')), in_ol: !!el.closest('ol'), in_quote: !!el.closest('blockquote, q, .quote'), in_code: !!el.closest('pre, code'), heading: /^h[1-6]$/.test(tag) || !!el.closest('h1,h2,h3,h4,h5,h6'),
          htag: (el.closest('h1,h2,h3,h4,h5,h6') || {}).tagName?.toLowerCase() || null, link: !!el.closest('a'), numeric: /^[\s$€₩¥+\-−]*[\d.,]+\s*(%|배|x|×|건|명|원|억|만|k|m|b)?\s*$/i.test(t) });
      }
      const bg = parse(cs.backgroundColor); const hasBg = bg && bg[3] > 0.15; const bw = px(cs.borderTopWidth) + px(cs.borderLeftWidth) + px(cs.borderRightWidth) + px(cs.borderBottomWidth);
      const shadow = cs.boxShadow !== 'none'; const grad = cs.backgroundImage && /gradient/.test(cs.backgroundImage);
      const area = nr.w * nr.h;
      if ((hasBg || shadow || grad || bw > 0) && area > 1920 * 1080 * 0.004 && area < 1920 * 1080 * 0.95) {
        const textInside = (el.textContent || '').replace(/\s+/g, '').length;
        out.boxes.push({ tag, cls: String(el.className || '').slice(0, 80), rect: nr, bg: hasBg ? bg : null, gradient: grad ? cs.backgroundImage : null,
          radius: px(cs.borderTopLeftRadius) * k, radius_pct: /%/.test(cs.borderTopLeftRadius) ? px(cs.borderTopLeftRadius) : null,
          pad: (px(cs.paddingTop) + px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.paddingBottom)) / 4 * k, shadow: shadow ? cs.boxShadow : null,
          border_w: Math.max(px(cs.borderTopWidth), px(cs.borderLeftWidth)) * k, border_color: bw > 0 ? parse(cs.borderTopColor || cs.borderLeftColor) : null,
          border_sides: ['Top', 'Right', 'Bottom', 'Left'].filter(s => px(cs['border' + s + 'Width']) > 0), backdrop: cs.backdropFilter && cs.backdropFilter !== 'none' ? cs.backdropFilter : null,
          text_chars: textInside, opacity: effOpacity(el), hero: el.classList.contains('hero-shape') });
      }
    }
    // 애니메이션(활성화 직후 상태) — 키프레임 첫 프레임 속성만
    try { for (const a of document.getAnimations()) { const tgt = a.effect && a.effect.target; if (!tgt || !slide.contains(tgt)) continue;
      const kf = a.effect.getKeyframes ? a.effect.getKeyframes() : []; const t = a.effect.getTiming ? a.effect.getTiming() : {};
      out.anims.push({ type: a.constructor.name, name: a.animationName || a.transitionProperty || null, duration: +t.duration || 0, delay: +t.delay || 0, easing: t.easing || (kf[0] && kf[0].easing) || null,
        tag: tgt.tagName.toLowerCase(), heading: /^h[1-6]$/i.test(tgt.tagName), in_li: !!tgt.closest('li'), cls: String(tgt.className || '').slice(0, 60),
        first: kf[0] ? { opacity: kf[0].opacity ?? null, transform: kf[0].transform ?? null, clipPath: kf[0].clipPath ?? null, filter: kf[0].filter ?? null } : null,
        last: kf.length ? { opacity: kf[kf.length - 1].opacity ?? null, transform: kf[kf.length - 1].transform ?? null } : null, steps: kf.length, timing_fn: (kf[0] && kf[0].easing) || null }); } } catch (e) { /* 지원 안 함 */ }
    slide.querySelectorAll('.fragment').forEach(f => out.fragments.push({ classes: [...f.classList].filter(c => c !== 'fragment' && c !== 'visible' && c !== 'current-fragment'), tag: f.tagName.toLowerCase() }));
    return out;
  };
  return true;
})()`;
