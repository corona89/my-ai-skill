// 헤드리스 Chrome 렌더 검증 — Chrome 이 없으면 건너뜀(CI 친화)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from '../skills/ppt-html-make/scripts/lib/cdp.mjs';
import { cli, sample, tmp, writeDeck } from './helpers.mjs';

const chrome = findChrome();
const skip = chrome ? false : 'Chrome/Chromium 없음';
const env = { env: { ...process.env, HOME: tmp(), PPT_HTML_TEMPLATES: '' } };
function deck(over = {}) { const dir = tmp(); const f = writeDeck(dir, { ...sample(), ...over }); const r = cli(['build', f], env); assert.equal(r.code, 0, r.stdout); return { dir, html: r.json.out }; }

test('render 검증: 넘침·작은 글자·콘솔 오류 0, 키 내비·reduced-motion 통과', { skip }, () => {
  const { html } = deck();
  const r = cli(['validate', html, '--level', 'render'], env); assert.equal(r.code, 0, r.stdout);
  const v = r.json.render;
  assert.deepEqual(v.errors, []); assert.deepEqual(v.overflow, []); assert.deepEqual(v.page_errors, []);
  assert.equal(v.slides, 9); assert.equal(v.nav.ok, true); assert.equal(v.reduced_motion.ok, true);
});
test('오프라인(외부 요청 차단)에서도 폴백 폰트로 넘침 없음', { skip }, () => {
  const { html } = deck({ template: 'hanji-heritage' });
  const r = cli(['validate', html, '--level', 'render', '--offline'], env); assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.render.offline, true); assert.deepEqual(r.json.render.overflow, []);
});
test('넘치는 슬라이드는 render 검증에서 실패(1)', { skip }, () => {
  const long = '아주 긴 문장 '.repeat(60);
  const { html } = deck({ slides: [{ layout: 'content', title: '넘침', bullets: [long, long, long, long, long, long] }] });
  const r = cli(['validate', html, '--level', 'render'], env); assert.equal(r.code, 1, r.stdout); assert.ok(r.json.render.overflow.length > 0);
});
test('shots: 슬라이드별 PNG(1920×1080) + 콘택트 시트', { skip }, () => {
  const { dir, html } = deck(); const out = path.join(dir, 'shots');
  const r = cli(['shots', html, '--out', out, '--contact-sheet'], env); assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.files.length, 9);
  const png = fs.readFileSync(r.json.files[0]); assert.equal(png.readUInt32BE(16), 1920); assert.equal(png.readUInt32BE(20), 1080);
  assert.ok(fs.statSync(r.json.contact_sheet).size > 10000);
});
test('export --pdf: 슬라이드 수 = 페이지 수, 1920×1080 비율', { skip }, () => {
  const { dir, html } = deck(); const pdf = path.join(dir, 'd.pdf');
  const r = cli(['export', html, '--pdf', '-o', pdf], env); assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.pdf.pages, 9);
  assert.match(fs.readFileSync(pdf, 'latin1'), /\/MediaBox\s*\[\s*0 0 1440 810\s*\]/);
});
