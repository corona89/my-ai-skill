// 정적 검증기의 부정 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDeck } from '../skills/ppt-html-make/scripts/lib/build.mjs';
import { validateStatic } from '../skills/ppt-html-make/scripts/lib/validate.mjs';
import { sample, tmp } from './helpers.mjs';

const base = () => buildDeck(sample(), { cwd: tmp(), home: tmp(), env: {} }).html;
const mut = (f) => validateStatic(f(base()));
test('기본 샘플은 오류·경고 0', () => { const v = validateStatic(base()); assert.deepEqual(v.errors, []); assert.deepEqual(v.warnings, []); });
test('data-anim 오타를 잡는다', () => assert.match(mut(h => h.replace('<h1 class="title hero" data-anim="title"', '<h1 class="title hero" data-anim="titel"')).errors.join(), /알 수 없는 data-anim 'titel'/));
test('잘못된 data-layout 을 잡는다', () => assert.match(mut(h => h.replace('data-layout="toc"', 'data-layout="agenda"')).errors.join(), /data-layout 'agenda'/));
test('외부 스크립트를 금지한다', () => assert.match(mut(h => h.replace('</body>', '<script src="https://evil.example/x.js"></script></body>')).errors.join(), /외부 스크립트/));
test('짝 없는 모프를 경고한다', () => assert.match(mut(h => h.replace('<div class="hero-shape pos-quote"', '<div class="hero-shape pos-quote" data-morph="lonely"')).warnings.join(), /lonely.*짝이 없/));
test('숫자가 아닌 data-count 를 잡는다', () => assert.match(mut(h => h.replace('data-count="62"', 'data-count="육십이"')).errors.join(), /data-count/));
test('인라인 animation 스타일을 잡는다', () => assert.match(mut(h => h.replace('style="--i:0">숫자로', 'style="animation: x 1s">숫자로')).errors.join(), /인라인 animation/));
test('슬라이드 안 텍스트 의사요소를 잡는다', () => assert.match(mut(h => h.replace('<h2 class="title" data-anim="title" style="--i:0">도입 전과 후', '<style>.x::before{content:"장식"}</style><h2 class="title" data-anim="title" style="--i:0">도입 전과 후')).errors.join(), /의사요소/));
test('모션 상한: 입장 시간 초과와 요소 수 초과를 경고', () => {
  const many = Array.from({ length: 40 }, (_, i) => `<li data-anim="body" style="--i:${i + 1}">x</li>`).join('');
  const v = mut(h => h.replace('<ul class="bullets">', '<ul class="bullets">' + many));
  assert.match(v.warnings.join(), /총 입장 시간/); assert.match(v.warnings.join(), /동시 입장 요소/);
});
test('PPTX 덱에서 L2 명시 이름은 경고', () => assert.match(mut(h => h.replace('data-pptx="0"', 'data-pptx="1"').replace('<h1 class="title hero" data-anim="title"', '<h1 class="title hero" data-anim="glitch"')).warnings.join(), /L2/));
test('stage·런타임 누락은 오류', () => { const v = validateStatic('<html><body><p>x</p></body></html>'); assert.ok(v.errors.some(e => /stage/.test(e))); assert.ok(v.errors.some(e => /deck\.js/.test(e))); });
