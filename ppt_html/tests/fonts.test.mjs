import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { withKoreanFallback, applyFontSuffix, splitFamilies } from '../skills/ppt-html-make/scripts/lib/fonts.mjs';
import { SKILL } from './helpers.mjs';

test('산세리프 스택에 mac/Windows/Linux 한글 폰트가 붙고 generic 은 맨 끝', () => {
  const v = withKoreanFallback('"Pretendard Variable", "Malgun Gothic", sans-serif');
  const f = splitFamilies(v);
  assert.equal(f.at(-1), 'sans-serif');
  for (const n of ['"Apple SD Gothic Neo"', '"Malgun Gothic"', '"Noto Sans CJK KR"', '"Noto Sans KR"']) assert.ok(f.includes(n), n);
  assert.equal(f.filter(x => x === '"Malgun Gothic"').length, 1, '중복 없음');
});
test('세리프·고정폭은 각자의 접미사', () => {
  assert.match(withKoreanFallback('"Noto Serif KR", "Batang", serif'), /"AppleMyungjo".*"Noto Serif CJK KR".*serif$/);
  assert.match(withKoreanFallback('"JetBrains Mono", monospace', '--font-mono'), /"D2Coding".*monospace$/);
});
test('var() 참조·inherit 은 건드리지 않고, 두 번 적용해도 같다(멱등)', () => {
  assert.equal(withKoreanFallback('var(--font-body)'), 'var(--font-body)');
  assert.equal(withKoreanFallback('inherit'), 'inherit');
  const css = ':root{--font-body: "SUIT Variable", sans-serif;} .x{font-family: "Orbitron", sans-serif}';
  assert.equal(applyFontSuffix(applyFontSuffix(css)), applyFontSuffix(css));
});
test('번들된 모든 theme.css·deck.css 의 폰트 스택에 Apple SD Gothic Neo / Noto Sans CJK KR(또는 세리프·고정폭 대응)이 있다', () => {
  const dir = path.join(SKILL, 'assets/templates');
  const files = [path.join(dir, '_runtime/deck.css'), ...fs.readdirSync(dir).filter(d => fs.existsSync(path.join(dir, d, 'theme.css'))).map(d => path.join(dir, d, 'theme.css'))];
  assert.equal(files.length, 21);
  for (const f of files) {
    const css = fs.readFileSync(f, 'utf8');
    for (const m of css.matchAll(/(?:--font-(?:display|body|mono)|(?<![\w-])font-family)\s*:\s*([^;}]+)/g)) {
      if (/var\(/.test(m[1])) continue;
      assert.ok(/Apple SD Gothic Neo|AppleMyungjo|D2Coding/.test(m[1]) && /Noto (Sans|Serif)( Mono)? CJK KR/.test(m[1]), `${path.basename(path.dirname(f))}: ${m[1]}`);
    }
  }
});
