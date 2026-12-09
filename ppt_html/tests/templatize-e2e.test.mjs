// ppt-html-templatize 종단 테스트: CLI 종료 코드, 정적 모드, 우리 덱 라운드트립(final), 일반 4:3 덱(참고·경고), 차용 NOTICE, reveal(선택)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from '../skills/ppt-html-make/scripts/lib/cdp.mjs';
import { PPT, cli, sample, tmp, tz } from './helpers.mjs';

const chrome = findChrome();
const skip = chrome ? false : 'Chrome/Chromium 없음';
const FX = path.join(PPT, 'tests', 'fixtures', 'templatize', 'generic-4x3.html');
const env = (home = tmp()) => ({ env: { ...process.env, HOME: home, PPT_HTML_TEMPLATES: '' } });
const NAMES = ['--name', '종이 수업', '--name-en', 'Paper Class', '--use', '강의', '--mood', '따뜻 · 단정'];
const noPathOrUrl = (s) => !/(\/tmp\/|\/home\/|\/workspace\/|[A-Z]:\\\\|https?:\/\/|file:)/.test(s);

test('CLI: --help 0 · 모르는 명령 3 · 없는 파일 3 · .pptx 3(v1 미지원) · doctor JSON', () => {
  assert.equal(tz(['--help']).code, 0);
  assert.equal(tz(['nope']).code, 3);
  const d = tmp(); assert.equal(tz(['detect', path.join(d, 'none.html')]).code, 3);
  fs.writeFileSync(path.join(d, 'x.pptx'), 'PK'); const p = tz(['run', path.join(d, 'x.pptx')]); assert.equal(p.code, 3); assert.match(p.stdout, /pptx/i);
  const doc = tz(['doctor']); assert.ok([0, 2].includes(doc.code)); assert.equal(doc.json.skill, 'ppt-html-templatize'); assert.equal(doc.json.bundle_ok, true);
});
test('정적 저신뢰 모드(--static, Chrome 없음과 같은 경로): 종료 2, draft', () => {
  const d = tmp(); const r = tz(['run', FX, '--static', '--work', 'w', '--out', 't', '--id', 'paper-class', ...NAMES], { cwd: d, ...env() });
  assert.equal(r.code, 2, r.stdout); assert.equal(r.json.status, 'draft'); assert.equal(r.json.static, true);
  const tj = JSON.parse(fs.readFileSync(path.join(d, 't', 'paper-class', 'template.json'), 'utf8')); assert.equal(tj.status, 'draft');
});
test('라운드트립: ppt-html-make 덱 → 추출(자체) → final, 산출물 규격 · provenance 에 경로/URL 없음 · 새 템플릿으로 재빌드', { skip, timeout: 300000 }, () => {
  const d = tmp(); const e = env();
  fs.writeFileSync(path.join(d, 'src.json'), JSON.stringify({ ...sample(), template: 'hanji-heritage' }));
  assert.equal(cli(['build', 'src.json', '-o', 'src.html', '--force'], { cwd: d, ...e }).code, 0);
  const r = tz(['run', 'src.html', '--work', 'w', '--out', 'tpl', '--attest', '--id', 'paper-seal', '--name', '한지 인장 추출', '--name-en', 'Paper Seal', '--use', '문화 행사', '--mood', '따뜻함 · 전통'], { cwd: d, ...e });
  assert.equal(r.code, 0, r.stdout); assert.equal(r.json.status, 'final'); assert.equal(r.json.kind, '자체'); assert.equal(r.json.adapter, 'ours');
  const dir = path.join(d, 'tpl', 'paper-seal');
  for (const f of ['theme.css', 'template.json', 'preview.html', 'preview.png', 'provenance.json', 'report.md', 'compare.png', 'preview-sheet.png']) assert.ok(fs.existsSync(path.join(dir, f)), f);
  assert.ok(!fs.existsSync(path.join(dir, 'NOTICE')), '자체는 NOTICE 없음');
  const prov = fs.readFileSync(path.join(dir, 'provenance.json'), 'utf8'); assert.ok(noPathOrUrl(prov), prov); assert.match(JSON.parse(prov).input_sha256, /^[0-9a-f]{64}$/);
  assert.ok(!/url\(/.test(fs.readFileSync(path.join(dir, 'theme.css'), 'utf8')), 'theme.css 에 url() 없음');
  const idx = JSON.parse(fs.readFileSync(path.join(d, 'tpl', 'index.json'), 'utf8')); assert.ok(idx.templates.some(t => t.id === 'paper-seal'));
  fs.writeFileSync(path.join(d, 'again.json'), JSON.stringify({ ...sample(), template: 'paper-seal' }));
  const b = cli(['build', 'again.json', '-o', 'again.html', '--force', '--templates-dir', 'tpl'], { cwd: d, ...e }); assert.equal(b.code, 0, b.stdout);
  const v = cli(['validate', 'again.html', '--level', 'render'], { cwd: d, ...e }); assert.equal(v.code, 0, v.stdout); assert.deepEqual(v.json.render.overflow, []);
});
test('일반 4:3 덱: generic 어댑터·비 16:9 경고·출처 미확인 → 참고 강제(compare.png 는 템플릿 폴더에 없음)·20자 일치 0', { skip, timeout: 300000 }, () => {
  const d = tmp(); const r = tz(['run', FX, '--work', 'w', '--out', 't', '--id', 'paper-class', ...NAMES], { cwd: d, ...env() });
  assert.ok([0, 1].includes(r.code), r.stdout); assert.equal(r.json.kind, '참고'); assert.equal(r.json.adapter, 'generic'); assert.deepEqual(r.json.overlap, []);
  const ex = JSON.parse(fs.readFileSync(path.join(d, 'w', 'extract.json'), 'utf8')); assert.ok(ex.warnings.some(w => /16:9/.test(w)));
  const dir = path.join(d, 't', 'paper-class'); assert.ok(fs.existsSync(path.join(dir, 'theme.css')));
  assert.ok(!fs.existsSync(path.join(dir, 'compare.png')) && !fs.existsSync(path.join(dir, 'NOTICE')));
  assert.ok(fs.existsSync(path.join(d, 'w', 'compare.png')), '비교 이미지는 작업 폴더에만');
  assert.ok(noPathOrUrl(fs.readFileSync(path.join(dir, 'provenance.json'), 'utf8')));
});
test('브랜드 토큰: 원본 제목 단어(Orbit·Lecture)를 이름에 쓰면 종료 3', { skip, timeout: 120000 }, () => {
  const d = tmp(); const r = tz(['run', FX, '--work', 'w', '--out', 't', '--id', 'orbit-paper', '--name', '오빗', '--name-en', 'Orbit Lecture', '--use', '강의', '--mood', '따뜻'], { cwd: d, ...env() });
  assert.equal(r.code, 3); assert.ok(r.json.errors.some(e => /orbit/.test(e)));
  assert.ok(!fs.existsSync(path.join(d, 't', 'orbit-paper')));
});
test('차용(MIT 확인): NOTICE 에 출처·라이선스, compare.png 포함', { skip, timeout: 300000 }, () => {
  const d = tmp(); const r = tz(['run', FX, '--work', 'w', '--out', 't', '--id', 'paper-class', ...NAMES, '--kind', '차용', '--license', 'MIT', '--source-name', 'generic-4x3 fixture', '--copyright', 'Copyright (c) 2026 corona89'], { cwd: d, ...env() });
  assert.ok([0, 1].includes(r.code), r.stdout); assert.equal(r.json.kind, '차용');
  const n = fs.readFileSync(path.join(d, 't', 'paper-class', 'NOTICE'), 'utf8'); assert.match(n, /MIT/); assert.match(n, /generic-4x3 fixture/); assert.match(n, /corona89/);
  assert.ok(fs.existsSync(path.join(d, 't', 'paper-class', 'compare.png')));
});
const REVEAL = process.env.REVEAL_DIR && path.join(process.env.REVEAL_DIR, 'demo.html');
test('reveal.js 데모(REVEAL_DIR 지정 시): reveal 어댑터·비 16:9 경고·차용 NOTICE', { skip: !chrome ? skip : (REVEAL && fs.existsSync(REVEAL) ? false : 'REVEAL_DIR 없음'), timeout: 400000 }, () => {
  const d = tmp(); const r = tz(['run', REVEAL, '--work', 'w', '--out', 't', '--kind', '차용', '--license', 'MIT', '--source-name', 'reveal.js demo', '--id', 'charcoal-sky', '--name', '차콜 스카이', '--name-en', 'Charcoal Sky', '--use', '기술 발표', '--mood', '어두움'], { cwd: d, ...env() });
  assert.ok([0, 1].includes(r.code), r.stdout); assert.equal(r.json.adapter, 'reveal'); assert.equal(r.json.kind, '차용');
  assert.ok(fs.existsSync(path.join(d, 't', 'charcoal-sky', 'NOTICE')));
  const ex = JSON.parse(fs.readFileSync(path.join(d, 'w', 'extract.json'), 'utf8')); assert.ok(ex.sampled.length <= 12); assert.ok(ex.warnings.some(w => /16:9/.test(w)));
});
