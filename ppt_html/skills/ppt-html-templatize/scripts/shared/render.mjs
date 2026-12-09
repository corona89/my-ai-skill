// 생성물 — tools/bundle.mjs 가 skills/ppt-html-make/scripts/lib/render.mjs 에서 복사(직접 수정 금지)
// 렌더 검증·스크린샷·컨택트시트·PDF (기획서 §7.1 validate --level render / shots / export --pdf)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './cdp.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileUrl = (p, q = '') => pathToFileURL(path.resolve(p)).href + q;

/** 페이지 오류 수집기 */
function collect(page) {
  const r = { console_errors: [], page_errors: [], failed_requests: [] };
  page.on((m, p) => {
    if (m === 'Runtime.exceptionThrown') r.page_errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text);
    else if (m === 'Runtime.consoleAPICalled' && p.type === 'error') r.console_errors.push(p.args.map(a => a.value ?? a.description).join(' '));
    else if (m === 'Log.entryAdded' && p.entry.level === 'error') r.console_errors.push(`${p.entry.text}${p.entry.url ? ' ' + p.entry.url : ''}`);
    else if (m === 'Network.loadingFailed' && !p.canceled) r.failed_requests.push({ id: p.requestId, error: p.errorText, blocked: p.blockedReason || null });
    else if (m === 'Network.requestWillBeSent') (r._urls ||= {})[p.requestId] = p.request.url;
  });
  return r;
}
const finalize = r => { r.failed_requests = r.failed_requests.map(f => ({ url: r._urls?.[f.id] || '?', error: f.error, blocked: f.blocked })); delete r._urls; return r; };

async function settle(page, ms = 400) { await page.eval('document.fonts.ready.then(() => true)', 20000).catch(() => {}); await sleep(ms); }

// 페이지 안에서 실행: 오버플로·글자 크기·대비·폰트 검사 (export 모드)
const INSPECT = `(() => {
  const res = { overflow: [], small_text: [], low_contrast: [], fonts: [], slides: 0 };
  const parse = c => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p[3] ?? 1]; };
  const lum = ([r,g,b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126*f(r) + .7152*f(g) + .0722*f(b); };
  // 배경 후보 색 목록(그라디언트 슬라이드 배경은 색 정지점 전부 → 최악값으로 판정). 이미지 배경 요소 위는 판정 생략(null)
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); const c = parse(cs.backgroundColor); const bi = cs.backgroundImage;
    if (bi && bi !== 'none') { if (!e.classList.contains('slide')) return null; const stops = /gradient/.test(bi) && !/url\\(/.test(bi) ? (bi.match(/rgba?\\([^)]+\\)/g) || []).map(parse).filter(x => x && x[3] > .5) : []; if (stops.length) return stops; }
    if (c && c[3] > .5) return [c]; } return [[0,0,0,1]]; };
  const sel = el => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
  const SKIP_SMALL = ['foot', 'tag', 'bar', 'qmark'];
  document.querySelectorAll('#stage > .slide').forEach((s, i) => {
    res.slides++;
    const sr = s.getBoundingClientRect();
    s.querySelectorAll('*').forEach(el => {
      if (el.closest('.hero-shape') || el.closest('[aria-hidden="true"]')) return;
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      const o = Math.max(sr.left - r.left, r.right - sr.right, sr.top - r.top, r.bottom - sr.bottom);
      if (o > 2) res.overflow.push({ slide: i + 1, el: sel(el), px: Math.round(o) });
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!own) return;
      const fs = parseFloat(cs.fontSize);
      if (fs < 28 && !SKIP_SMALL.some(c => el.closest('.' + c))) res.small_text.push({ slide: i + 1, el: sel(el), px: fs });
      const fg = parse(cs.color), bg = bgOf(el);
      if (fg && bg) { const a = fg[3]; const cr = Math.min(...bg.map(b => { const blend = fg.slice(0,3).map((v,k) => v*a + b[k]*(1-a)); const L1 = lum(blend), L2 = lum(b); return (Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05); }));
        const large = fs >= 36 || (fs >= 28 && +cs.fontWeight >= 700); if (cr < (large ? 3 : 4.5)) res.low_contrast.push({ slide: i + 1, el: sel(el), ratio: +cr.toFixed(2), need: large ? 3 : 4.5 }); }
    });
    if (s.scrollHeight > s.clientHeight + 2) res.overflow.push({ slide: i + 1, el: 'section.slide(scroll)', px: s.scrollHeight - s.clientHeight });
  });
  const fams = new Set(); document.querySelectorAll('#stage *').forEach(el => getComputedStyle(el).fontFamily.split(',').slice(0, 1).forEach(f => fams.add(f.trim().replace(/^["']|["']$/g, ''))));
  for (const f of fams) res.fonts.push({ family: f, loaded: document.fonts.check('40px "' + f + '"') && [...document.fonts].some(x => x.family.replace(/["']/g, '') === f && x.status === 'loaded') });
  return res;
})()`;

