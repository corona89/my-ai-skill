#!/usr/bin/env node
// 정본 ppt_html/templates → 각 스킬 폴더의 슬림 번들(assets/templates) 생성 (기획서 §9.1, D-03 a)
// 사용: node ppt_html/tools/bundle.mjs            # 생성(쓰기)
//       node ppt_html/tools/bundle.mjs --check    # 동기화 검사만(어긋나면 종료코드 1)
// - 포함: _runtime(deck.css, deck.js) · index.json(v0.2 필드 추가) · <id>/{theme.css, template.json, preview.html, NOTICE}
// - 제외: PNG · _reports · _tools · gallery (용량)
// - 폰트 스택 접미사(§7.4: Apple SD Gothic Neo / Malgun Gothic / Noto Sans CJK KR …)를 CSS 에 적용. 정본은 수정하지 않는다.
// - 스킬 루트에 LICENSE 사본, THIRD_PARTY_NOTICES.md, references/templates.md(카탈로그)를 함께 만든다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyFontSuffix } from '../skills/ppt-html-make/scripts/lib/fonts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PPT = path.resolve(HERE, '..');
export const SRC = path.join(PPT, 'templates');
export const REPO = path.resolve(PPT, '..');
const SKILLS = ['ppt-html-make', 'ppt-html-templatize'];

// 추천 점수용 키워드(D-10 a: index.json v0.2 keywords). use/mood 단어는 자동 포함, 여기는 동의어 보강.
const KEYWORDS = {
  'corporate-navy': ['기업', '회사', '경영', '실적', '보고', '이사회', '분기', '재무', 'business', 'corporate', 'report', 'quarterly', 'board'],
  'pitch-sunrise': ['스타트업', '피치', '투자', 'IR', '데모데이', '사업계획', 'startup', 'pitch', 'investor', 'fundraising'],
  'dev-terminal': ['개발', '개발자', '기술', '코드', '엔지니어링', '컨퍼런스', '테크', 'developer', 'tech', 'code', 'engineering'],
  'minimal-mono': ['미니멀', '디자인', '원칙', '철학', '키노트', '심플', 'minimal', 'design', 'principles', 'simple'],
  'neon-cyber': ['게임', 'e스포츠', '해커톤', '네온', '사이버', '야간', 'game', 'esports', 'hackathon', 'neon', 'cyber'],
  'edu-pastel': ['교육', '수업', '어린이', '키즈', '학교', '초등', '학생', 'education', 'kids', 'class', 'school'],
  'editorial-magazine': ['브랜드', '매거진', '스토리', '문화', '잡지', '에디토리얼', 'brand', 'magazine', 'editorial', 'story'],
  'retro-pixel': ['레트로', '픽셀', '8비트', '게임', '동아리', 'retro', 'pixel', '8bit', 'arcade'],
  'glass-aurora': ['제품', '런칭', '출시', '앱', '쇼케이스', '글래스', 'product', 'launch', 'app', 'showcase'],
  'brutal-block': ['크리에이티브', '에이전시', '캠페인', '광고', '브루탈', 'creative', 'agency', 'campaign', 'bold'],
  'nordic-frost': ['컨설팅', '전략', '기획', '기획안', '리뷰', '제안', 'consulting', 'strategy', 'proposal', 'plan'],
  'solar-paper': ['학술', '연구', '논문', '세미나', '디펜스', '학회', 'academic', 'research', 'paper', 'thesis'],
  'data-slate': ['데이터', '지표', 'KPI', '대시보드', '분석', '월간', '통계', 'data', 'metrics', 'dashboard', 'analytics'],
  'stage-black': ['강연', '키노트', '무대', '연설', '컨퍼런스', '오프닝', 'keynote', 'talk', 'stage', 'speech'],
  'warm-seminar': ['워크숍', '세미나', '교육', '온보딩', '사내', '신입', 'workshop', 'seminar', 'onboarding', 'training'],
  'pastel-mocha': ['포트폴리오', '디자인', '스튜디오', '감성', 'portfolio', 'studio', 'creative'],
  'hanji-heritage': ['전통', '문화', '축제', '공공', '한지', '예술', '지역', 'heritage', 'traditional', 'festival', 'culture'],
  'eco-green': ['ESG', '환경', '지속가능', '친환경', '탄소', '캠페인', 'sustainability', 'environment', 'green', 'esg'],
  'care-teal': ['헬스케어', '의료', '병원', '공공기관', '접근성', '건강', 'healthcare', 'medical', 'accessibility', 'public'],
  'luxury-noir': ['프리미엄', '럭셔리', 'VIP', '갤러리', '고급', '명품', 'premium', 'luxury', 'gallery', 'vip'],
};

