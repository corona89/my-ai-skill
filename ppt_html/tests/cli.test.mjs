// CLI 종료 코드 계약: 0 성공 · 1 검증 실패 · 2 의존성 없음 · 3 입력 오류
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { cli, sample, tmp, writeDeck } from './helpers.mjs';

const env = (home = tmp()) => ({ env: { ...process.env, HOME: home, USERPROFILE: home, PPT_HTML_TEMPLATES: '' } });
test('--help 0, 모르는 명령 3', () => { assert.equal(cli(['--help']).code, 0); const r = cli(['bogus']); assert.equal(r.code, 3); assert.equal(r.json.ok, false); });
test('init: ./ppt-out/<slug>/deck.json 생성, 같은 제목 재실행은 -2 폴더(덮어쓰지 않음)', () => {
  const cwd = tmp();
  const a = cli(['init', '4분기 실적 보고', '--template', 'corporate-navy'], { cwd, ...env() });
  assert.equal(a.code, 0); assert.equal(a.json.dir, path.join(fs.realpathSync(cwd), 'ppt-out', '4분기-실적-보고'));
  const d = JSON.parse(fs.readFileSync(a.json.deck_json, 'utf8')); assert.equal(d.template, 'corporate-navy'); assert.equal(d.title, '4분기 실적 보고');
  const b = cli(['init', '4분기 실적 보고'], { cwd, ...env() }); assert.match(b.json.dir, /4분기-실적-보고-2$/);
  assert.equal(cli(['init', '제목', '--template', 'no-such'], { cwd, ...env() }).code, 3);
});
test('build: 기본 출력 deck.html, 재실행은 deck-2.html, --force 는 덮어쓰기, -o 지정', () => {
  const dir = tmp(); const f = writeDeck(dir, sample());
  const a = cli(['build', f], env()); assert.equal(a.code, 0, a.stdout + a.stderr); assert.equal(a.json.out, path.join(dir, 'deck.html')); assert.equal(a.json.validate_static.ok, true);
  assert.equal(cli(['build', f], env()).json.out, path.join(dir, 'deck-2.html'));
  assert.equal(cli(['build', f, '--force'], env()).json.out, path.join(dir, 'deck.html'));
  assert.equal(cli(['build', f, '-o', path.join(dir, 'x.html')], env()).json.out, path.join(dir, 'x.html'));
});
test('build: 입력 오류는 3(파일 없음·JSON 깨짐·스키마 위반), --check-spec 은 파일을 쓰지 않음', () => {
  const dir = tmp();
  assert.equal(cli(['build', path.join(dir, 'none.json')], env()).code, 3);
  fs.writeFileSync(path.join(dir, 'bad.json'), '{ nope'); assert.equal(cli(['build', path.join(dir, 'bad.json')], env()).code, 3);
  const bad = writeDeck(dir, { template: 'corporate-navy', slides: [{ layout: 'hero' }] }, 'schema.json');
  const r = cli(['build', bad], env()); assert.equal(r.code, 3); assert.match(r.stdout, /hero/);
  const ok = writeDeck(dir, sample(), 'ok.json'); const c = cli(['build', ok, '--check-spec'], env());
  assert.equal(c.code, 0); assert.ok(!fs.existsSync(path.join(dir, 'ok.html')) && !fs.existsSync(path.join(dir, 'deck.html')));
});
test('validate: 정상 0, 깨진 덱 1, 없는 파일 3', () => {
  const dir = tmp(); const f = writeDeck(dir, sample()); cli(['build', f], env());
  const html = path.join(dir, 'deck.html');
  assert.equal(cli(['validate', html], env()).code, 0);
  fs.writeFileSync(path.join(dir, 'broken.html'), fs.readFileSync(html, 'utf8').replace('<h1 class="title hero" data-anim="title"', '<h1 class="title hero" data-anim="wobble"'));
  const v = cli(['validate', path.join(dir, 'broken.html'), '--report', path.join(dir, 'r.json')], env());
  assert.equal(v.code, 1); assert.match(v.stdout, /wobble/); assert.ok(fs.existsSync(path.join(dir, 'r.json')));
  assert.equal(cli(['validate', path.join(dir, 'none.html')], env()).code, 3);
});
test('templates: list 20, show, recommend, 모르는 id 3', () => {
  assert.equal(cli(['templates', '--list'], env()).json.count, 20);
  assert.equal(cli(['templates', '--show', 'hanji-heritage'], env()).json.id, 'hanji-heritage');
  assert.equal(cli(['templates', '--recommend', '분기 실적 이사회 보고'], env()).json.candidates.length, 3);
  assert.equal(cli(['templates', '--show', 'nope'], env()).code, 3);
});
test('--templates-dir 로 추가한 템플릿을 쓸 수 있다', () => {
  const td = tmp(); fs.mkdirSync(path.join(td, 'my-style'));
  fs.writeFileSync(path.join(td, 'index.json'), JSON.stringify({ templates: [{ id: 'my-style', name: '내 스타일', use: '사내 보고', path: 'my-style/', pptx_risk: 'low' }] }));
  fs.copyFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'skills', 'ppt-html-make', 'assets', 'templates', 'minimal-mono', 'theme.css'), path.join(td, 'my-style', 'theme.css'));
  const dir = tmp(); const f = writeDeck(dir, { ...sample(), template: 'my-style' });
  const r = cli(['build', f, '--templates-dir', td], env()); assert.equal(r.code, 0, r.stdout); assert.equal(r.json.template_source, 'option');
});
test('doctor --no-network: JSON, 스킬 루트·Node 상태', () => { const r = cli(['doctor', '--no-network'], env()); assert.equal(r.code, 0); assert.equal(r.json.node.ok, true); assert.equal(r.json.skill, 'ppt-html-make'); });
test('Chrome 이 없으면 render 검증은 2(건너뜀)', () => {
  const dir = tmp(); const f = writeDeck(dir, sample()); cli(['build', f], env());
  const r = cli(['validate', path.join(dir, 'deck.html'), '--level', 'render'], { env: { ...env().env, CHROME_PATH: path.join(dir, 'no-chrome'), PATH: '/nonexistent' } });
  assert.equal(r.code, 2, r.stdout);
});
