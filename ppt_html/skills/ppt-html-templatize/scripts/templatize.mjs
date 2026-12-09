#!/usr/bin/env node
// ppt-html-templatize 단일 진입점 (Node >= 18, npm 의존성 0, 측정에는 Chrome/Edge/Chromium 필요)
// 서브커맨드: doctor | detect | extract | propose | generate | verify | register | run
// 종료 코드: 0 성공 · 1 검증 실패(draft) · 2 의존성 없음(건너뜀/저신뢰) · 3 입력 오류
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { parseArgs, out, exists } from './shared/util.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = '0.1.0';
const EXIT = { OK: 0, FAIL: 1, NODEP: 2, INPUT: 3 };
class InputError extends Error { constructor(m) { super(m); this.code = 3; } }
const HELP = `ppt-html-templatize ${VERSION} — 기존 HTML 덱 → 새 ppt-html 템플릿(값만 추출)
사용: node ${path.relative(process.cwd(), path.join(ROOT, 'scripts', 'templatize.mjs')) || 'scripts/templatize.mjs'} <명령> [옵션]

  doctor                                   환경 점검(JSON)
  detect <deck.html>                       어댑터 감지(ours|reveal|marp|slidev|generic), 슬라이드 수, 라이선스 힌트
  extract <deck.html> [--work <dir>] [--adapter <name>] [--selector "<css>"] [--max-slides 12] [--dark]
                                           T2~T4: 렌더·측정·토큰 초안 → <work>/{extract,tokens,layout-map,motion}.json, src-shots/
  propose [--work <dir>] [--id <kebab>] [--name ..] [--name-en ..] [--use ..] [--mood ..]
          [--attest | --kind 차용 --license MIT [--source-name ..] [--source-url ..] [--copyright ..]]
                                           T5: template-spec.json 초안(모델이 편집) + 검사 결과
  generate [--work <dir>] [--out <templates>] [--spec <file>] [--force]
                                           T6: <out>/<id>/ theme.css · template.json · preview.html · provenance.json (+NOTICE) + index.json 등록
  verify [--work <dir>] [--out <templates>]  T7: parity 비교(M1~M6), compare.png · report.md, status=final|draft
  register <templates>                     폴더들로 index.json 재구성
  run <deck.html> [extract/propose 옵션] [--out <templates>] [--rounds 3]
                                           extract → propose → generate → verify(+자동 보정 최대 3회) 한 번에

기본값: --work ./.ppt-html/work/<해시6>  · --out ./.ppt-html/templates (ppt-html-make 가 자동으로 읽는 위치)
출처 분류: --attest(본인 소유·허락) → 자체 · 허용 라이선스 확인(--kind 차용 --license MIT) → 차용(NOTICE) · 그 외 → 참고(강제)
종료 코드: 0 성공 · 1 검증 실패(draft) · 2 Chrome 없음(정적 저신뢰 모드) · 3 입력 오류`;
const FLAGS = ['help', 'attest', 'dark', 'force', 'confirm-license', 'static'];

const kstNow = () => new Date(Date.now() + 9 * 3600e3).toISOString().replace('T', ' ').slice(0, 16) + ' KST';
async function needChrome() { const { findChrome } = await import('./shared/cdp.mjs'); return findChrome(); }
const workOf = (a, file) => { if (a.work) return path.resolve(a.work); if (!file) throw new InputError('--work <dir> 가 필요합니다'); const h = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 6); return path.resolve('.ppt-html', 'work', h); };
const outOf = a => path.resolve(a.out || path.join('.ppt-html', 'templates'));
const proposeOpts = a => ({ id: a.id, name: a.name, nameEn: a['name-en'], use: a.use, mood: a.mood, attest: !!a.attest, kind: a.kind, license: a.license, licenseConfirmed: !!a['confirm-license'], sourceName: a['source-name'], sourceUrl: a['source-url'], copyright: a.copyright, note: a.note });

