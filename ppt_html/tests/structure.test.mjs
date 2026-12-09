// L0 구조 + 번들 동기화
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lintSkill, parseFrontmatter } from '../tools/lint-skill.mjs';
import { syncBundle } from '../tools/bundle.mjs';
import { SKILL, PPT } from './helpers.mjs';

test('SKILL.md 가 Agent Skills 표준 L0 를 통과한다', () => {
  const r = lintSkill(SKILL);
  assert.deepEqual(r.errors, []);
  assert.equal(r.name, 'ppt-html-make');
  assert.ok(r.lines <= 500);
});
test('frontmatter: 표준 필드만, license=MIT(레포 LICENSE 와 일치), OpenCode 2.x 명시', () => {
  const { fm } = parseFrontmatter(fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8'));
  assert.equal(fm.license, 'MIT');
  assert.match(fs.readFileSync(path.join(PPT, '..', 'LICENSE'), 'utf8'), /^MIT License/);
  assert.match(fm.compatibility, /OpenCode 2\.x/);
  assert.equal(fm.metadata.version, '0.1.0');
  assert.ok(!/[<>]/.test(fm.description), 'description 에 꺾쇠 없음');
});
test('번들이 정본과 동기화되어 있다(check-sync)', () => {
  const r = syncBundle({ check: true });
  assert.deepEqual(r.diffs, []);
  assert.ok(r.targets.includes('ppt-html-make'));
});
test('번들: 차용 템플릿 NOTICE 포함, LICENSE·THIRD_PARTY_NOTICES 동봉, PNG 제외', () => {
  const idx = JSON.parse(fs.readFileSync(path.join(SKILL, 'assets/templates/index.json'), 'utf8'));
  assert.equal(idx.templates.length, 20);
  for (const t of idx.templates.filter(t => t.kind === '차용')) assert.ok(fs.existsSync(path.join(SKILL, 'assets/templates', t.id, 'NOTICE')), t.id);
  assert.ok(fs.existsSync(path.join(SKILL, 'LICENSE')));
  assert.match(fs.readFileSync(path.join(SKILL, 'THIRD_PARTY_NOTICES.md'), 'utf8'), /Permission is hereby granted/);
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  assert.equal(walk(path.join(SKILL, 'assets')).filter(f => f.endsWith('.png')).length, 0);
  assert.equal(idx.schema, 'ppt_html.templates/v0.2');
  assert.ok(idx.templates.every(t => Array.isArray(t.keywords) && 'notice_required' in t && 'upstream_licenses' in t));
});
test('낡은 "레포 라이선스 미지정" 문구가 템플릿 메타에 남아 있지 않다', () => {
  for (const id of fs.readdirSync(path.join(PPT, 'templates'))) {
    const f = path.join(PPT, 'templates', id, 'template.json');
    if (fs.existsSync(f)) assert.ok(!fs.readFileSync(f, 'utf8').includes('라이선스 미지정'), id);
  }
});
test('스킬 폴더에 비밀값처럼 보이는 문자열이 없다', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(SKILL)) { const s = fs.readFileSync(f, 'utf8'); assert.ok(!/(ghp_|github_pat_|sk-[A-Za-z0-9]{20}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(s), f); }
});
