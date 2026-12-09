// 어댑터 ours: ppt-html 런타임 덱(스킬 ① 산출물, templates/*/preview.html). 정지 모드(?export)에서 CSS 변수를 직접 읽는다(가장 정확).
import { pathToFileURL } from 'node:url';
import { settle } from './common.mjs';
export const RUNTIME_VARS = ['--bg', '--bg-2', '--surface', '--surface-2', '--text', '--text-2', '--accent', '--accent-2', '--accent-3', '--accent-ink', '--border', '--chart-1', '--chart-2', '--chart-3', '--chart-4', '--slide-bg',
  '--font-display', '--font-body', '--font-mono', '--fw-display', '--fw-title', '--fw-body', '--fw-strong', '--ls-display', '--ls-kicker', '--lh-body', '--title-transform', '--kicker-transform',
  '--fs-hero', '--fs-h1', '--fs-h2', '--fs-h3', '--fs-body', '--fs-small', '--fs-kicker', '--fs-kpi', '--fs-quote', '--pad-x', '--pad-y', '--gap', '--radius', '--radius-sm', '--border-w', '--shadow',
  '--card-bg', '--card-border', '--card-shadow', '--card-blur', '--card-pad', '--rule', '--bg-pattern', '--bg-pattern-size', '--bg-pattern-opacity', '--bg-pattern-blend',
  '--hero-bg', '--hero-radius', '--hero-border', '--hero-shadow', '--cover-align', '--cover-text-align', '--cover-justify',
  '--dur', '--ease', '--stagger', '--delay-base', '--dist', '--anim-kicker', '--anim-title', '--anim-body', '--anim-card', '--anim-chart', '--anim-quote', '--anim-deco', '--transition', '--vt-dur'];
export const LAYOUT_VARS = ['--slide-bg', '--text', '--text-2', '--accent', '--accent-2', '--accent-ink', '--surface', '--card-bg', '--border', '--hero-bg', '--hero-radius', '--fs-hero', '--fs-h2', '--cover-align', '--cover-text-align', '--cover-justify', '--bg-pattern'];
// 런타임 기본 색 규칙(deck.css)과 다르게 칠해진 구조 요소 — 테마가 덮어쓴 경우만 layout_css 로 옮긴다
export const COLOR_PROBES = [['.kpi .v', '--accent'], ['.toc .num', '--accent'], ['.kicker', '--accent'], ['.title', '--text'], ['.subtitle', '--text-2'], ['.bullets li', '--text']];
export default {
  name: 'ours', confidence: 'high',
  async open(page, file) { await page.goto(pathToFileURL(file).href + '?export'); await settle(page, 500); },
  async count(page) { return page.eval('document.querySelectorAll("#stage > .slide").length'); },
  async show(page, i) { await page.eval(`(() => { const s = document.querySelectorAll('#stage > .slide')[${i}]; window.__ptCur = { slide: s, canvas: s, bgEl: null }; return true; })()`); },
  async shot(page, i) { const top = await page.eval(`document.querySelectorAll('#stage > .slide')[${i}].getBoundingClientRect().top + scrollY`); return page.screenshot({ x: 0, y: top, width: 1920, height: 1080 }); },
  async extras(page) {
    return page.eval(`(() => {
      const V = ${JSON.stringify(RUNTIME_VARS)}, LV = ${JSON.stringify(LAYOUT_VARS)};
      const rootCs = getComputedStyle(document.documentElement); const root = {}; for (const v of V) root[v] = rootCs.getPropertyValue(v).trim();
      const layouts = {};
      document.querySelectorAll('#stage > .slide').forEach(s => { const L = s.dataset.layout; if (!L || layouts[L]) return; const cs = getComputedStyle(s); const o = {};
        for (const v of LV) { const val = cs.getPropertyValue(v).trim(); if (val && val !== root[v]) o[v] = val; }
        const h = s.querySelector('.hero-shape'); let hero = null;
        if (h) { const hc = getComputedStyle(h), sr = s.getBoundingClientRect(), r = h.getBoundingClientRect();
          hero = { left: Math.round(r.left - sr.left), top: Math.round(r.top - sr.top), width: Math.round(r.width), height: Math.round(r.height), background: hc.backgroundColor, radius: hc.borderTopLeftRadius, opacity: hc.opacity }; }
        const colors = {}; const pr = document.createElement('span'); s.appendChild(pr);
        for (const [sel, v] of ${JSON.stringify(COLOR_PROBES)}) { const el = s.querySelector(sel); if (!el) continue; pr.style.color = 'var(' + v + ')'; const want = getComputedStyle(pr).color, got = getComputedStyle(el).color; if (got !== want) colors[sel] = got; }
        pr.remove();
        layouts[L] = { vars: o, hero, colors }; });
      return { root, layouts, deck_transition: (window.__deck && window.__deck.transition) || null };
    })()`);
  },
};