async function doExtract(a, file) {
  if (!file || !exists(file)) throw new InputError(`입력 HTML 없음: ${file || ''}`);
  if (/\.pptx?$/i.test(file)) throw new InputError('.pptx 입력은 v1 미지원(D-13) — PowerPoint 에서 HTML/PDF 로 내보낸 뒤 사용하거나 수동 절차(references/manual-fallback.md)');
  const work = workOf(a, file); const E = await import('./lib/extract.mjs');
  if (a.static || !(await needChrome())) { const ex = E.extractStatic(file, { work }); ex.input = path.resolve(file); fs.writeFileSync(path.join(work, 'extract.json'), JSON.stringify(ex, null, 1)); return { work, ex, static: true }; }
  const ex = await E.extract(file, { work, adapter: a.adapter, selector: a.selector, maxSlides: +(a['max-slides'] || 12), dark: !!a.dark });
  ex.input = path.resolve(file); fs.writeFileSync(path.join(work, 'extract.json'), JSON.stringify(ex, null, 1));
  return { work, ex, static: false };
}
function summarizeExtract(work, ex) {
  const tk = JSON.parse(fs.readFileSync(path.join(work, 'tokens.json'), 'utf8'));
  return { ok: true, work, adapter: ex.adapter, confidence: ex.adapter_confidence, slides: ex.slide_count, sampled: ex.sampled, layouts: ex.slides.map(s => `${s.index + 1}:${s.layout}(${s.layout_score})`), unobserved: ex.unobserved,
    license: ex.license, brand_tokens: ex.brand_tokens.slice(0, 20), warnings: ex.warnings, colors: Object.fromEntries(['--slide-bg', '--text', '--text-2', '--accent', '--accent-2', '--surface'].map(k => [k, tk.vars[k]])),
    fonts: tk.original_fonts, motion: tk.motion, notes: tk.notes, corrections: tk.corrections, next: `propose --work "${work}" --id <kebab-id> --name "<이름>" --use "<용도>" --mood "<분위기>" [--attest | --kind 차용 --license MIT]` };
}
async function finalize(work, outRoot, result, rounds) {
  const V = await import('./lib/verify.mjs');
  const spec = JSON.parse(fs.readFileSync(path.join(work, 'template-spec.json'), 'utf8'));
  const ex = JSON.parse(fs.readFileSync(path.join(work, 'extract.json'), 'utf8')); const tk = JSON.parse(fs.readFileSync(path.join(work, 'tokens.json'), 'utf8'));
  const dir = path.join(outRoot, spec.id); const status = result.pass ? 'final' : 'draft';
  const tjf = path.join(dir, 'template.json'); const tj = JSON.parse(fs.readFileSync(tjf, 'utf8'));
  tj.status = status; tj.verify = { date: kstNow(), passed: `${result.passed}/${result.total}`, m6_pass: result.m6_pass, m5: result.m5, rounds: rounds.length, thresholds: 'initial-hypothesis (SKILL_SPEC §8.8)' };
  fs.writeFileSync(tjf, JSON.stringify(tj, null, 2) + '\n');
  const G = await import('./lib/generate.mjs'); G.register(outRoot, G.indexEntry(tj, fs.existsSync(path.join(dir, 'NOTICE'))));
  spec.status = status; fs.writeFileSync(path.join(work, 'template-spec.json'), JSON.stringify(spec, null, 2));
  fs.writeFileSync(path.join(dir, 'report.md'), V.reportMd(spec, result, ex, tk, rounds));
  fs.writeFileSync(path.join(work, 'verify.json'), JSON.stringify(result, null, 2));
  // 미리보기 PNG(슬라이드 1) + 시트
  const R = await import('./shared/render.mjs'); const shotDir = path.join(work, 'preview-shots');
  const sh = await R.shots(path.join(dir, 'preview.html'), { outDir: shotDir, contactSheet: true, title: `${spec.id} — 미리보기 7장 (${status})` });
  fs.copyFileSync(sh.files[0], path.join(dir, 'preview.png')); fs.copyFileSync(sh.contact_sheet, path.join(dir, 'preview-sheet.png'));
  return { status, dir };
}

