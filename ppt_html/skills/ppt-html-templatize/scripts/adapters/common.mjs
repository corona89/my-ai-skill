// 어댑터 공용: 감지 스크립트·대기
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function settle(page, ms = 300) { await page.eval('document.fonts.ready.then(() => true)', 20000).catch(() => {}); await sleep(ms); }
/** T1 감지 시그니처(페이지 안) */
export const DETECT_JS = String.raw`(() => {
  const q = s => document.querySelectorAll(s).length;
  const sig = {
    ours: q('#stage > .slide[data-layout]') > 0 && !!window.__deck,
    reveal: !!(window.Reveal && (window.Reveal.isReady ? true : true)) && q('.reveal .slides section') > 0,
    reveal_version: window.Reveal && window.Reveal.VERSION || null,
    marp: q('svg[data-marpit-svg]') > 0 || q('div.marpit') > 0,
    slidev: !!window.__slidev__ || q('#slide-container, .slidev-layout') > 0,
    generator: (document.querySelector('meta[name="generator"]') || {}).content || null,
  };
  const cands = ['#stage > .slide', '.reveal .slides section', 'svg[data-marpit-svg] > foreignObject > section', '.slide', 'body > section', 'main > section', 'section'];
  sig.generic_selector = cands.find(s => q(s) >= 2) || null;
  sig.counts = Object.fromEntries(cands.map(s => [s, q(s)]));
  sig.adapter = sig.ours ? 'ours' : sig.reveal ? 'reveal' : sig.marp ? 'marp' : sig.slidev ? 'slidev' : 'generic';
  return sig;
})()`;
