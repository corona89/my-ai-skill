// 생성물 — tools/bundle.mjs 가 skills/ppt-html-make/scripts/lib/templates.mjs 에서 복사(직접 수정 금지)
// 템플릿 인덱스 병합·조회·추천 (기획서 §9.2, §5.2 W2)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BUNDLED_TEMPLATES, exists, readJSON, levenshtein, InputError } from './util.mjs';

/** 해석 순서: --templates-dir → PPT_HTML_TEMPLATES → ./.ppt-html/templates → ~/.ppt-html/templates → 번들 */
export function templateSources({ templatesDir, cwd = process.cwd(), env = process.env, home = os.homedir() } = {}) {
  const list = [];
  if (templatesDir) list.push({ kind: 'option', dir: path.resolve(cwd, templatesDir) });
  if (env.PPT_HTML_TEMPLATES) for (const d of env.PPT_HTML_TEMPLATES.split(path.delimiter).filter(Boolean)) list.push({ kind: 'env', dir: path.resolve(cwd, d) });
  list.push({ kind: 'project', dir: path.join(cwd, '.ppt-html', 'templates') });
  list.push({ kind: 'user', dir: path.join(home, '.ppt-html', 'templates') });
  list.push({ kind: 'bundled', dir: BUNDLED_TEMPLATES });
  return list.filter(s => exists(path.join(s.dir, 'index.json')));
}

/** 인덱스 병합(앞 순위 우선, 중복 id 는 경고) */
export function loadTemplates(opts = {}) {
  const warnings = [], byId = new Map();
  for (const src of templateSources(opts)) {
    let idx; try { idx = readJSON(path.join(src.dir, 'index.json')); } catch (e) { warnings.push(`index.json 읽기 실패: ${src.dir} (${e.message})`); continue; }
    for (const t of idx.templates || []) {
      if (!t || !t.id) continue;
      if (byId.has(t.id)) { warnings.push(`중복 템플릿 id '${t.id}': ${src.kind} 쪽은 무시(앞 순위 ${byId.get(t.id).source} 사용)`); continue; }
      const dir = path.join(src.dir, (t.path || t.id + '/').replace(/\/$/, ''));
      byId.set(t.id, { ...t, source: src.kind, dir, keywords: t.keywords || [] });
    }
  }
  return { templates: [...byId.values()], warnings };
}

export function getTemplate(id, opts = {}) {
  const { templates } = loadTemplates(opts);
  const t = templates.find(x => x.id === id);
  if (!t) {
    const near = templates.map(x => [x.id, levenshtein(String(id), x.id)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => x[0]);
    throw new InputError(`알 수 없는 템플릿 id '${id}'. 가까운 후보: ${near.join(', ')} (전체 목록: templates --list)`);
  }
  const themePath = path.join(t.dir, 'theme.css');
  if (!exists(themePath)) throw new InputError(`템플릿 '${id}' 의 theme.css 가 없습니다: ${themePath}`);
  const metaPath = path.join(t.dir, 'template.json');
  const meta = exists(metaPath) ? readJSON(metaPath) : {};
  return { ...t, theme: fs.readFileSync(themePath, 'utf8'), meta, notice: exists(path.join(t.dir, 'NOTICE')) };
}

const RISK_PENALTY = { low: 0, mid: 1, high: 3 };
/** 용도 텍스트 → 후보 3개 (키워드 점수, --pptx 면 고위험 감점) */
export function recommend(text, { pptx = false, top = 3, ...opts } = {}) {
  const { templates } = loadTemplates(opts);
  const q = String(text || '').toLowerCase();
  const scored = templates.map(t => {
    const kws = [...new Set([...(t.keywords || []), ...String(t.use || '').split(/[·,\s]+/), ...String(t.mood || '').split(/[·,\s]+/)].filter(k => k && k.length >= 2))];
    const hits = kws.filter(k => q.includes(k.toLowerCase()));
    let score = hits.reduce((s, k) => s + (String(t.use || '').includes(k) ? 3 : 2), 0);
    if (pptx) score -= RISK_PENALTY[t.pptx_risk] ?? 1;
    return { id: t.id, name: t.name, use: t.use, mood: t.mood, pptx_risk: t.pptx_risk, score, matched: hits };
  });
  const anyHit = scored.some(s => s.matched.length);
  const fallback = ['corporate-navy', 'nordic-frost', 'minimal-mono'];
  scored.sort((a, b) => b.score - a.score || (RISK_PENALTY[a.pptx_risk] ?? 1) - (RISK_PENALTY[b.pptx_risk] ?? 1) || a.id.localeCompare(b.id));
  const picks = anyHit ? scored.slice(0, top) : fallback.map(id => scored.find(s => s.id === id)).filter(Boolean).slice(0, top);
  return { query: text, pptx, matched_any: anyHit, candidates: picks.map(p => ({ ...p, reason: p.matched.length ? `키워드 일치: ${p.matched.join(', ')}` : '일치 키워드 없음 → 범용·PPTX 저위험 기본 후보' })) };
}

/** 같은 용도에서 PPTX 위험이 낮은 대안 */
export function lowRiskAlternatives(t, opts = {}) {
  const r = recommend(`${t.use} ${t.mood}`, { pptx: true, top: 6, ...opts }).candidates;
  return r.filter(c => c.id !== t.id && c.pptx_risk === 'low').slice(0, 3).map(c => c.id);
}