const read = (...p) => fs.readFileSync(path.join(...p));
const splitWords = s => String(s || '').split(/[·,/\s]+/).map(x => x.trim()).filter(Boolean);

/** 번들 내용을 { 상대경로(스킬 루트 기준): Buffer } 로 계산 */
export function computeBundle() {
  const files = {};
  const put = (rel, data) => { files[rel] = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8'); };
  const index = JSON.parse(read(SRC, 'index.json').toString('utf8'));

  put('assets/templates/_runtime/deck.css', applyFontSuffix(read(SRC, '_runtime', 'deck.css').toString('utf8')));
  put('assets/templates/_runtime/deck.js', read(SRC, '_runtime', 'deck.js'));

  const notices = [];
  for (const t of index.templates) {
    const d = path.join(SRC, t.id);
    const meta = JSON.parse(read(d, 'template.json').toString('utf8'));
    put(`assets/templates/${t.id}/theme.css`, applyFontSuffix(read(d, 'theme.css').toString('utf8')));
    put(`assets/templates/${t.id}/template.json`, read(d, 'template.json'));
    put(`assets/templates/${t.id}/preview.html`, read(d, 'preview.html'));
    const hasNotice = fs.existsSync(path.join(d, 'NOTICE'));
    if (hasNotice) { put(`assets/templates/${t.id}/NOTICE`, read(d, 'NOTICE')); notices.push([t.id, read(d, 'NOTICE').toString('utf8')]); }
    // index.json v0.2 필드(기획서 §9.3) — 소비자는 모르는 필드를 무시하므로 하위호환
    t.upstream_licenses = (meta.license && meta.license.upstream) || [];
    t.notice_required = t.kind === '차용';
    t.has_notice = hasNotice;
    t.status = 'final';
    t.origin_method = 'handwritten';
    t.keywords = [...new Set([...splitWords(t.use), ...splitWords(t.mood), ...(KEYWORDS[t.id] || [])])];
    delete t.screenshot;   // PNG 는 번들에서 제외
  }
  index.schema = 'ppt_html.templates/v0.2';
  index.bundled_from = 'ppt_html/templates (정본) — tools/bundle.mjs 가 생성, 직접 수정 금지';
  index.font_fallback = 'CSS 의 --font-* / font-family 스택 끝에 OS별 한글 시스템 폰트 접미사 적용(§7.4)';
  put('assets/templates/index.json', JSON.stringify(index, null, 2) + '\n');

  // 카탈로그 (references/templates.md)
  const rows = index.templates.map(t => `| \`${t.id}\` | ${t.name} | ${t.use} | ${t.mood} | ${t.kind} | ${t.transition} | ${t.pptx_risk} | ${t.fonts.join(', ')} |`);
  put('references/templates.md', [
    '# 템플릿 카탈로그 (생성물 — tools/bundle.mjs)', '',
    `템플릿 ${index.templates.length}종. **템플릿 id 는 이 표의 값만 유효**하다(다른 이름은 build 가 실패). 최신 목록은 \`node scripts/ppt-html.mjs templates --list\` 가 정본이다(사용자/프로젝트 템플릿 포함).`, '',
    '- PPTX 위험: 정적 분석 기준 low/mid/high. `pptx: true` 덱에서 high 템플릿을 고르면 경고하고 대안을 제시한다.',
    '- 구분: 자체(직접 제작) · 차용(MIT 출처의 값/코드 일부 사용, NOTICE 필수) · 참고(아이디어만 참고).', '',
    '| id | 이름 | 용도 | 분위기 | 구분 | 기본 전환 | PPTX 위험 | 폰트 |', '|---|---|---|---|---|---|---|---|', ...rows, '',
    '미리보기: `assets/templates/<id>/preview.html` (브라우저로 열기, `?export` 로 정지 나열).', ''].join('\n'));

  put('LICENSE', read(REPO, 'LICENSE'));
  put('THIRD_PARTY_NOTICES.md', [
    '# THIRD_PARTY_NOTICES (생성물 — tools/bundle.mjs)', '',
    '이 스킬의 코드·런타임·템플릿 자체 제작분은 MIT (LICENSE, Copyright (c) 2026 corona89).',
    '아래는 번들된 템플릿별 출처·라이선스 고지(각 `assets/templates/<id>/NOTICE` 와 같은 내용)다. 폰트는 CDN 링크로만 쓰고 재배포하지 않는다.', '',
    ...notices.flatMap(([id, n]) => [`## ${id}`, '', '```text', n.trimEnd(), '```', '']),
  ].join('\n'));
  return files;
}

// 스킬 ② 가 쓰는 스킬 ① 공용 모듈(정본: skills/ppt-html-make/scripts/lib) → skills/ppt-html-templatize/scripts/shared (§8.10, 자기완결성)
export const SHARED = ['util.mjs', 'fonts.mjs', 'templates.mjs', 'build.mjs', 'validate.mjs', 'cdp.mjs', 'render.mjs'];
export function computeShared() {
  const files = {}; const lib = path.join(PPT, 'skills', 'ppt-html-make', 'scripts', 'lib');
  for (const f of SHARED) files[`scripts/shared/${f}`] = Buffer.from('// 생성물 — tools/bundle.mjs 가 skills/ppt-html-make/scripts/lib/' + f + ' 에서 복사(직접 수정 금지)\n' + fs.readFileSync(path.join(lib, f), 'utf8'), 'utf8');
  return files;
}

function listFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, base, out); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

