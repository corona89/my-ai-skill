// ppt-html-templatize 단위 테스트(브라우저 불필요): 색·모션·레이아웃·출처 분류·spec 검사·브랜드 토큰·20자 일치
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TZ_SKILL } from './helpers.mjs';

const lib = p => import(path.join(TZ_SKILL, 'scripts', p));
const { parseColor, deltaE, cluster, contrast, ensureContrast, toHex } = await lib('lib/color.mjs');
const { nearestPreset, parseTransform } = await lib('lib/motion.mjs');
const { classify } = await lib('lib/layout.mjs');
const { decideKind, validateSpec, ANIMS } = await lib('lib/spec.mjs');
const { brandTokens, brandViolations, longestOverlap, licenseHints } = await lib('lib/source.mjs');
const { sampleIndices } = await lib('lib/extract.mjs');
const { mapFont } = await lib('lib/fontmap.mjs');
const { paritySlide, iou } = await lib('lib/verify.mjs');

test('색: 파싱·OKLab 군집(결정적)·WCAG 대비 보정', () => {
  assert.deepEqual(parseColor('#fff'), [255, 255, 255, 1]);
  assert.deepEqual(parseColor('rgba(10, 20, 30, 0.5)'), [10, 20, 30, 0.5]);
  assert.equal(parseColor('transparent')[3], 0);
  assert.ok(deltaE([255, 0, 0], [254, 1, 0]) < 0.01);
  const e = [{ rgb: [250, 250, 250], weight: 5, role: 'bg' }, { rgb: [252, 251, 250], weight: 3, role: 'bg' }, { rgb: [200, 30, 30], weight: 1, role: 'text' }];
  const a = cluster(e), b = cluster([...e].reverse());
  assert.equal(a.length, 2); assert.deepEqual(a.map(c => c.hex), b.map(c => c.hex), '입력 순서와 무관');
  assert.equal(a[0].weight, 8);
  assert.ok(Math.abs(contrast([0, 0, 0], [255, 255, 255]) - 21) < 0.01);
  const fix = ensureContrast([170, 170, 170], [255, 255, 255]);
  assert.ok(fix.changed && fix.ratio >= 4.5, JSON.stringify(fix));
  assert.equal(ensureContrast([20, 20, 20], [255, 255, 255]).changed, false);
  assert.match(toHex([255, 128, 0]), /^#ff8000$/);
});
test('모션: 첫 프레임 → 프리셋(fade-left = +X 에서 들어옴), 전부 런타임 프리셋 이름', () => {
  const cases = [
    [{ opacity: 0, transform: 'translateX(60px)' }, 'fade-left'], [{ opacity: 0, transform: 'translateX(-60px)' }, 'fade-right'],
    [{ opacity: 0, transform: 'translateY(40px)' }, 'fade-up'], [{ opacity: 0, transform: 'translateY(120px)' }, 'rise'],
    [{ opacity: 0, transform: 'translateY(-40px)' }, 'fade-down'], [{ opacity: 0, transform: 'scale(0.4)' }, 'pop'],
    [{ opacity: 0, transform: 'scale(0.9)' }, 'zoom-in'], [{ transform: 'scaleX(0)' }, 'grow-x'], [{ transform: 'scaleY(0)' }, 'grow-y'],
    [{ opacity: 0, filter: 'blur(12px)' }, 'blur-in'], [{ opacity: 0 }, 'fade'], [{ clipPath: 'inset(0 100% 0 0)' }, 'wipe-right'],
    [{ opacity: 0, transform: 'matrix(1, 0, 0, 1, 50, 0)' }, 'fade-left'],
  ];
  for (const [f, want] of cases) { const r = nearestPreset(f); assert.equal(r?.name, want, JSON.stringify(f)); assert.ok(ANIMS.includes(r.name)); }
  assert.equal(nearestPreset({ opacity: 1 }, { easing: 'steps(20)' }).name, 'type');
  assert.equal(nearestPreset({ opacity: 1, transform: 'none' }), null);
  assert.deepEqual(parseTransform('translate(10px, 20px)').ty, 20);
});
test('레이아웃 분류: data-layout 우선, 첫/끝·목록·큰 숫자·인용 신호', () => {
  const T = (o) => ({ text: 'x', len: 10, fs: 40, rect: { x: 100, y: 100, w: 400, h: 50 }, ...o });
  const m = (texts, extra = {}) => ({ texts, boxes: [], media: [], attrs: {}, ...extra });
  assert.equal(classify(m([T()], { attrs: { layout: 'quote' } }), 3, 9).layout, 'quote');
  assert.equal(classify(m([T({ fs: 120, len: 12 }), T({ len: 20 })]), 0, 9).layout, 'cover');
  assert.equal(classify(m([T({ fs: 110, len: 8 })]), 8, 9).layout, 'closing');
  assert.equal(classify(m([T({ fs: 64, heading: true }), ...[1, 2, 3].map(() => T({ in_li: true, len: 40 }))]), 3, 9).layout, 'content');
  assert.equal(classify(m([T({ fs: 64, heading: true }), T({ numeric: true, fs: 120 }), T({ numeric: true, fs: 120 })]), 4, 9).layout, 'data');
  assert.equal(classify(m([T({ in_quote: true, len: 80 }), T({ len: 10 })]), 5, 9).layout, 'quote');
});
test('출처 분류: attest→자체, 허용 라이선스+차용→차용, 그 외는 참고 강제', () => {
  assert.equal(decideKind({ attest: true }).kind, '자체');
  assert.equal(decideKind({ kind: '차용', license: 'MIT' }).kind, '차용');
  assert.equal(decideKind({ kind: '차용', license: 'GPL-3.0' }).kind, '참고');
  assert.equal(decideKind({ kind: '차용' }, { permissive: null, detected: [] }).kind, '참고');
  assert.equal(decideKind({ kind: '자체' }).kind, '참고', 'attest 없이 자체 불가');
  assert.equal(decideKind({ kind: '차용', license: 'MIT' }, { restricted: true }).kind, '참고');
  assert.equal(decideKind({}, { permissive: 'MIT' }).kind, '참고', '힌트만으로 차용하지 않음');
});
test('spec 검사: id 규칙·변수/선택자/속성 허용 목록·위험 값·폰트 라이선스·차용 출처', () => {
  const base = { schema: 'ppt-html.template-spec/v1', id: 'ink-grid', name: '잉크', use: '발표', mood: '단정', origin: { kind: '자체', sources: [] }, variables: { '--bg': '#fff' }, fonts: [], layout_css: [], animation: { roles: { title: 'fade-up' }, transition: 'fade' } };
  assert.deepEqual(validateSpec(base).errors, []);
  const bad = (patch) => validateSpec({ ...base, ...patch }).errors;
  assert.ok(bad({ id: 'Ink_Grid' }).length);
  assert.ok(bad({ variables: { '--evil': '#000' } }).some(e => /알 수 없는 변수/.test(e)));
  assert.ok(bad({ variables: { '--bg': 'url(https://x/y.png)' } }).length);
  assert.ok(bad({ variables: { '--bg': '#fff; } body { display:none' } }).length);
  assert.ok(bad({ layout_css: [{ selector: 'body', props: { color: 'red' } }] }).some(e => /선택자/.test(e)));
  assert.ok(bad({ layout_css: [{ selector: '.slide .title', props: { position: 'fixed' } }] }).some(e => /속성/.test(e)));
  assert.ok(bad({ layout_css: [{ selector: '.slide .title', props: { background: 'url(x.png)' } }] }).length);
  assert.deepEqual(bad({ layout_css: [{ selector: '.slide[data-layout="content"]', props: { 'justify-content': 'center' } }] }), []);
  assert.ok(bad({ animation: { roles: { title: 'explode' } } }).length);
  assert.ok(bad({ fonts: [{ family: 'Helvetica', license: 'proprietary' }] }).length);
  assert.ok(bad({ fonts: [{ family: 'Inter', license: 'OFL-1.1', css: 'http://insecure/x.css' }] }).length);
  assert.ok(bad({ origin: { kind: '차용', sources: [] } }).length);
  assert.ok(bad({ origin: { kind: '차용', sources: [{ name: 'x', license: 'GPL-3.0' }] } }).length);
});
test('브랜드 토큰: title·도메인·메일·반복 꼬리말 → 이름에 쓰면 거부, ppt-html 생성기 표식은 제외', () => {
  const html = '<title>Acme Rocket Summit 2026</title><meta name="generator" content="ppt-html 0.1"><a href="https://www.acmecorp.io/x">x</a> team@rocketco.com';
  const toks = brandTokens(html, ['Zephyr Labs Confidential']);
  for (const t of ['acme', 'rocket', 'summit', 'acmecorp', 'rocketco', 'zephyr', 'labs']) assert.ok(toks.includes(t), t);
  assert.ok(!toks.includes('ppt') && !toks.includes('html'));
  assert.ok(brandViolations({ id: 'acme-dark' }, toks).length);
  assert.ok(brandViolations({ name_en: 'Rocket Night' }, toks).length);
  assert.deepEqual(brandViolations({ id: 'ink-grid', name: '잉크 그리드' }, toks), []);
});
test('20자 연속 일치 검사: 원본 문구가 있으면 잡고, 숫자·색 코드만인 구간은 무시', () => {
  const src = ['.hero{color:#123456} 우리 회사의 비밀 슬로건은 바로 이것입니다 그리고 계속'];
  assert.ok(longestOverlap({ 'x.css': '/* 우리 회사의 비밀 슬로건은 바로 이것입니다 */' }, src).length);
  assert.deepEqual(longestOverlap({ 'x.css': '--a: #123456; --b: 0 0 0 0 0 0 0 0 0 0 0;' }, ['#123456 0 0 0 0 0 0 0 0 0 0 0 0']), []);
});
test('라이선스 힌트: 주석의 MIT 와 Copyright 행(주석 닫힘 제외)', () => {
  const f = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'templatize', 'generic-4x3.html');
  const h = licenseHints(f);
  assert.equal(h.permissive, 'MIT'); assert.equal(h.copyright, 'Copyright (c) 2026 corona89');
});
test('표본 추출: 최대 12장, 첫·끝 포함, 결정적', () => {
  const s = sampleIndices(41, 12, Array.from({ length: 41 }, (_, i) => (i % 3 ? 'content' : 'data')));
  assert.ok(s.length <= 12); assert.ok(s.includes(0) && s.includes(40));
  assert.deepEqual(s, sampleIndices(41, 12, Array.from({ length: 41 }, (_, i) => (i % 3 ? 'content' : 'data'))));
  assert.deepEqual(sampleIndices(5, 12), [0, 1, 2, 3, 4]);
});
test('폰트: 상용·시스템 폰트는 OFL 대체, 등록된 오픈 폰트는 그대로', () => {
  const r = mapFont('"Helvetica Neue", Arial, sans-serif'); assert.ok(r.replaced); assert.match(r.entry.license, /^OFL|^Apache/);
  const g = mapFont('Georgia, serif'); assert.ok(g.replaced);
  const p = mapFont('"Noto Sans KR", sans-serif'); assert.equal(p.family, 'Noto Sans KR'); assert.ok(!p.replaced);
});
test('parity 슬라이드: 제목·목록(li 조각 병합)·KPI 제목은 숫자가 아님', () => {
  const T = (o) => ({ text: 'x', len: 10, fs: 40, rect: { x: 100, y: 100, w: 400, h: 50 }, cls: '', ...o });
  const s = { layout: 'content', m: { boxes: [], texts: [T({ text: '왜 도입했나', fs: 80, rect: { x: 100, y: 100, w: 600, h: 90 } }), T({ text: '반복', in_li: true, li_id: 1, rect: { x: 100, y: 300, w: 100, h: 40 } }), T({ text: '— 보고서', in_li: true, li_id: 1, rect: { x: 200, y: 300, w: 300, h: 40 } }), T({ text: '두 번째', in_li: true, li_id: 2, rect: { x: 100, y: 360, w: 300, h: 40 } })] } };
  const p = paritySlide(s);
  assert.equal(p.title, '왜 도입했나'); assert.deepEqual(p.bullets, ['반복 — 보고서', '두 번째']);
  const d = paritySlide({ layout: 'data', m: { boxes: [], texts: [T({ text: '숫자로 본 1년', fs: 70, rect: { x: 100, y: 100, w: 500, h: 80 } }), T({ text: '62%', numeric: true, fs: 140, rect: { x: 100, y: 300, w: 200, h: 140 } }), T({ text: '절감', rect: { x: 100, y: 460, w: 200, h: 40 } })] } });
  assert.equal(d.title, '숫자로 본 1년'); assert.equal(d.kpis[0].value, 62);
  const box = { rect: { x: 0, y: 0, w: 300, h: 60 } }; assert.equal(iou([box], [box]), 1); assert.equal(iou([box], [{ rect: { x: 900, y: 600, w: 300, h: 60 } }]), 0);
});
test('스킬 구조: SKILL.md·references·schema·NOTICE 템플릿·공유 모듈', () => {
  for (const f of ['SKILL.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'assets/schema/template-spec.schema.json', 'assets/font-registry.json', 'assets/content-packs/ko-default.json', 'assets/notice-templates/MIT.txt',
    'references/workflow.md', 'references/licensing.md', 'references/verification.md', 'scripts/shared/build.mjs', 'scripts/shared/cdp.mjs', 'assets/templates/_runtime/deck.js'])
    assert.ok(fs.existsSync(path.join(TZ_SKILL, f)), f);
  const schema = JSON.parse(fs.readFileSync(path.join(TZ_SKILL, 'assets/schema/template-spec.schema.json'), 'utf8'));
  assert.equal(schema.properties.schema.const, 'ppt-html.template-spec/v1');
});
