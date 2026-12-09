/* ppt_html 공통 런타임 JS v0.1 (무의존, 자체 제작)
 * 기능: 1920×1080 스테이지 스케일(레터박스) · 키보드/클릭/스와이프/해시 내비 · data-step 단계 공개
 *       · 슬라이드 전환(View Transitions, 테마 변수 --transition: fade|slide|rise|zoom|wipe|none)
 *       · data-morph 모프(View Transitions, 미지원 시 WAAPI FLIP 폴백) · data-count 카운트업
 *       · prefers-reduced-motion + M 키 토글 · ?export (정지·세로 나열) · window.__deck 테스트 훅
 * 키: → ␣ PageDown Enter 다음 / ← PageUp Backspace 이전 / Home End / F 전체화면 / M 모션 줄이기
 */
(() => {
  const W = 1920, H = 1080, root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const slides = [...document.querySelectorAll('#stage > .slide')];
  if (!slides.length) return;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let manualReduce = params.has('reduce'), index = 0, scale = 1, busy = false;
  const reduced = () => mq.matches || manualReduce;
  const cssVar = n => getComputedStyle(root).getPropertyValue(n).trim();

  // 페이지 번호/총수 채우기
  slides.forEach((s, i) => s.querySelectorAll('[data-page]').forEach(e => e.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0')));

  if (params.has('export')) {                 // dom-to-pptx·스크린샷용 정지 모드
    root.classList.add('export');
    slides.forEach(s => { s.classList.add('is-active'); s.querySelectorAll('[data-count]').forEach(e => e.textContent = e.dataset.count + (e.dataset.suffix || '')); });
    window.__deck = { export: true, slides };
    return;
  }

  const progress = document.getElementById('progress'), status = document.getElementById('status');
  function fit() { scale = Math.min(innerWidth / W, innerHeight / H); root.style.setProperty('--s', scale.toFixed(5)); }
  addEventListener('resize', fit); fit();

  const stepsOf = s => [...s.querySelectorAll('[data-step]')];
  const morphEls = s => [...s.querySelectorAll('[data-morph]')];

  function runCounters(slide) {
    slide.querySelectorAll('[data-count]').forEach(el => {
      const to = +el.dataset.count, suf = el.dataset.suffix || '', dec = (el.dataset.count.split('.')[1] || '').length;
      if (reduced()) { el.textContent = to.toFixed(dec) + suf; return; }
      const t0 = performance.now() + 300, d = 1200;
      const tick = now => { const p = Math.max(0, Math.min(1, (now - t0) / d)), e = 1 - Math.pow(1 - p, 3);
        el.textContent = (to * e).toFixed(dec) + suf; if (p < 1 && slide.classList.contains('is-active')) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
  function setActive(n) {
    slides[index].classList.remove('is-active');
    index = n; const cur = slides[index];
    stepsOf(cur).forEach(e => e.classList.remove('shown'));
    cur.classList.add('is-active'); runCounters(cur);
    if (progress) progress.style.width = ((index + 1) / slides.length * 100) + '%';
    if (status) status.textContent = (cur.getAttribute('aria-label') || '') + ` (${index + 1}/${slides.length})`;
    history.replaceState(null, '', location.pathname + location.search + '#' + (index + 1));
  }
  function flip(prevEls) {
    const first = new Map(prevEls.map(e => [e.dataset.morph, e.getBoundingClientRect()]));
    return () => morphEls(slides[index]).forEach(e => { const a = first.get(e.dataset.morph); if (!a) return; const b = e.getBoundingClientRect();
      e.animate([{ transformOrigin: '0 0', transform: `translate(${(a.left - b.left) / scale}px,${(a.top - b.top) / scale}px) scale(${a.width / b.width},${a.height / b.height})` },
                 { transformOrigin: '0 0', transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)' }); });
  }
  function go(n) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === index || busy) return;
    const out = slides[index];
    if (reduced()) { setActive(n); return; }
    root.dataset.vt = slides[n].dataset.transition || cssVar('--transition') || 'fade';   // 슬라이드별 data-transition 이 있으면 우선
    root.classList.toggle('vt-back', n < index);
    if (document.startViewTransition) {
      morphEls(out).forEach(e => e.style.viewTransitionName = 'm-' + e.dataset.morph);
      busy = true;
      const vt = document.startViewTransition(() => {
        morphEls(out).forEach(e => e.style.viewTransitionName = '');
        setActive(n);
        morphEls(slides[index]).forEach(e => e.style.viewTransitionName = 'm-' + e.dataset.morph);
      });
      vt.finished.finally(() => { morphEls(slides[index]).forEach(e => e.style.viewTransitionName = ''); busy = false; });
    } else { const play = flip(morphEls(out)); setActive(n); play(); }
  }
  function next() { const s = stepsOf(slides[index]).find(e => !e.classList.contains('shown')); if (s) { s.classList.add('shown'); return; } go(index + 1); }
  function prev() { const sh = stepsOf(slides[index]).filter(e => e.classList.contains('shown')); if (sh.length) { sh.pop().classList.remove('shown'); return; } go(index - 1); }

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter': e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': e.preventDefault(); prev(); break;
      case 'Home': go(0); break; case 'End': go(slides.length - 1); break;
      case 'f': case 'F': document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.(); break;
      case 'm': case 'M': manualReduce = !manualReduce; root.classList.toggle('reduce-motion', manualReduce); break;
    }
  });
  addEventListener('click', e => { if (e.target.closest('a,button')) return; (e.clientX < innerWidth * .25) ? prev() : next(); });
  let tx = null;
  addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 50) (dx < 0 ? next() : prev()); });
  root.classList.toggle('reduce-motion', manualReduce);

  const h = parseInt(location.hash.slice(1), 10);
  setActive(Number.isFinite(h) ? Math.max(0, Math.min(slides.length - 1, h - 1)) : 0);
  window.__deck = { go, next, prev, slides, get index() { return index; }, get scale() { return scale; }, get reduced() { return reduced(); } };
})();
