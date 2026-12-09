// 어댑터 generic(+ marp·slidev 폴백): 슬라이드 선택자 휴리스틱. 모든 슬라이드가 DOM 에 있고 스크롤로 보인다고 가정(낮은 신뢰도).
import { pathToFileURL } from 'node:url';
import { settle, sleep } from './common.mjs';
export function makeGeneric(name = 'generic', note = null) {
  return {
    name, confidence: 'low', note,
    async open(page, file, { selector } = {}) {
      await page.goto(pathToFileURL(file).href); await settle(page, 600);
      this.selector = selector || await page.eval(`(${String(pick)})()`);
      if (!this.selector) { const e = new Error('슬라이드 선택자를 찾지 못했습니다 — --selector "<CSS>" 로 지정하세요'); e.code = 3; throw e; }
    },
    async count(page) { return page.eval(`document.querySelectorAll(${JSON.stringify(this.selector)}).length`); },
    async show(page, i) {
      // 슬라이드 하나를 1920×1080 뷰포트 가운데에 레터박스로 고정(측정·스크린샷 같은 좌표계, 비 16:9 도 늘이지 않음)
      await page.eval(`(() => {
        const all = document.querySelectorAll(${JSON.stringify(this.selector)}); const s = all[${i}];
        if (window.__ptPrev) { window.__ptPrev.el.setAttribute('style', window.__ptPrev.style); }
        let bd = document.getElementById('__pt_backdrop'); if (!bd) { bd = document.createElement('div'); bd.id = '__pt_backdrop'; document.body.appendChild(bd); }
        window.__ptPrev = { el: s, style: s.getAttribute('style') || '' };
        const w = s.offsetWidth, h = s.offsetHeight, fit = Math.min(1920 / w, 1080 / h);
        const cs = getComputedStyle(s); let bg = cs.backgroundColor; if (!bg || bg === 'rgba(0, 0, 0, 0)') bg = getComputedStyle(document.body).backgroundColor;
        bd.setAttribute('style', 'position:fixed;inset:0;z-index:2147483645;background:' + bg);
        s.setAttribute('style', window.__ptPrev.style + ';position:fixed;left:0;top:0;margin:0;width:' + w + 'px;height:' + h + 'px;box-sizing:border-box;transform-origin:0 0;transform:translate(' + (1920 - w * fit) / 2 + 'px,' + (1080 - h * fit) / 2 + 'px) scale(' + fit + ');z-index:2147483646');
        scrollTo(0, 0); window.__ptCur = { slide: s, canvas: s, bgEl: null }; return true; })()`);
      await sleep(200);
    },
    async shot(page) { return page.screenshot({ x: 0, y: 0, width: 1920, height: 1080 }); },
    async extras() { return { selector: this.selector }; },
  };
}
function pick() {
  const cands = ['svg[data-marpit-svg] > foreignObject > section', '.slide', 'body > section', 'main > section', 'body > div > section', 'section', '.page'];
  for (const s of cands) { const els = [...document.querySelectorAll(s)]; if (els.length < 2) continue;
    const ws = els.map(e => e.getBoundingClientRect().width).filter(w => w > 100); if (ws.length >= 2) return s; }
  return null;
}
export default makeGeneric();
