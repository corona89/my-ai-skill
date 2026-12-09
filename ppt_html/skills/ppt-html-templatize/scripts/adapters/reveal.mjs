// 어댑터 reveal: reveal.js 덱. Reveal API 로 슬라이드 이동, 측정 중에는 전환을 끄고 프래그먼트를 모두 보이게 한다.
import { pathToFileURL } from 'node:url';
import { settle, sleep } from './common.mjs';
const SPEED = { default: 0.8, fast: 0.4, slow: 1.2 };
export const TRANSITION_MAP = { slide: 'slide', convex: 'slide', concave: 'slide', fade: 'fade', zoom: 'zoom', none: 'none' };
export const FRAGMENT_MAP = { 'fade-in': 'fade', 'fade-up': 'fade-up', 'fade-down': 'fade-down', 'fade-left': 'fade-left', 'fade-right': 'fade-right', 'fade-in-then-out': 'fade', 'fade-in-then-semi-out': 'fade', 'zoom-in': 'zoom-in', grow: 'pop', 'semi-fade-out': 'fade', 'highlight-red': 'fade', 'highlight-blue': 'fade', 'highlight-green': 'fade', 'highlight-current-red': 'fade', strike: 'fade', 'shrink': 'zoom-in' };
export default {
  name: 'reveal', confidence: 'medium',
  async open(page, file) {
    await page.goto(pathToFileURL(file).href);
    for (let t = 0; t < 50; t++) { if (await page.eval('!!(window.Reveal && Reveal.isReady && Reveal.isReady())')) break; await sleep(100); }
    this.config = await page.eval(`(() => { const c = Reveal.getConfig(); return { width: c.width, height: c.height, transition: c.transition, transitionSpeed: c.transitionSpeed, backgroundTransition: c.backgroundTransition, center: c.center }; })()`);
    this.autoAnimate = await page.eval('document.querySelectorAll(".reveal .slides section[data-auto-animate]").length');
    this.fragmentClasses = await page.eval(`[...document.querySelectorAll('.reveal .slides .fragment')].map(f => [...f.classList].filter(c => !['fragment', 'visible', 'current-fragment'].includes(c))[0] || 'fade-in')`);
    this.perSlideTransitions = await page.eval('[...document.querySelectorAll(".reveal .slides section[data-transition]")].map(s => s.getAttribute("data-transition"))');
    await page.eval(`Reveal.configure({ transition: 'none', backgroundTransition: 'none', controls: false, progress: false, slideNumber: false }); true`);
    await settle(page, 400);
  },
  async count(page) { return page.eval('Reveal.getSlides().length'); },
  async show(page, i) {
    await page.eval(`(() => { const s = Reveal.getSlides()[${i}]; const ix = Reveal.getIndices(s); Reveal.slide(ix.h, ix.v || 0);
      s.querySelectorAll('.fragment').forEach(f => f.classList.add('visible'));
      window.__ptCur = { slide: s, canvas: document.querySelector('.reveal .slides'), bgEl: Reveal.getSlideBackground(ix.h, ix.v || 0) }; return true; })()`);
    await sleep(250);
  },
  async shot(page) { return page.screenshot(); },
  async extras() {
    const c = this.config || {}; const tr = String(c.transition || 'slide').split('-')[0];
    return { config: c, transition: TRANSITION_MAP[tr] || 'fade', dur: SPEED[c.transitionSpeed] || 0.8, auto_animate_slides: this.autoAnimate || 0, per_slide_transitions: this.perSlideTransitions || [], fragment_classes: this.fragmentClasses || [] };
  },
};