/** 렌더 검증. 반환 report(JSON) — 실패 기준: 콘솔/페이지 에러, 실패 요청(오프라인 제외), 오버플로, 내비, reduced-motion */
export async function validateRender(htmlPath, { offline = false, shotsDir = null, chromePath } = {}) {
  const browser = await launch({ chromePath });
  const report = { level: 'render', browser: browser.version, sandbox: browser.sandbox, offline, errors: [], warnings: [] };
  try {
    // 1) 정지 모드: 에러·오버플로·폰트·대비·스크린샷
    const p = await browser.newPage(); const c = collect(p);
    if (offline) await p.send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
    await p.goto(fileUrl(htmlPath, '?export')); await settle(p, 600);
    await p.eval(`(async () => { const fams = new Set(); document.querySelectorAll('#stage *').forEach(el => fams.add(getComputedStyle(el).fontFamily.split(',')[0].trim()));
      await Promise.race([Promise.all([...fams].map(f => document.fonts.load('40px ' + f, '가A1').catch(() => 0))), new Promise(r => setTimeout(r, 8000))]); return true; })()`, 15000).catch(() => {});
    const ins = await p.eval(INSPECT);
    finalize(c); Object.assign(report, c, { slides: ins.slides, overflow: ins.overflow, small_text: ins.small_text, low_contrast: ins.low_contrast, fonts: ins.fonts });
    if (shotsDir) report.shots = await captureSlides(p, shotsDir, ins.slides);
    await p.close();
    // 2) 내비 0→N (?reduce 로 즉시 전환, 단계 공개 포함)
    const n = await browser.newPage(); const c2 = collect(n);
    if (offline) await n.send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
    await n.goto(fileUrl(htmlPath, '?reduce')); await settle(n, 200);
    const total = await n.eval('window.__deck.slides.length'); const seq = [await n.eval('window.__deck.index')];
    const steps = await n.eval('document.querySelectorAll("[data-step]").length');
    for (let k = 0; k < total + steps + 2 && seq[seq.length - 1] < total - 1; k++) { await n.key('ArrowRight'); await sleep(40); const ix = await n.eval('window.__deck.index'); if (ix !== seq[seq.length - 1]) seq.push(ix); }
    await n.key('Home'); await sleep(40);
    report.nav = { total, steps, indices: seq, home: await n.eval('window.__deck.index'), ok: seq.length === total && seq.every((v, i) => v === i) };
    // 3) prefers-reduced-motion: 즉시 전환 + 입장 애니 ≤ 150ms
    await n.goto(fileUrl(htmlPath)); await settle(n, 200);
    await n.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await n.key('End'); await sleep(80);
    report.reduced_motion = await n.eval(`(() => { const a = document.getAnimations(); const vt = a.filter(x => String(x.effect && x.effect.pseudoElement || '').includes('view-transition')).length;
      const inStage = x => x.effect && x.effect.target && x.effect.target.closest && x.effect.target.closest('#stage');   // 진행 막대(#progress) 전환 등은 제외
      const long = a.filter(x => x.animationName && inStage(x) && (x.effect.getTiming().duration > 150 || x.effect.getTiming().delay > 0)).length;
      return { reduced: window.__deck.reduced, index: window.__deck.index, last: window.__deck.slides.length - 1, view_transitions: vt, long_animations: long }; })()`);
    report.reduced_motion.ok = report.reduced_motion.reduced && report.reduced_motion.index === report.reduced_motion.last && !report.reduced_motion.view_transitions && !report.reduced_motion.long_animations;
    finalize(c2);
    report.console_errors.push(...c2.console_errors); report.page_errors.push(...c2.page_errors); report.failed_requests.push(...c2.failed_requests.filter(f => !report.failed_requests.some(g => g.url === f.url)));
    await n.close();
  } finally { await browser.close(); }
  // 판정
  if (report.page_errors.length) report.errors.push(`페이지 에러 ${report.page_errors.length}건`);
  const consoleReal = report.console_errors.filter(e => !(offline && /ERR_BLOCKED|net::|Failed to load resource/i.test(e)));
  if (consoleReal.length) report.errors.push(`콘솔 에러 ${consoleReal.length}건`);
  const failed = report.failed_requests.filter(f => !(offline && f.blocked));
  if (failed.length) (offline ? report.errors : report.warnings).push(`실패 요청 ${failed.length}건(폰트 CDN 등): ${failed.map(f => f.url).slice(0, 3).join(', ')}`);
  if (report.overflow.length) report.errors.push(`1920×1080 밖으로 넘친 요소 ${report.overflow.length}개 (슬라이드 ${[...new Set(report.overflow.map(o => o.slide))].join(', ')})`);
  if (!report.nav.ok) report.errors.push(`내비게이션 이상: ${report.nav.indices.join(',')}`);
  if (!report.reduced_motion.ok) report.errors.push('reduced-motion 즉시 전환 실패');
  if (report.small_text.length) report.warnings.push(`28px 미만 텍스트 ${report.small_text.length}곳`);
  if (report.low_contrast.length) report.warnings.push(`대비 부족 텍스트 ${report.low_contrast.length}곳`);
  const notLoaded = report.fonts.filter(f => !f.loaded && !/^(sans-serif|serif|monospace)$/.test(f.family));
  if (notLoaded.length) report.warnings.push(`웹폰트 미로드(시스템 폰트 폴백 사용): ${notLoaded.map(f => f.family).join(', ')}`);
  report.ok = report.errors.length === 0;
  return report;
}

