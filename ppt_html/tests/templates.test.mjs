import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadTemplates, getTemplate, recommend, templateSources } from '../skills/ppt-html-make/scripts/lib/templates.mjs';
import { tmp } from './helpers.mjs';

const iso = () => ({ cwd: tmp(), home: tmp(), env: {} });   // 사용자/프로젝트 템플릿 영향 제거
test('번들 템플릿 20종을 읽는다', () => { const { templates, warnings } = loadTemplates(iso()); assert.equal(templates.length, 20); assert.deepEqual(warnings, []); });
test('show: theme/meta 를 읽고, 모르는 id 는 가까운 후보 3개와 함께 입력 오류', () => {
  const t = getTemplate('corporate-navy', iso()); assert.match(t.theme, /--accent/); assert.equal(t.meta.id, 'corporate-navy');
  assert.throws(() => getTemplate('corporate-nav', iso()), e => e.code === 3 && /corporate-navy/.test(e.message));
});
test('recommend: 용도 키워드로 후보 3개, --pptx 면 고위험 감점', () => {
  assert.equal(recommend('분기 실적 이사회 보고', iso()).candidates[0].id, 'corporate-navy');
  assert.equal(recommend('스타트업 투자 피치덱', iso()).candidates[0].id, 'pitch-sunrise');
  assert.equal(recommend('개발자 컨퍼런스 기술 발표', iso()).candidates[0].id, 'dev-terminal');
  const p = recommend('스타트업 투자 피치덱', { pptx: true, ...iso() });
  const sc = (r) => r.candidates.find(c => c.id === 'pitch-sunrise').score;
  assert.equal(sc(p), sc(recommend('스타트업 투자 피치덱', iso())) - 3);
  assert.ok(p.candidates.some(c => c.pptx_risk === 'low'));
  const none = recommend('zzz qqq', iso()); assert.equal(none.matched_any, false); assert.equal(none.candidates.length, 3);
});
test('템플릿 해석 순서: 프로젝트 .ppt-html/templates 가 번들보다 우선, 중복 id 는 경고', () => {
  const o = iso(); const d = path.join(o.cwd, '.ppt-html', 'templates');
  fs.mkdirSync(path.join(d, 'corporate-navy'), { recursive: true });
  fs.writeFileSync(path.join(d, 'index.json'), JSON.stringify({ templates: [{ id: 'corporate-navy', name: '덮어쓴 네이비', path: 'corporate-navy/' }, { id: 'my-style', name: '내 스타일', use: '사내 보고', path: 'my-style/' }] }));
  fs.writeFileSync(path.join(d, 'corporate-navy', 'theme.css'), ':root{--accent:#ff0000}');
  const { templates, warnings } = loadTemplates(o);
  assert.equal(templates.find(t => t.id === 'corporate-navy').source, 'project');
  assert.equal(templates.length, 21);
  assert.equal(templateSources(o)[0].kind, 'project');
  assert.equal(warnings.length, 1); assert.match(warnings[0], /중복 템플릿 id 'corporate-navy'/);
  assert.match(getTemplate('corporate-navy', o).theme, /#ff0000/);
});
