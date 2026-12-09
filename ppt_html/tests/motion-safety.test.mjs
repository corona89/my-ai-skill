// 키프레임 정적 분석: 20종 정의 존재, 시작 상태, 점멸(투명도 반전) 횟수 — WCAG 2.3.1 "초당 3회" 기준 (기획서 §6.4, §10.4)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SKILL } from './helpers.mjs';
import { ANIM_NAMES } from '../skills/ppt-html-make/scripts/lib/util.mjs';

const css = fs.readFileSync(path.join(SKILL, 'assets/templates/_runtime/deck.css'), 'utf8');
function keyframes(name) {
  const i = css.indexOf(`@keyframes ${name} {`); if (i < 0) return null;
  let depth = 0, j = css.indexOf('{', i);
  for (let k = j; k < css.length; k++) { if (css[k] === '{') depth++; else if (css[k] === '}' && --depth === 0) return css.slice(j + 1, k); }
  return null;
}
function steps(body) {   // [{ at, opacity }]
  const out = []; for (const m of body.matchAll(/(from|to|[\d.]+%)\s*\{([^}]*)\}/g)) {
    const at = m[1] === 'from' ? 0 : m[1] === 'to' ? 100 : parseFloat(m[1]);
    const o = m[2].match(/opacity:\s*([\d.]+)/); out.push({ at, opacity: o ? +o[1] : null, props: m[2] });
  } return out.sort((a, b) => a.at - b.at);
}
test('명시 애니메이션 20종 모두 키프레임이 정의되어 있다', () => { for (const n of ANIM_NAMES) assert.ok(keyframes(`k-${n}`), n); });
test('모든 입장 키프레임은 보이지 않거나 잘린 상태에서 시작한다', () => {
  for (const n of ANIM_NAMES) { const s = steps(keyframes(`k-${n}`)); const first = s[0];
    assert.ok(first.at === 0 && (first.opacity === 0 || /clip-path|scale[XY]?\(0\)|scaleX\(0\)|scaleY\(0\)/.test(first.props)), n); }
});
test('점멸 안전: 투명도 반전(올라갔다 내려감)이 없고, 0.8s 기준 초당 3회 이하', () => {
  for (const n of ANIM_NAMES) {
    const ops = steps(keyframes(`k-${n}`)).map(s => s.opacity).filter(v => v != null);
    let flips = 0; for (let k = 2; k < ops.length; k++) if ((ops[k] - ops[k - 1]) * (ops[k - 1] - ops[k - 2]) < 0) flips++;
    assert.ok(flips / 0.8 <= 3, `${n} flips=${flips}`);
    assert.equal(flips, 0, `${n} 은 투명도가 한 방향으로만 바뀐다`);
  }
});
test('glitch 는 이동·기울기만 흔들고 밝기 점멸이 없다', () => {
  const s = steps(keyframes('k-glitch')); assert.deepEqual(s.map(x => x.opacity).filter(v => v != null), [0, 1]);
  assert.ok(!/filter|brightness|invert/.test(keyframes('k-glitch')));
});
test('reduced-motion·정지·인쇄 규칙이 런타임에 있다', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?k-fade \.15s/);
  assert.match(css, /html\.export \[data-anim\] \{ animation: none !important; \}/);
  assert.match(css, /@page \{ size: 1920px 1080px/);
});
