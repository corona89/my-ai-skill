// 설치 스크립트: 임시 HOME 에서 link/copy/제거/남의 폴더 보호/--force 백업/dry-run
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { PPT, tmp } from './helpers.mjs';

const SH = path.join(PPT, 'install', 'install.sh');
const SRC = path.join(PPT, 'skills', 'ppt-html-make');
const bash = spawnSync('bash', ['--version']).status === 0 && process.platform !== 'win32';
const sh = (home, args, cwd = home) => spawnSync('bash', [SH, ...args], { cwd, encoding: 'utf8', env: { ...process.env, HOME: home } });
const pwsh = [process.env.PWSH, '/workspace/ppt-html-skills-work/tools/pwsh/pwsh', 'pwsh'].find(p => p && spawnSync(p, ['-NoProfile', '-Command', '$PSVersionTable.PSVersion.Major'], { encoding: 'utf8' }).status === 0);
const ps = (home, args) => spawnSync(pwsh, ['-NoProfile', '-File', path.join(PPT, 'install', 'install.ps1'), ...args], { encoding: 'utf8', env: { ...process.env, PPT_HTML_INSTALL_HOME: home } });

test('install.sh link: ~/.agents/skills + ~/.claude/skills 가 레포를 직접 가리키고 /ppt 커맨드 설치', { skip: !bash }, () => {
  const h = tmp(); const r = sh(h, []); assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const d of ['.agents/skills', '.claude/skills']) { const l = path.join(h, d, 'ppt-html-make'); assert.ok(fs.lstatSync(l).isSymbolicLink()); assert.equal(fs.realpathSync(l), fs.realpathSync(SRC)); }
  for (const d of ['.agents/skills', '.claude/skills']) { const l = path.join(h, d, 'ppt-html-templatize'); assert.ok(fs.lstatSync(l).isSymbolicLink(), 'templatize 도 설치'); assert.ok(fs.existsSync(path.join(l, 'SKILL.md'))); }
  assert.match(fs.readFileSync(path.join(h, '.config/opencode/commands/ppt-template.md'), 'utf8'), /ppt-html-templatize/);
  const cmd = fs.readFileSync(path.join(h, '.config/opencode/commands/ppt.md'), 'utf8'); assert.match(cmd, /\$ARGUMENTS/); assert.match(cmd, /installed-by: ppt-html-make/);
  assert.equal(sh(h, []).status, 0, '재실행은 멱등');
  const u = sh(h, ['--uninstall']); assert.equal(u.status, 0);
  assert.ok(!fs.existsSync(path.join(h, '.agents/skills/ppt-html-make')) && !fs.existsSync(path.join(h, '.config/opencode/commands/ppt.md')));
  assert.ok(!fs.existsSync(path.join(h, '.agents/skills/ppt-html-templatize')) && !fs.existsSync(path.join(h, '.config/opencode/commands/ppt-template.md')));
});
test('install.sh copy: 마커 파일, opencode·project 범위, AGENTS.md 스니펫', { skip: !bash }, () => {
  const h = tmp(); const proj = tmp();
  const r = sh(h, ['--mode', 'copy', '--scope', 'project', '--project-dir', proj, '--target', 'opencode,claude', '--opencode-agent', '--agents-md']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const c = path.join(proj, '.opencode/skills/ppt-html-make'); assert.ok(!fs.lstatSync(c).isSymbolicLink());
  assert.match(fs.readFileSync(path.join(c, '.installed-by'), 'utf8'), /version=0\.1\.0/);
  assert.ok(fs.existsSync(path.join(proj, '.claude/skills/ppt-html-make/SKILL.md')));
  assert.match(fs.readFileSync(path.join(proj, '.opencode/agents/ppt-reviewer.md'), 'utf8'), /mode: subagent/);
  assert.ok(fs.existsSync(path.join(proj, '.opencode/commands/ppt.md')));
  assert.match(fs.readFileSync(path.join(proj, 'AGENTS.md'), 'utf8'), /ppt-html-make/);
  sh(h, ['--mode', 'copy', '--scope', 'project', '--project-dir', proj, '--agents-md']);
  assert.equal((fs.readFileSync(path.join(proj, 'AGENTS.md'), 'utf8').match(/## 발표자료/g) || []).length <= 1, true, '스니펫 중복 추가 없음');
  assert.equal(sh(h, ['--scope', 'project', '--project-dir', proj, '--target', 'opencode,claude', '--opencode-agent', '--uninstall']).status, 0);
  assert.ok(!fs.existsSync(c) && !fs.existsSync(path.join(proj, '.opencode/agents/ppt-reviewer.md')));
});
test('install.sh: 남이 만든 폴더는 건드리지 않고, --force 면 .bak 으로 옮긴다(삭제 없음)', { skip: !bash }, () => {
  const h = tmp(); const foreign = path.join(h, '.agents/skills/ppt-html-make'); fs.mkdirSync(foreign, { recursive: true }); fs.writeFileSync(path.join(foreign, 'mine.txt'), 'keep');
  const r = sh(h, ['--target', 'agents']); assert.equal(r.status, 0); assert.match(r.stdout, /건너뜀/); assert.equal(fs.readFileSync(path.join(foreign, 'mine.txt'), 'utf8'), 'keep');
  assert.equal(sh(h, ['--target', 'agents', '--uninstall']).status, 0); assert.ok(fs.existsSync(path.join(foreign, 'mine.txt')), '제거도 남의 폴더는 유지');
  assert.equal(sh(h, ['--target', 'agents', '--force']).status, 0);
  const bak = fs.readdirSync(path.join(h, '.agents/skills')).find(n => n.startsWith('ppt-html-make.bak-')); assert.ok(bak);
  assert.equal(fs.readFileSync(path.join(h, '.agents/skills', bak, 'mine.txt'), 'utf8'), 'keep');
  assert.ok(fs.lstatSync(foreign).isSymbolicLink());
});
test('install.sh --dry-run 은 아무것도 만들지 않는다 · 잘못된 옵션은 3', { skip: !bash }, () => {
  const h = tmp(); const r = sh(h, ['--dry-run', '--opencode-agent']); assert.equal(r.status, 0); assert.match(r.stdout, /\[dry-run\]/);
  assert.deepEqual(fs.readdirSync(h), []); assert.equal(sh(h, ['--mode', 'hard']).status, 3);
});
test('install.ps1: 링크(실패 시 복사 폴백)·마커·제거', { skip: pwsh ? false : 'PowerShell 없음' }, () => {
  const h = tmp(); const r = ps(h, ['-Target', 'agents,claude']); assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const d of ['.agents/skills', '.claude/skills']) assert.ok(fs.existsSync(path.join(h, d, 'ppt-html-make', 'SKILL.md')), d);
  assert.ok(fs.existsSync(path.join(h, '.config/opencode/commands/ppt.md')));
  const c = ps(tmp(), ['-Mode', 'copy', '-Target', 'agents']); assert.equal(c.status, 0, c.stdout + c.stderr);
  const u = ps(h, ['-Uninstall', '-Target', 'agents,claude']); assert.equal(u.status, 0, u.stdout + u.stderr);
  assert.ok(!fs.existsSync(path.join(h, '.agents/skills/ppt-html-make')) && !fs.existsSync(path.join(h, '.claude/skills/ppt-html-make')));
});
