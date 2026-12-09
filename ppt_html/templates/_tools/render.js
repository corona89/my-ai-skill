// 모든 템플릿 미리보기 덱을 헤드리스 Chrome 으로 렌더링·검증한다.
// 사용: NODE_PATH=<puppeteer-core 가 있는 node_modules> CHROME=/usr/bin/google-chrome node _tools/render.js [출력폴더(기본 /tmp/tpl_render)] [id...]
// 결과: <출력>/<id>/s1..s7.png (1920×1080 정지 상태), <출력>/report.json (콘솔 에러·요청 실패·폰트 로드·오버플로·내비 테스트)
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..'); const OUT = process.argv[2] || '/tmp/tpl_render';
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'index.json'), 'utf8'));
const only = process.argv.slice(3); const list = index.templates.filter(t => !only.length || only.includes(t.id));
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--font-render-hinting=none'] });
  const report = {};
  for (const t of list) {
    const r = report[t.id] = { console_errors: [], page_errors: [], failed_requests: [], http_errors: [], fonts: {}, overflow: [], nav: null, reduced_motion: null };
    const dir = path.join(OUT, t.id); fs.mkdirSync(dir, { recursive: true });
    const page = await browser.newPage();
    page.on('console', m => { if (m.type() === 'error') r.console_errors.push(m.text()); });
    page.on('pageerror', e => r.page_errors.push(e.message));
    page.on('requestfailed', q => r.failed_requests.push(q.url().slice(0, 140) + ' :: ' + (q.failure() || {}).errorText));
    page.on('response', s => { if (s.status() >= 400) r.http_errors.push(s.status() + ' ' + s.url().slice(0, 140)); });
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    const url = 'file://' + path.join(ROOT, t.preview);
    // 1) 정지(export) 모드: 슬라이드별 스크린샷 + 폰트·오버플로 검사
    await page.goto(url + '?export', { waitUntil: 'networkidle0', timeout: 60000 }).catch(e => r.page_errors.push('goto: ' + e.message));
    await page.evaluate(() => document.fonts.ready);
    r.fonts = await page.evaluate((fams) => {
      const o = {}; for (const f of fams) { const faces = [...document.fonts].filter(x => x.family.replace(/["']/g, '') === f);
        o[f] = { faces: faces.length, loaded: faces.filter(x => x.status === 'loaded').length, check_ko: document.fonts.check(`32px "${f}"`, '가나다'), check_latin: document.fonts.check(`32px "${f}"`, 'Abc') }; }
      return o; }, t.fonts);
    r.overflow = await page.evaluate(() => {
      const out = []; document.querySelectorAll('.slide').forEach((s, i) => { const sr = s.getBoundingClientRect();
        s.querySelectorAll('h1,h2,h3,p,li,.kpi,.card,.bars,.meta,.quote,.cite,.toc,.kicker').forEach(e => { const b = e.getBoundingClientRect();
          if (b.width && (b.right > sr.right + 1 || b.bottom > sr.bottom + 1 || b.left < sr.left - 1 || b.top < sr.top - 1)) out.push(`s${i + 1} ${e.tagName.toLowerCase()}.${(e.className || '').toString().split(' ')[0]} (${Math.round(b.right - sr.left)},${Math.round(b.bottom - sr.top)})`);
          if ((e.scrollHeight > e.clientHeight + 4) && getComputedStyle(e).overflow !== 'visible') out.push(`s${i + 1} clipped ${e.tagName}`); }); });
      return out; });
    const slides = await page.$$('.slide');
    for (let i = 0; i < slides.length; i++) await slides[i].screenshot({ path: path.join(dir, `s${i + 1}.png`) });
    // 2) 라이브 모드: 키보드 내비 + 전환 중 에러 확인
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 }).catch(e => r.page_errors.push('goto2: ' + e.message));
    await new Promise(z => setTimeout(z, 600));
    const seq = [];
    for (let k = 0; k < 7; k++) { seq.push(await page.evaluate(() => window.__deck && window.__deck.index)); await page.keyboard.press('ArrowRight'); await new Promise(z => setTimeout(z, 1300)); }
    if (t.id === list[0].id || process.env.MID) { await page.keyboard.press('Home'); await new Promise(z => setTimeout(z, 1200)); await page.keyboard.press('ArrowRight'); await new Promise(z => setTimeout(z, 260)); await page.screenshot({ path: path.join(dir, 'mid-transition.png') }); await new Promise(z => setTimeout(z, 1200)); }
    r.nav = { indices: seq, ok: seq.join(',') === '0,1,2,3,4,5,6', scale: await page.evaluate(() => window.__deck.scale) };
    // 3) prefers-reduced-motion: 즉시 전환 확인
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.keyboard.press('Home'); await new Promise(z => setTimeout(z, 200));
    await page.keyboard.press('ArrowRight'); await new Promise(z => setTimeout(z, 60));
    r.reduced_motion = await page.evaluate(() => ({ index: window.__deck.index, reduced: window.__deck.reduced, vt_pseudo: !!document.documentElement.dataset.vt && document.getAnimations().filter(a => String(a.effect && a.effect.pseudoElement || '').includes('view-transition')).length }));
    await page.close();
    console.log(t.id, 'errors', r.console_errors.length + r.page_errors.length, 'failed', r.failed_requests.length, 'nav', r.nav.ok, 'overflow', r.overflow.length);
  }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
})();
