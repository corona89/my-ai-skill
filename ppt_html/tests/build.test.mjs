import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildDeck, checkSpec, processImages } from '../skills/ppt-html-make/scripts/lib/build.mjs';
import { validateStatic, splitSlides } from '../skills/ppt-html-make/scripts/lib/validate.mjs';
import { loadTemplates } from '../skills/ppt-html-make/scripts/lib/templates.mjs';
import { slugify, uniqueDir, uniqueFile } from '../skills/ppt-html-make/scripts/lib/util.mjs';
import { sample, tmp } from './helpers.mjs';

const iso = () => ({ cwd: tmp(), home: tmp(), env: {} });
const ids = loadTemplates(iso()).templates.map(t => t.id);

test('템플릿 20종 전부: 샘플 덱 빌드 + 정적 검증 통과 + 300KB 이하', () => {
  assert.equal(ids.length, 20);
  for (const id of ids) {
    const r = buildDeck({ ...sample(), template: id }, iso());
    const v = validateStatic(r.html);
    assert.deepEqual(v.errors, [], id);
    assert.equal(v.stats.slides, 9, id);
    assert.ok(v.stats.bytes_no_images < 300 * 1024, `${id} ${v.stats.bytes_no_images}`);
    assert.match(r.html, new RegExp(`data-template="${id}"`));
    assert.ok(!/<script\b[^>]*src=/.test(r.html), '외부 스크립트 없음');
  }
});
test('단일 HTML: 런타임·테마 인라인, 폰트는 CDN link, 텍스트는 이스케이프', () => {
  const d = sample(); d.slides[0].title = '<b>위험</b> & "따옴표"';
  const { html } = buildDeck(d, iso());
  assert.ok(html.includes('window.__deck'));
  assert.ok(html.includes('&lt;b&gt;위험&lt;/b&gt; &amp; &quot;따옴표&quot;'));
  assert.ok(!html.includes('<b>위험</b>'));
  assert.match(html, /<link rel="stylesheet" href="https:\/\/cdn\.jsdelivr\.net\//);
  assert.match(html, /"Apple SD Gothic Neo"/);
  assert.match(html, /<html lang="ko"/);
});
test('레이아웃 7종 계약: data-layout·aria-label·꼬리말·카운트업·막대', () => {
  const { html } = buildDeck(sample(), iso());
  const { slides } = splitSlides(html);
  assert.deepEqual(slides.map(s => s.attrs.match(/data-layout="([^"]+)"/)[1]), ['cover', 'toc', 'content', 'two-col', 'data', 'content', 'quote', 'content', 'closing']);
  assert.ok(slides.every(s => /aria-label="[^"]+"/.test(s.attrs)));
  assert.match(slides[4].inner, /class="v" data-count="62" data-suffix="%"/);
  assert.match(slides[4].inner, /class="bar" style="--v:100;--j:3"/);
  assert.match(slides[4].inner, /예시/);
  assert.match(slides[2].inner, /<div class="foot"><span>AI 도입 1년 회고<\/span><span data-page><\/span><\/div>/);
});
test('강도 standard: 불릿 4개 이상은 단계 공개, hero 모프는 인접 쌍에만', () => {
  const { html, info } = buildDeck(sample(), iso());
  const { slides } = splitSlides(html);
  assert.equal(info.steps, 4);
  assert.equal((slides[5].inner.match(/data-step/g) || []).length, 4);
  assert.equal((slides[2].inner.match(/data-step/g) || []).length, 0);
  // 1(cover)-2(toc) 인접, 7(quote)-9(closing) 사이에 content → quote·closing 은 모프 없음
  assert.match(slides[0].inner, /data-morph="hero"/); assert.match(slides[1].inner, /data-morph="hero"/);
  assert.ok(!/data-morph/.test(slides[6].inner)); assert.ok(!/data-morph/.test(slides[8].inner));
  assert.deepEqual(validateStatic(html).warnings.filter(w => /모프/.test(w)), []);
});
test('강도 calm: 모프·단계 공개 없음, dur ×0.8, L2 역할 모션 대체', () => {
  const { html, warnings } = buildDeck({ ...sample(), template: 'luxury-noir', intensity: 'calm' }, iso());
  const { slides } = splitSlides(html);
  assert.ok(slides.every(x => !/data-morph="/.test(x.inner) && !/ data-step/.test(x.inner)));
  assert.match(html, /--dur: 0\.96s;/);   // luxury-noir 1.2s × 0.8
  assert.match(html, /--stagger: 60ms;/);
  const v = validateStatic(html); assert.deepEqual(v.errors, []);
  void warnings;
});
test('강도 max: 전환 순환(data-transition), 불릿 3개 이상 단계 공개, 모든 히어로 도형 입장 모션', () => {
  const { html } = buildDeck({ ...sample(), intensity: 'max' }, iso());
  const { slides } = splitSlides(html);
  const tr = slides.map(s => (s.attrs.match(/data-transition="(\w+)"/) || [])[1] || null);
  assert.equal(tr[0], null); assert.deepEqual(new Set(tr.slice(1)), new Set(['slide', 'rise', 'zoom']));
  assert.ok((slides[2].inner.match(/data-step/g) || []).length === 3);
  assert.match(slides[1].inner, /hero-shape pos-toc" data-morph="hero" data-anim="deco"/);
  assert.match(html, /--stagger: 120ms;/);
  assert.deepEqual(validateStatic(html).errors, []);
});
test('PPTX 호환: L2 역할 모션·명시 모션을 L1 으로 대체하고 고위험 템플릿은 저위험 대안과 함께 경고', () => {
  const d = { ...sample(), template: 'neon-cyber', pptx: true, slide_overrides: { 3: { anim: { title: 'glitch' } } } };
  const { html, warnings } = buildDeck(d, iso());
  assert.ok(warnings.some(w => /PPTX 고위험 템플릿 'neon-cyber'.*저위험 대안: \S+/.test(w)), warnings.join('\n'));
  assert.ok(warnings.some(w => /'glitch'.*'fade'/.test(w)));
  const { slides } = splitSlides(html);
  assert.match(slides[2].inner, /class="title" data-anim="fade"/);
  assert.match(html, /data-pptx="1"/);
  assert.ok(!validateStatic(html).warnings.some(w => /L2/.test(w)));
});
test('vars 덮어쓰기·전환 지정·꼬리말 끄기', () => {
  const { html } = buildDeck({ ...sample(), vars: { '--accent': '#0a7cff' }, transition: 'zoom', footer: false }, iso());
  assert.match(html, /--accent: #0a7cff;/); assert.match(html, /--transition: zoom;/); assert.ok(!html.includes('class="foot"'));
});
test('checkSpec: 필수 필드·알 수 없는 값·한도', () => {
  assert.match(checkSpec({ slides: [] }).errors.join(), /template/);
  const e = checkSpec({ template: 'x', intensity: 'wild', slides: [
    { layout: 'hero' }, { layout: 'content', title: 'a' }, { layout: 'data', title: 'd', kpis: [1, 2, 3, 4, 5].map(v => ({ value: v, label: 'l' })) },
    { layout: 'cover', title: 't', anim: { title: 'spin' } }, { layout: 'custom', html: '<div>no</div>' }, { layout: 'two-col', title: 't', cols: [{ bullets: [] }] }] }).errors.join('\n');
  for (const re of [/intensity/, /layout 'hero'/, /bullets 가 필요/, /KPI 5개/, /'spin' 은 알 수 없는/, /custom.*section/, /cols 2개/]) assert.match(e, re);
  const w = checkSpec({ template: 'x', slides: [{ layout: 'content', title: '이 제목은 스물여덟 글자를 훌쩍 넘어가는 아주 긴 제목입니다 정말로', bullets: Array(7).fill('짧음') }] }).warnings.join('\n');
  assert.match(w, /제목/); assert.match(w, /불릿 7개/);
  assert.throws(() => buildDeck({ template: 'corporate-navy', slides: [{ layout: 'nope' }] }, iso()), e2 => e2.code === 3);
  assert.match(checkSpec({ template: 'x', vars: { '--a': 'red;} body{display:none' }, slides: [{ layout: 'quote', quote: 'q' }] }).errors.join(), /허용되지 않는/);
});
test('custom 슬라이드는 계약을 지키면 통과, <script>·인라인 animation 은 거부', () => {
  const ok = { ...sample(), slides: [...sample().slides.slice(0, 2), { layout: 'custom', html: '<section class="slide" data-layout="content" aria-label="자유"><h2 class="title" data-anim="title" style="--i:0">자유 슬라이드</h2></section>' }] };
  assert.deepEqual(validateStatic(buildDeck(ok, iso()).html).errors, []);
  assert.throws(() => buildDeck({ ...ok, slides: [{ layout: 'custom', html: '<section class="slide" data-layout="content"><script>x()</script></section>' }] }, iso()), /script/);
  assert.throws(() => buildDeck({ ...ok, slides: [{ layout: 'custom', html: '<section class="slide" data-layout="content"><p style="animation: spin 1s">x</p></section>' }] }, iso()), /animation/);
});
test('slug·덮어쓰기 방지(-2)', () => {
  assert.equal(slugify('2026년 4분기 경영 실적 보고!'), '2026년-4분기-경영-실적-보고');
  assert.equal(slugify('***'), 'deck');
  const root = tmp(); const a = uniqueDir(root, 'x'); fs.mkdirSync(a); fs.writeFileSync(path.join(a, 'f'), '1');
  assert.equal(path.basename(uniqueDir(root, 'x')), 'x-2');
  const f = path.join(root, 'deck.html'); fs.writeFileSync(f, ''); assert.equal(path.basename(uniqueFile(f)), 'deck-2.html');
});
test('이미지: 기본은 assets/ 로 복사, --embed-images 는 data URI', () => {
  const dir = tmp(); const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
  fs.writeFileSync(path.join(dir, 'logo.png'), png);
  const d = { ...sample(), slides: [{ layout: 'content', title: '로고', bullets: ['a'], image: { src: 'logo.png', alt: '로고' } }] };
  const { html } = buildDeck(d, iso());
  const out1 = tmp(); const r1 = processImages(html, { baseDir: dir, outDir: out1 });
  assert.match(r1.html, /src="assets\/logo\.png"/); assert.ok(fs.existsSync(path.join(out1, 'assets', 'logo.png')));
  const r2 = processImages(html, { baseDir: dir, outDir: tmp(), embed: true }); assert.match(r2.html, /src="data:image\/png;base64,/);
  assert.match(processImages('<img src="missing.png" alt="x">', { baseDir: dir, outDir: tmp() }).warnings[0], /없음/);
});