/** 스킬 폴더별로 쓰거나(check=false) 비교(check=true). 반환: 차이 목록 */
export function syncBundle({ check = false, skills } = {}) {
  const files = computeBundle();
  const diffs = [];
  const targets = (skills || SKILLS).filter(s => fs.existsSync(path.join(PPT, 'skills', s, 'SKILL.md')));
  for (const s of targets) {
    const root = path.join(PPT, 'skills', s);
    const own = s === 'ppt-html-templatize' ? { ...files, ...computeShared() } : files;
    if (s === 'ppt-html-templatize') for (const f of listFiles(path.join(root, 'scripts', 'shared')).map(f => 'scripts/shared/' + f)) if (!(f in own)) { diffs.push(`${s}: 남는 파일 ${f}`); if (!check) fs.rmSync(path.join(root, f)); }
    // assets/templates 아래에서 정본에 없는 파일(낡은 파일)도 차이로 본다
    const existing = listFiles(path.join(root, 'assets', 'templates')).map(f => 'assets/templates/' + f);
    for (const f of existing) if (!(f in own)) { diffs.push(`${s}: 남는 파일 ${f}`); if (!check) fs.rmSync(path.join(root, f)); }
    for (const [rel, buf] of Object.entries(own)) {
      const p = path.join(root, rel);
      const same = fs.existsSync(p) && fs.readFileSync(p).equals(buf);
      if (!same) { diffs.push(`${s}: ${fs.existsSync(p) ? '다름' : '없음'} ${rel}`); if (!check) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); } }
    }
  }
  return { targets, diffs, count: Object.keys(files).length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const r = syncBundle({ check });
  if (check) {
    if (r.diffs.length) { console.error('번들이 정본과 다릅니다(node ppt_html/tools/bundle.mjs 로 재생성):\n  ' + r.diffs.join('\n  ')); process.exit(1); }
    console.log(`check-sync OK — ${r.targets.join(', ')} (${r.count} files)`);
  } else console.log(`bundled ${r.count} files → ${r.targets.join(', ')} (${r.diffs.length} changed)`);
}
