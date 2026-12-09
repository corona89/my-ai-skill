// 템플릿 미리보기 덱을 dom-to-pptx 2.1.3 으로 PPTX 로 내보낸다 (실험/검증용).
// 사용: NODE_PATH=<node_modules> DOM2PPTX=<dom-to-pptx.bundle.js 경로> node _tools/export_pptx.js [출력폴더=/tmp/tpl_pptx] [id...]
// - anim 모드: 각 [data-anim] 요소의 해석된 키프레임(--a)을 index.json 의 pptx_anim_map 으로 dom-to-pptx 클래스로 바꾼 뒤 내보냄(<id>.pptx)
// - static 모드: 애니메이션 클래스 없이 내보냄(<id>.static.pptx) → LibreOffice 렌더 비교용
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..'); const OUT = process.argv[2] || '/tmp/tpl_pptx';
const BUNDLE = process.env.DOM2PPTX || path.join(process.env.NODE_PATH || '', 'dom-to-pptx', 'dist', 'dom-to-pptx.bundle.js');
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'index.json'), 'utf8'));
const only = process.argv.slice(3); const list = index.templates.filter(t => !only.length || only.includes(t.id));
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const report = {};
  for (const t of list) {
    for (const mode of ['anim', 'static']) {
      const page = await browser.newPage(); const errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
      await page.setViewport({ width: 1920, height: 1080 });
      await page.goto('file://' + path.join(ROOT, t.preview) + '?export', { waitUntil: 'networkidle0', timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      const applied = await page.evaluate((mode, amap, tmap) => {
        const n = { anim: 0, unmapped: [] }; if (mode !== 'anim') return n;
        const root = getComputedStyle(document.documentElement);
        const trans = tmap[root.getPropertyValue('--transition').trim()] || '';
        const dur = Math.round(parseFloat(root.getPropertyValue('--dur')) * 1000) || 700;
        document.querySelectorAll('.slide').forEach(s => {
          if (trans) s.classList.add(trans);
          s.querySelectorAll('[data-anim]').forEach(el => {
            const a = getComputedStyle(el).getPropertyValue('--a').trim(); const cls = amap[a];
            if (!cls) { n.unmapped.push(a); return; }
            cls.split(' ').forEach(c => el.classList.add(c)); el.classList.add(`animate-duration-[${dur}]`, 'animate-trigger-after'); n.anim++;
          });
        });
        return n;
      }, mode, index.pptx_anim_map, index.pptx_transition_map);
      await page.addScriptTag({ path: BUNDLE });
      const b64 = await page.evaluate(async () => {
        const blob = await window.domToPptx.exportToPptx(Array.from(document.querySelectorAll('.slide')), { fileName: 'x.pptx', skipDownload: true, autoEmbedFonts: false });
        const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); return btoa(s);
      }).catch(e => { errs.push('export: ' + e.message); return null; });
      const file = path.join(OUT, t.id + (mode === 'static' ? '.static' : '') + '.pptx');
      if (b64) fs.writeFileSync(file, Buffer.from(b64, 'base64'));
      (report[t.id] = report[t.id] || {})[mode] = { file: b64 ? file : null, bytes: b64 ? fs.statSync(file).size : 0, errors: errs, ...applied };
      await page.close();
    }
    console.log(t.id, JSON.stringify({ anim: report[t.id].anim.anim, unmapped: report[t.id].anim.unmapped.length, errors: report[t.id].anim.errors.length + report[t.id].static.errors.length }));
  }
  fs.writeFileSync(path.join(OUT, 'export-report.json'), JSON.stringify(report, null, 2));
  await browser.close();
})();
