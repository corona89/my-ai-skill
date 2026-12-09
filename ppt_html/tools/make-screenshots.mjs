// 문서용 스크린샷 재생성: node tools/make-screenshots.mjs  → screenshots/make/
// 샘플 덱(assets/examples/deck.sample.json)을 여러 템플릿·강도로 빌드해 콘택트 시트, 전환 중간 프레임, 오프라인 렌더를 남긴다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDeck } from '../skills/ppt-html-make/scripts/lib/build.mjs';
import { shots, captureAt } from '../skills/ppt-html-make/scripts/lib/render.mjs';

const PPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(PPT, 'screenshots', 'make'); fs.mkdirSync(OUT, { recursive: true });
const sample = JSON.parse(fs.readFileSync(path.join(PPT, 'skills/ppt-html-make/assets/examples/deck.sample.json'), 'utf8'));
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ppt-html-shots-'));
function build(name, over) { const f = path.join(work, `${name}.html`); fs.writeFileSync(f, buildDeck({ ...sample, ...over }, {}).html); return f; }

for (const t of ['corporate-navy', 'neon-cyber', 'hanji-heritage', 'glass-aurora']) {
  const f = build(t, { template: t }); const d = path.join(work, t);
  const r = await shots(f, { outDir: d, contactSheet: true, title: `ppt-html-make · ${t} · 샘플 덱 9장` });
  fs.copyFileSync(r.contact_sheet, path.join(OUT, `contact-${t}.png`)); console.log('contact', t);
}
// 강도 max: 2→3 슬라이드 전환 중간 프레임(slide 전환), 1→2 모프 중간
const mx = build('max', { template: 'pitch-sunrise', intensity: 'max' });
await captureAt(mx, path.join(OUT, 'max-transition-mid.png'), { slide: 2, delayMs: 2500, keyNext: true, afterKeyMs: 280 });
await captureAt(mx, path.join(OUT, 'max-morph-mid.png'), { slide: 1, delayMs: 2500, keyNext: true, afterKeyMs: 300 });
// 입장 애니메이션 진행 중(0.5s) vs 완료
const st = build('std', { template: 'corporate-navy' });
await captureAt(st, path.join(OUT, 'entrance-0.5s.png'), { slide: 5, delayMs: 500 });
await captureAt(st, path.join(OUT, 'entrance-done.png'), { slide: 5, delayMs: 3000 });
console.log('done →', OUT);
