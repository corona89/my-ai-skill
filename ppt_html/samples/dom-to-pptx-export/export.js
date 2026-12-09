// 사용: npm i dom-to-pptx@2.1.3 puppeteer-core  →  CHROME=/usr/bin/google-chrome node export.js [out.pptx]
// 브라우저에서 .slide 요소들을 dom-to-pptx 로 PPTX 로 변환해 저장한다 (유료 API/외부 전송 없음).
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const path = require('path');
// package exports 가 dist 경로를 막으므로 node_modules 경로를 직접 지정한다 (이 스크립트와 같은 폴더에서 npm i)
const bundle = path.join(__dirname, 'node_modules', 'dom-to-pptx', 'dist', 'dom-to-pptx.bundle.js');
const out = process.argv[2] || path.join(__dirname, 'out.pptx');
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto('file://' + path.join(__dirname, 'export-test.html'), { waitUntil: 'networkidle0' });
  await page.addScriptTag({ path: bundle });
  const b64 = await page.evaluate(async () => {
    const blob = await window.domToPptx.exportToPptx(Array.from(document.querySelectorAll('.slide')),
      { fileName: 'x.pptx', skipDownload: true, autoEmbedFonts: false });
    const buf = new Uint8Array(await blob.arrayBuffer()); let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  });
  fs.writeFileSync(out, Buffer.from(b64, 'base64'));
  console.log('saved', out, fs.statSync(out).size, 'bytes; errors:', JSON.stringify(errs));
  await browser.close();
})();