/** 정지 모드 페이지에서 슬라이드별 PNG */
async function captureSlides(page, dir, count) {
  fs.mkdirSync(dir, { recursive: true });
  const tops = await page.eval(`[...document.querySelectorAll('#stage > .slide')].map(s => s.getBoundingClientRect().top + scrollY)`);
  const files = [];
  for (let i = 0; i < count; i++) { const f = path.join(dir, `slide-${String(i + 1).padStart(2, '0')}.png`); fs.writeFileSync(f, await page.screenshot({ x: 0, y: tops[i], width: 1920, height: 1080 })); files.push(f); }
  return files;
}

/** shots: 슬라이드별 PNG + (선택) 컨택트시트 */
export async function shots(htmlPath, { outDir, contactSheet = false, columns = 3, thumb = 600, chromePath, title } = {}) {
  const browser = await launch({ chromePath }); const res = { files: [], contact_sheet: null };
  try {
    const p = await browser.newPage();
    await p.goto(fileUrl(htmlPath, '?export')); await settle(p, 600);
    const n = await p.eval('document.querySelectorAll("#stage > .slide").length');
    res.files = await captureSlides(p, outDir, n);
    await p.close();
    if (contactSheet) res.contact_sheet = await composeSheet(browser, res.files, path.join(outDir, 'contact-sheet.png'), { columns, thumb, title: title || path.basename(htmlPath) });
  } finally { await browser.close(); }
  return res;
}

/** 브라우저 canvas 대신 HTML 그리드 + 스크린샷으로 합성(디코더 불필요) */
export async function composeSheet(browser, files, outFile, { columns = 3, thumb = 600, title = '' } = {}) {
  const gap = 16, h = Math.round(thumb * 9 / 16), rows = Math.ceil(files.length / columns);
  const W = columns * thumb + (columns + 1) * gap, H = rows * (h + gap) + gap + (title ? 48 : 0);
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ppt-html-sheet-')), 'sheet.html');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#1b1d22;font:600 20px system-ui,sans-serif;color:#ddd}
h1{font-size:20px;margin:0;padding:14px ${gap}px 0;height:34px}.g{display:grid;grid-template-columns:repeat(${columns},${thumb}px);gap:${gap}px;padding:${gap}px}
figure{margin:0;position:relative}img{width:${thumb}px;height:${h}px;display:block;border-radius:6px}figcaption{position:absolute;left:8px;top:6px;background:#000a;color:#fff;font-size:14px;padding:2px 8px;border-radius:4px}</style>
${title ? `<h1>${esc(title)}</h1>` : ''}<div class="g">${files.map((f, i) => `<figure><img src="${pathToFileURL(f).href}"><figcaption>${i + 1}</figcaption></figure>`).join('')}</div>`);
  const p = await browser.newPage(); await p.viewport(W, H);
  await p.goto(pathToFileURL(tmp).href); await p.eval('Promise.all([...document.images].map(i => i.decode().catch(() => 0))).then(() => true)'); await sleep(100);
  fs.writeFileSync(outFile, await p.screenshot({ x: 0, y: 0, width: W, height: H }));
  await p.close(); fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  return outFile;
}

/** PDF: 인쇄 CSS(@page 1920px 1080px) 사용 */
export async function exportPdf(htmlPath, outFile, { chromePath } = {}) {
  const browser = await launch({ chromePath });
  try {
    const p = await browser.newPage();
    await p.goto(fileUrl(htmlPath, '?reduce')); await settle(p, 600);
    await p.eval(`document.querySelectorAll('[data-count]').forEach(e => e.textContent = e.dataset.count + (e.dataset.suffix || '')); true`);
    const r = await p.send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
    fs.writeFileSync(outFile, Buffer.from(r.data, 'base64'));
    const pages = (Buffer.from(r.data, 'base64').toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    await p.close();
    return { file: outFile, bytes: fs.statSync(outFile).size, pages };
  } finally { await browser.close(); }
}

/** 현재 화면(애니메이션 중간 등) 캡처 — 데모/문서용 */
export async function captureAt(htmlPath, outFile, { slide = 1, delayMs = 2000, keyNext = false, afterKeyMs = 250, chromePath } = {}) {
  const browser = await launch({ chromePath });
  try {
    const p = await browser.newPage(); await p.goto(fileUrl(htmlPath, `#${slide}`)); await settle(p, delayMs);
    if (keyNext) { await p.key('ArrowRight'); await sleep(afterKeyMs); }
    fs.writeFileSync(outFile, await p.screenshot()); await p.close(); return outFile;
  } finally { await browser.close(); }
}
