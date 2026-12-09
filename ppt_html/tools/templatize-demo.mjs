// 역방향 템플릿화 시연 재현: node tools/templatize-demo.mjs [--reveal <reveal.js 패키지 폴더>]  → screenshots/templatize/
// (a) ppt-html-make 샘플 덱(hanji-heritage) → 추출(자체) → 같은 원고를 새 템플릿으로 다시 빌드
// (b) reveal.js 공식 demo.html(MIT) → 추출(차용, NOTICE) → 우리 샘플 원고를 새 템플릿으로 빌드
// reveal.js 준비: mkdir -p /tmp/rv && cd /tmp/rv && npm pack reveal.js && tar xzf reveal.js-*.tgz  (→ /tmp/rv/package)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from '../skills/ppt-html-make/scripts/lib/cdp.mjs';
import { shots, composeSheet } from '../skills/ppt-html-make/scripts/lib/render.mjs';

const PPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAKE = path.join(PPT, 'skills/ppt-html-make/scripts/ppt-html.mjs'), TZ = path.join(PPT, 'skills/ppt-html-templatize/scripts/templatize.mjs');
const OUT = path.join(PPT, 'screenshots', 'templatize'); fs.mkdirSync(OUT, { recursive: true });
const argv = process.argv.slice(2); const revealDir = argv[argv.indexOf('--reveal') + 1] && argv.includes('--reveal') ? path.resolve(argv[argv.indexOf('--reveal') + 1]) : process.env.REVEAL_DIR;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ppt-tz-demo-'));
const run = (args, cwd = work) => { const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' }); let j = null; try { j = JSON.parse(r.stdout); } catch { /* */ } return { code: r.status, json: j, out: r.stdout + r.stderr }; };
const sample = JSON.parse(fs.readFileSync(path.join(PPT, 'skills/ppt-html-make/assets/examples/deck.sample.json'), 'utf8'));
const browser = await launch();
async function shrink(src, dst, width = 1300) { // 큰 비교 이미지를 문서용으로 축소
  const p = await browser.newPage(); const html = path.join(work, 'shrink.html'); fs.writeFileSync(html, `<body style="margin:0;background:#1b1d22"><img id=i src="${pathToFileURL(src).href}" style="width:${width}px;display:block">`);
  await p.goto(pathToFileURL(html).href); const h = await p.eval('document.images[0].decode().then(() => document.images[0].getBoundingClientRect().height)'); await p.viewport(width, Math.ceil(h));
  fs.writeFileSync(dst, await p.screenshot({ x: 0, y: 0, width, height: Math.ceil(h) })); await p.close(); }
async function sheet(files, dst, title) { const r = await composeSheet(browser, files, dst, { columns: 4, thumb: 420, title }); return r; }
const results = {};
try {
  // (a)
  const a = path.join(work, 'a'); fs.mkdirSync(a); fs.writeFileSync(path.join(a, 'src.json'), JSON.stringify({ ...sample, template: 'hanji-heritage' }));
  run([MAKE, 'build', 'src.json', '-o', 'src.html', '--force'], a);
  const ra = run([TZ, 'run', 'src.html', '--work', 'work', '--out', 'tpl', '--attest', '--id', 'paper-seal', '--name', '한지 인장 추출', '--name-en', 'Paper Seal (extracted)', '--use', '문화 행사 · 공공 발표', '--mood', '따뜻함 · 전통 · 단정'], a);
  results.a = ra.json && { status: ra.json.status, passed: ra.json.passed, kind: ra.json.kind };
  fs.writeFileSync(path.join(a, 'rebuilt.json'), JSON.stringify({ ...sample, template: 'paper-seal' }));
  run([MAKE, 'build', 'rebuilt.json', '-o', 'rebuilt.html', '--force', '--templates-dir', 'tpl'], a);
  const sa = await shots(path.join(a, 'src.html'), { outDir: path.join(a, 'src-sheet') }); await sheet(sa.files, path.join(OUT, 'a-1-source-hanji-heritage.png'), '(a) 원본: ppt-html-make 샘플 덱 · hanji-heritage');
  const sb = await shots(path.join(a, 'rebuilt.html'), { outDir: path.join(a, 'rb-sheet') }); await sheet(sb.files, path.join(OUT, 'a-3-rebuilt-paper-seal.png'), `(a) 추출 템플릿 paper-seal 로 같은 원고 재빌드 · ${results.a?.status}`);
  await shrink(path.join(a, 'work', 'compare.png'), path.join(OUT, 'a-2-compare.png'));
  fs.copyFileSync(path.join(a, 'tpl', 'paper-seal', 'report.md'), path.join(OUT, 'a-report.md'));
  fs.copyFileSync(path.join(a, 'tpl', 'paper-seal', 'preview-sheet.png'), path.join(OUT, 'a-4-template-preview-sheet.png'));
  // (b)
  const demo = revealDir && path.join(revealDir, 'demo.html');
  if (demo && fs.existsSync(demo)) {
    const b = path.join(work, 'b'); fs.mkdirSync(b);
    const rb = run([TZ, 'run', demo, '--work', 'work', '--out', 'tpl', '--kind', '차용', '--license', 'MIT', '--source-name', 'reveal.js 6.0.2 demo.html (black 테마)', '--source-url', 'https://github.com/hakimel/reveal.js/blob/master/demo.html',
      '--id', 'charcoal-sky', '--name', '차콜 스카이', '--name-en', 'Charcoal Sky', '--use', '기술 발표 · 개발자 밋업', '--mood', '어두움 · 대담 · 대문자 제목'], b);
    results.b = rb.json && { status: rb.json.status, passed: rb.json.passed, kind: rb.json.kind };
    const src = fs.readdirSync(path.join(b, 'work', 'src-shots')).sort().map(f => path.join(b, 'work', 'src-shots', f));
    await sheet(src, path.join(OUT, 'b-1-source-reveal-demo.png'), '(b) 원본: reveal.js 6.0.2 demo.html (MIT) · 41장 중 표본 12장');
    fs.writeFileSync(path.join(b, 'rebuilt.json'), JSON.stringify({ ...sample, template: 'charcoal-sky' }));
    run([MAKE, 'build', 'rebuilt.json', '-o', 'rebuilt.html', '--force', '--templates-dir', 'tpl'], b);
    const sc = await shots(path.join(b, 'rebuilt.html'), { outDir: path.join(b, 'rb-sheet') }); await sheet(sc.files, path.join(OUT, 'b-3-rebuilt-charcoal-sky.png'), `(b) 추출 템플릿 charcoal-sky 로 우리 샘플 원고 빌드 · ${results.b?.status}`);
    await shrink(path.join(b, 'work', 'compare.png'), path.join(OUT, 'b-2-compare.png'));
    fs.copyFileSync(path.join(b, 'tpl', 'charcoal-sky', 'report.md'), path.join(OUT, 'b-report.md'));
    fs.copyFileSync(path.join(b, 'tpl', 'charcoal-sky', 'NOTICE'), path.join(OUT, 'b-NOTICE.txt'));
    fs.copyFileSync(path.join(b, 'tpl', 'charcoal-sky', 'preview-sheet.png'), path.join(OUT, 'b-4-template-preview-sheet.png'));
  } else results.b = 'reveal.js 폴더 없음(--reveal 로 지정) — 건너뜀';
} finally { await browser.close(); }
console.log(JSON.stringify({ out: OUT, results, work }, null, 2));
