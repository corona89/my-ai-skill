#!/usr/bin/env node
// L0 구조 검사 (기획서 §10.1): Agent Skills 표준 frontmatter, 이름=폴더명, 길이 한도, 상대 링크 실재, references 1단계.
// 사용: node ppt_html/tools/lint-skill.mjs [스킬 폴더 ...]  (기본: ppt_html/skills/* 중 SKILL.md 가 있는 폴더)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STD = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);

/** 아주 작은 YAML frontmatter 파서(이 스킬들이 쓰는 형태: 스칼라, >- 접힘, metadata 1단계 맵) */
export function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return null;
  const lines = m[1].split(/\r?\n/), fm = {};
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; const km = l.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!km) continue;
    const [, k, v] = km;
    if (v === '>-' || v === '>' || v === '|' || v === '|-') {
      const buf = []; while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) buf.push(lines[++i].trim());
      fm[k] = v.startsWith('>') ? buf.join(' ') : buf.join('\n');
    } else if (v === '') {
      const map = {}; while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) { const mm = lines[++i].trim().match(/^([^:]+):\s*(.*)$/); if (mm) map[mm[1].trim()] = mm[2].replace(/^"(.*)"$/, '$1'); }
      fm[k] = map;
    } else fm[k] = v.replace(/^"(.*)"$/, '$1');
  }
  return { fm, body: text.slice(m[0].length) };
}

export function lintSkill(dir) {
  const errors = [], warnings = [];
  const f = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(f)) return { dir, errors: ['SKILL.md 없음'], warnings };
  const text = fs.readFileSync(f, 'utf8');
  const p = parseFrontmatter(text);
  if (!p) return { dir, errors: ['frontmatter 없음'], warnings };
  const { fm, body } = p; const name = path.basename(dir);
  for (const k of Object.keys(fm)) if (!STD.has(k)) errors.push(`표준 외 frontmatter 필드: ${k}`);
  if (!fm.name) errors.push('name 없음');
  else {
    if (fm.name !== name) errors.push(`name(${fm.name}) ≠ 폴더명(${name})`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fm.name) || fm.name.length > 64) errors.push('name 규칙 위반(소문자·숫자·하이픈 1~64자, 연속/앞뒤 하이픈 금지)');
  }
  const d = fm.description || '';
  if (!d) errors.push('description 없음');
  if (d.length > 1024) errors.push(`description ${d.length}자 > 1024`);
  if (/[<>]/.test(d)) warnings.push('description 에 꺾쇠(< >) — Claude Code 는 이스케이프해 표시');
  if (!/presentation|slide|발표|슬라이드|PPT|템플릿|template/i.test(d.slice(0, 300))) warnings.push('description 앞 300자에 핵심 트리거 단어가 없음');
  if (fm.compatibility && fm.compatibility.length > 500) errors.push(`compatibility ${fm.compatibility.length}자 > 500`);
  if (fm.metadata && typeof fm.metadata === 'object') for (const [k, v] of Object.entries(fm.metadata)) if (typeof v !== 'string') errors.push(`metadata.${k} 는 문자열이어야 함`);
  const lines = text.split('\n').length; if (lines > 500) errors.push(`SKILL.md ${lines}줄 > 500`);
  const approxTokens = Math.round(body.length / 2.2); if (approxTokens > 5000) warnings.push(`본문 약 ${approxTokens} 토큰(추정) > 5000`);
  // 상대 경로 참조 실재(백틱 안의 references/ scripts/ assets/ 경로)
  for (const m of body.matchAll(/`((?:references|scripts|assets)\/[^`\s*<>]+)`/g)) {
    const rel = m[1].replace(/[),.;:]+$/, '');
    if (rel.includes('…') || rel.includes('<')) continue;
    if (!fs.existsSync(path.join(dir, rel))) errors.push(`참조 파일 없음: ${rel}`);
  }
  // references 는 1단계 깊이
  const refDir = path.join(dir, 'references');
  if (fs.existsSync(refDir)) for (const e of fs.readdirSync(refDir, { withFileTypes: true })) if (e.isDirectory()) errors.push(`references/ 하위 폴더 금지(1단계): ${e.name}`);
  return { dir, name: fm.name, lines, description_chars: d.length, errors, warnings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills');
  const dirs = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(root).map(n => path.join(root, n)).filter(d => fs.existsSync(path.join(d, 'SKILL.md')));
  let bad = 0;
  for (const d of dirs) { const r = lintSkill(d); bad += r.errors.length; console.log(JSON.stringify(r, null, 2)); }
  process.exit(bad ? 1 : 0);
}
