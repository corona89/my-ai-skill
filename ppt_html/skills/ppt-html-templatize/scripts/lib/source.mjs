// 원본 파일의 정적 정보: 해시·라이선스 힌트·브랜드 토큰·로컬 CSS 목록. 원본 CSS/문구는 저장하지 않고 판단에만 쓴다(§8.9).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const LICENSES = [['MIT', /\bMIT\b(?: License)?|Permission is hereby granted, free of charge/], ['Apache-2.0', /Apache License,? Version 2\.0|\bApache-2\.0\b/], ['CC0-1.0', /\bCC0\b|Creative Commons Zero/],
  ['BSD', /\bBSD(?:-[23]-Clause)?\b/], ['OFL-1.1', /SIL Open Font License/], ['CC-BY', /\bCC[- ]BY\b/], ['all-rights-reserved', /all rights reserved/i], ['proprietary', /\b(confidential|proprietary|사내 ?한정|대외비)\b/i]];
export const PERMISSIVE = ['MIT', 'Apache-2.0', 'CC0-1.0', 'BSD'];

/** HTML 이 참조하는 로컬 CSS/JS (원격은 읽지 않음) */
export function localAssets(file, html) {
  const dir = path.dirname(file); const out = [];
  for (const m of html.matchAll(/<(?:link[^>]+href|script[^>]+src)=["']([^"']+)["']/gi)) {
    const u = m[1]; if (/^(https?:|data:|\/\/)/i.test(u)) continue;
    const p = path.resolve(dir, decodeURI(u.split(/[?#]/)[0])); if (fs.existsSync(p) && fs.statSync(p).isFile()) out.push(p);
  }
  return [...new Set(out)];
}
/** 라이선스 힌트: HTML/로컬 CSS 의 주석 + 입력 폴더와 상위 3단계의 LICENSE 파일 */
export function licenseHints(file) {
  const html = fs.readFileSync(file, 'utf8'); const found = []; const add = (id, where, copyright) => found.push({ id, where, copyright: copyright || null });
  const scan = (text, where) => { const comments = [...text.matchAll(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g)].map(m => m[0]).join('\n').slice(0, 200000);
    for (const [id, re] of LICENSES) if (re.test(comments)) add(id, where, (comments.match(/Copyright[^\n*]{3,120}/i) || [])[0]?.replace(/\s*(-->|\*\/).*$/, '').trim()); };
  scan(html, 'html-comment');
  for (const a of localAssets(file, html).filter(p => /\.css$/i.test(p)).slice(0, 20)) scan(fs.readFileSync(a, 'utf8'), 'css-comment:' + path.basename(a));
  let dir = path.dirname(path.resolve(file));
  for (let i = 0; i < 4 && dir; i++) {
    for (const n of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING']) { const p = path.join(dir, n); if (!fs.existsSync(p)) continue; const t = fs.readFileSync(p, 'utf8').slice(0, 20000);
      for (const [id, re] of LICENSES) if (re.test(t)) add(id, `license-file(${i === 0 ? '.' : '../'.repeat(i)}${n})`, (t.match(/Copyright[^\n]{3,160}/i) || [])[0]?.trim()); }
    const up = path.dirname(dir); if (up === dir) break; dir = up;
  }
  const ids = [...new Set(found.map(f => f.id))];
  const restricted = ids.some(i => ['all-rights-reserved', 'proprietary'].includes(i));
  const permissive = ids.filter(i => PERMISSIVE.includes(i));
  const fromFile = found.find(f => f.where.startsWith('license-file') && PERMISSIVE.includes(f.id));
  return { detected: ids, permissive: !restricted && permissive.length ? (fromFile ? fromFile.id : permissive[0]) : null, restricted, copyright: (fromFile || found.find(f => f.copyright))?.copyright || null, evidence: found.map(f => `${f.id} @ ${f.where}`) };
}
const STOP = new Set(['the', 'and', 'for', 'with', 'html', 'presentation', 'presentations', 'slides', 'slide', 'deck', 'demo', 'template', 'theme', 'framework', 'www', 'com', 'net', 'org', 'io', 'co', 'kr', 'github', 'http', 'https', 'index', 'example', 'localhost',
  '발표', '자료', '슬라이드', '템플릿', '데모', '예시', '회고', '보고', '소개']);
/** 브랜드 토큰(§8.9-3): <title>·generator·반복 꼬리말·도메인에서 뽑은 단어. id/name/use/mood 에 들어가면 생성 실패 */
export function brandTokens(html, repeatedTexts = []) {
  const toks = new Set();
  const addWords = s => { for (const w of String(s || '').toLowerCase().split(/[^\p{L}\p{N}]+/u)) { if (!w || STOP.has(w) || /^\d+$/.test(w)) continue; if (/^[a-z0-9]+$/.test(w) ? w.length >= 3 : w.length >= 2) toks.add(w); } };
  const title = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1]; addWords(title);
  const gen = (html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)/i) || [])[1]; if (gen && !/^ppt-html/i.test(gen)) addWords(gen);   // 우리 런타임 표식은 브랜드가 아님
  for (const m of html.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) addWords(m[1].replace(/^www\./, '').split('.').slice(0, -1).join(' '));
  for (const m of html.matchAll(/[\w.+-]+@([\w-]+)\.[\w.]+/g)) addWords(m[1]);
  for (const t of repeatedTexts) addWords(t);
  for (const g of ['cdn', 'jsdelivr', 'googleapis', 'gstatic', 'unpkg', 'cdnjs', 'cloudflare', 'fonts']) toks.delete(g);
  return [...toks].slice(0, 200);
}
export function brandViolations(fields, tokens) {
  const v = [];
  for (const [k, val] of Object.entries(fields)) { const words = String(val || '').toLowerCase().split(/[^\p{L}\p{N}]+/u); for (const t of tokens) if (words.includes(t) || (t.length >= 4 && String(val || '').toLowerCase().includes(t))) v.push(`${k} 에 원본 브랜드 토큰 '${t}'`); }
  return [...new Set(v)];
}
/** 20자 이상 연속 일치(§8.9-1 검증): 출력 텍스트와 원본(HTML + 로컬 CSS) 공백 정규화 후 비교 */
export function longestOverlap(outputs, sources, n = 20, common = []) {
  const norm = s => s.replace(/\s+/g, ' ');
  const set = new Set(); for (const s of sources) { const t = norm(s); for (let i = 0; i + n <= t.length; i++) set.add(t.slice(i, i + n)); }
  // 우리 런타임·내장 템플릿에도 있는 구간(예: 'text-transform: uppercase')은 일반 CSS 문법이지 원본 복사가 아님
  for (const s of common) { const t = norm(s); for (let i = 0; i + n <= t.length; i++) set.delete(t.slice(i, i + n)); }
  const hits = [];
  for (const [name, o] of Object.entries(outputs)) { const t = norm(o); for (let i = 0; i + n <= t.length; i++) { const sub = t.slice(i, i + n); if (/^[\s\d.,:;#%()a-f-]*$/i.test(sub)) continue; if (set.has(sub)) { hits.push({ file: name, text: sub }); i += n; } } }
  return hits;
}