async function main(argv) {
  const [cmd, ...rest] = argv; const a = parseArgs(rest, FLAGS);
  if (!cmd || cmd === 'help' || cmd === '--help' || a.help) { out(HELP, false); return EXIT.OK; }
  if (cmd === '--version') { out(VERSION, false); return EXIT.OK; }
  switch (cmd) {
    case 'doctor': { const c = await needChrome(); out({ skill: 'ppt-html-templatize', version: VERSION, skill_root: ROOT, node: process.versions.node, chrome: c || null, mode: c ? 'full' : 'static-low-confidence', bundle_ok: exists(path.join(ROOT, 'assets', 'templates', '_runtime', 'deck.js')) && exists(path.join(ROOT, 'scripts', 'shared', 'build.mjs')), default_out: outOf(a) }); return EXIT.OK; }
    case 'detect': {
      const file = a._[0]; if (!file || !exists(file)) throw new InputError(`입력 HTML 없음: ${file || ''}`);
      const { licenseHints } = await import('./lib/source.mjs'); const lic = licenseHints(file);
      if (!(await needChrome())) { out({ ok: true, adapter: null, mode: 'static', license: lic, warning: 'Chrome 없음 → 감지 불가, extract 는 정적 저신뢰 모드' }); return EXIT.NODEP; }
      const { detect } = await import('./lib/extract.mjs'); out({ ok: true, ...(await detect(path.resolve(file))), license: lic }); return EXIT.OK;
    }
    case 'extract': { const r = await doExtract(a, a._[0]); if (r.static) { out({ ok: true, static: true, work: r.work, warnings: r.ex.warnings }); return EXIT.NODEP; } out(summarizeExtract(r.work, r.ex)); return EXIT.OK; }
    case 'propose': {
      const work = workOf(a); if (!exists(path.join(work, 'extract.json'))) throw new InputError(`extract 결과 없음: ${work}`);
      const { propose } = await import('./lib/spec.mjs'); const { spec, problems } = propose(work, proposeOpts(a));
      out({ ok: !problems.errors.length, spec_file: path.join(work, 'template-spec.json'), id: spec.id, kind: spec.origin.kind, errors: problems.errors, needs_review: spec.needs_review, similar_bundled: spec.similar_bundled, notes: spec.notes_for_report });
      return problems.errors.length ? EXIT.INPUT : EXIT.OK;
    }
    case 'generate': {
      const work = workOf(a); const ex = JSON.parse(fs.readFileSync(path.join(work, 'extract.json'), 'utf8'));
      const G = await import('./lib/generate.mjs'); const r = G.generate(work, { out: outOf(a), spec: a.spec, force: !!a.force, input: ex.input });
      out({ ok: true, ...r, next: `verify --work "${work}" --out "${outOf(a)}"` }); return EXIT.OK;
    }
    case 'verify': {
      const work = workOf(a); if (!(await needChrome())) { out({ skipped: true, reason: 'Chrome 없음 — 검증 생략, status=draft 유지' }); return EXIT.NODEP; }
      const V = await import('./lib/verify.mjs'); const result = await V.verify(work, { out: outOf(a) }); if (result.skipped) { out(result); return EXIT.NODEP; }
      const f = await finalize(work, outOf(a), result, []);
      out({ ok: result.pass, status: f.status, passed: `${result.passed}/${result.total}`, m6_pass: result.m6_pass, hints: result.hints, report: path.join(f.dir, 'report.md'), compare: result.compare_png }); return result.pass ? EXIT.OK : EXIT.FAIL;
    }
    case 'register': { const root = path.resolve(a._[0] || outOf(a)); const G = await import('./lib/generate.mjs'); out({ ok: true, index: path.join(root, 'index.json'), templates: G.reindex(root) }); return EXIT.OK; }
    case 'run': {
      const file = a._[0]; const r = await doExtract(a, file); const work = r.work; const outRoot = outOf(a);
      const S = await import('./lib/spec.mjs'); const { spec, problems } = S.propose(work, proposeOpts(a));
      if (problems.errors.length) { out({ ok: false, stage: 'propose', work, errors: problems.errors }); return EXIT.INPUT; }
      const G = await import('./lib/generate.mjs'); const gen = G.generate(work, { out: outRoot, force: !!a.force, input: path.resolve(file) });
      if (r.static) { out({ ok: true, static: true, status: 'draft', dir: gen.dir, warnings: r.ex.warnings }); return EXIT.NODEP; }
      const V = await import('./lib/verify.mjs'); const rounds = []; let result = await V.verify(work, { out: outRoot });
      for (let i = 0; i < +(a.rounds ?? 3) && !result.pass; i++) {
        const sp = JSON.parse(fs.readFileSync(path.join(work, 'template-spec.json'), 'utf8')); const changes = V.applyHints(sp, result, r.ex); if (!changes.length) break;
        fs.writeFileSync(path.join(work, 'template-spec.json'), JSON.stringify(sp, null, 2)); rounds.push(changes);
        G.generate(work, { out: outRoot, force: true, input: path.resolve(file) }); result = await V.verify(work, { out: outRoot });
      }
      const f = await finalize(work, outRoot, result, rounds);
      out({ ok: true, id: spec.id, kind: spec.origin.kind, status: f.status, dir: f.dir, work, adapter: r.ex.adapter, passed: `${result.passed}/${result.total}`, m6_pass: result.m6_pass, rounds, overlap: gen.overlap, pptx: gen.pptx,
        hints: result.hints.slice(0, 8), needs_review: spec.needs_review, next: `ppt-html-make: deck.json 에 "template": "${spec.id}" (템플릿 위치 ${outRoot})` });
      return f.status === 'final' ? EXIT.OK : EXIT.FAIL;
    }
    default: throw new InputError(`알 수 없는 명령 '${cmd}'\n\n${HELP}`);
  }
}
const major = +process.versions.node.split('.')[0];
if (major < 18) { console.error(`Node.js 18 이상이 필요합니다(현재 ${process.versions.node}). references/manual-fallback.md 의 수동 절차를 쓰세요.`); process.exit(EXIT.NODEP); }
main(process.argv.slice(2)).then(code => process.exit(code ?? 0), e => {
  const code = [2, 3].includes(e.code) ? e.code : EXIT.FAIL;
  process.stdout.write(JSON.stringify({ ok: false, error: e.message, exit: code, ...(e.list ? { errors: e.list } : {}) }, null, 2) + '\n'); process.exit(code);
});
