#!/usr/bin/env node
// ppt-html-make 단일 진입점 (Node >= 18, npm 의존성 0)
// 서브커맨드: doctor | templates | init | build | validate | shots | export
// 종료 코드: 0 성공 · 1 검증 실패 · 2 의존성 없음(건너뜀) · 3 입력 오류
import fs from 'node:fs';
import path from 'node:path';
import { EXIT, VERSION, SKILL_ROOT, InputError, parseArgs, readJSON, exists, slugify, uniqueDir, uniqueFile, out } from './lib/util.mjs';

const HELP = `ppt-html-make ${VERSION} — 애니메이션 HTML 프레젠테이션 도구
사용: node ${path.relative(process.cwd(), path.join(SKILL_ROOT, 'scripts', 'ppt-html.mjs')) || 'scripts/ppt-html.mjs'} <명령> [옵션]

  doctor [--no-network]                         환경 점검(JSON)
  templates --list | --show <id> | --recommend "<용도 설명>" [--pptx]
  init "<발표 제목>" [--template <id>] [--out-root ./ppt-out]
                                                ./ppt-out/<slug>/deck.json 골격 생성(기존 폴더는 덮어쓰지 않고 -2…)
  build <deck.json> [-o deck.html] [--force] [--embed-images] [--slides slides.html] [--check-spec]
  validate <deck.html> [--level static|render] [--offline] [--shots <dir>] [--report <file>]
  shots <deck.html> [--out <dir>] [--contact-sheet]
  export <deck.html> --pdf | --pptx [-o <file>] [--install-deps]

공통: --templates-dir <dir> (템플릿 추가 위치, 환경변수 PPT_HTML_TEMPLATES 도 가능)
종료 코드: 0 성공 · 1 검증 실패 · 2 의존성 없음(건너뜀) · 3 입력 오류`;

const FLAGS = ['list', 'pptx', 'pdf', 'force', 'embed-images', 'check-spec', 'offline', 'contact-sheet', 'install-deps', 'no-network', 'help', 'json', 'no-validate'];

async function main(argv) {
  const [cmd, ...rest] = argv;
  const a = parseArgs(rest, FLAGS);
  const topts = { templatesDir: a['templates-dir'] };
  if (!cmd || cmd === 'help' || cmd === '--help' || a.help) { out(HELP, false); return EXIT.OK; }
  if (cmd === '--version' || cmd === 'version') { out(VERSION, false); return EXIT.OK; }

  switch (cmd) {
    case 'doctor': {
      const { doctor } = await import('./lib/doctor.mjs');
      out(await doctor({ network: !a['no-network'], ...topts })); return EXIT.OK;
    }
    case 'templates': {
      const T = await import('./lib/templates.mjs');
      if (a.show) { const t = T.getTemplate(a.show, topts); const { theme, meta, ...rest2 } = t;
        out({ ...rest2, theme_bytes: theme.length, fonts: meta.fonts, animation: meta.animation, pptx: meta.pptx && { risk_level: meta.pptx.risk_level, risks: meta.pptx.risks }, origin: meta.origin, license: meta.license }); return EXIT.OK; }
      if (a.recommend) { out(T.recommend(a.recommend, { pptx: !!a.pptx, ...topts })); return EXIT.OK; }
      const { templates, warnings } = T.loadTemplates(topts);
      out({ count: templates.length, warnings, templates: templates.map(t => ({ id: t.id, name: t.name, use: t.use, mood: t.mood, kind: t.kind, transition: t.transition, pptx_risk: t.pptx_risk, source: t.source })) });
      return EXIT.OK;
    }
    case 'init': {
      const title = a._[0]; if (!title) throw new InputError('init "<발표 제목>" 이 필요합니다');
      if (a.template) { const T = await import('./lib/templates.mjs'); T.getTemplate(a.template, topts); }   // 모르는 id → 입력 오류(3), 폴더 만들기 전에
      const root = path.resolve(a['out-root'] || 'ppt-out');
      const dir = uniqueDir(root, slugify(title)); fs.mkdirSync(dir, { recursive: true });
      const sample = readJSON(path.join(SKILL_ROOT, 'assets', 'examples', 'deck.skeleton.json'));
      sample.title = title; sample.slides[0].title = title; if (a.template) sample.template = a.template;
      const f = path.join(dir, 'deck.json'); fs.writeFileSync(f, JSON.stringify(sample, null, 2) + '\n');
      out({ ok: true, dir, deck_json: f, next: `deck.json 을 채운 뒤: build "${f}"` }); return EXIT.OK;
    }
    case 'build': {
      const { buildDeck, checkSpec, processImages } = await import('./lib/build.mjs');
      const { validateStatic } = await import('./lib/validate.mjs');
      const src = a._[0]; if (!src) throw new InputError('build <deck.json> 이 필요합니다');
      if (!exists(src)) throw new InputError(`파일 없음: ${src}`);
      let deck; try { deck = readJSON(src); } catch (e) { throw new InputError(`deck.json JSON 파싱 실패: ${e.message}`); }
      if (a['check-spec']) { const r = checkSpec(deck); out({ ok: !r.errors.length, ...r }); return r.errors.length ? EXIT.INPUT : EXIT.OK; }
      const slidesHtml = a.slides ? fs.readFileSync(a.slides, 'utf8') : null;
      if (slidesHtml && !Array.isArray(deck.slides)) deck.slides = [{ layout: 'custom', html: '<section class="slide" data-layout="content"></section>' }];
      const r = buildDeck(deck, { ...topts, slidesHtml });
      let dest = path.resolve(a.o || path.join(path.dirname(src), 'deck.html'));
      if (!a.force) dest = uniqueFile(dest);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const img = processImages(r.html, { baseDir: path.dirname(path.resolve(src)), outDir: path.dirname(dest), embed: !!a['embed-images'] });
      fs.writeFileSync(dest, img.html);
      const v = a['no-validate'] ? null : validateStatic(img.html);
      out({ ok: !v || v.ok, out: dest, bytes: Buffer.byteLength(img.html), ...r.info, warnings: [...r.warnings, ...img.warnings], validate_static: v && { ok: v.ok, errors: v.errors, warnings: v.warnings, stats: v.stats },
        next: `validate "${dest}" --level render   (Chrome 이 있으면)` });
      return !v || v.ok ? EXIT.OK : EXIT.FAIL;
    }
    case 'validate': {
      const file = a._[0]; if (!file || !exists(file)) throw new InputError(`validate <deck.html> — 파일 없음: ${file || ''}`);
      const level = a.level || 'static';
      const { validateStatic } = await import('./lib/validate.mjs');
      const s = validateStatic(fs.readFileSync(file, 'utf8'));
      let report = { file: path.resolve(file), static: s, ok: s.ok };
      if (level === 'render') {
        const { findChrome } = await import('./lib/cdp.mjs');
        if (!findChrome()) { report.render = { skipped: true, reason: 'Chrome/Edge/Chromium 없음 → 렌더 검증 생략(미검증)' }; out(report); if (a.report) fs.writeFileSync(a.report, JSON.stringify(report, null, 2)); return s.ok ? EXIT.NODEP : EXIT.FAIL; }
        const { validateRender } = await import('./lib/render.mjs');
        report.render = await validateRender(file, { offline: !!a.offline, shotsDir: a.shots ? path.resolve(a.shots) : null });
        report.ok = s.ok && report.render.ok;
      } else if (level !== 'static') throw new InputError('--level 은 static|render');
      if (a.report) fs.writeFileSync(a.report, JSON.stringify(report, null, 2));
      out(report); return report.ok ? EXIT.OK : EXIT.FAIL;
    }
    case 'shots': {
      const file = a._[0]; if (!file || !exists(file)) throw new InputError(`shots <deck.html> — 파일 없음: ${file || ''}`);
      const { findChrome } = await import('./lib/cdp.mjs'); if (!findChrome()) { out({ skipped: true, reason: 'Chrome 없음' }); return EXIT.NODEP; }
      const { shots } = await import('./lib/render.mjs');
      const dir = path.resolve(a.out || path.join(path.dirname(file), 'screens'));
      out({ ok: true, ...(await shots(file, { outDir: dir, contactSheet: !!a['contact-sheet'] })) }); return EXIT.OK;
    }
    case 'export': {
      const file = a._[0]; if (!file || !exists(file)) throw new InputError(`export <deck.html> — 파일 없음: ${file || ''}`);
      if (!a.pdf && !a.pptx) throw new InputError('export 는 --pdf 또는 --pptx 가 필요합니다');
      const { findChrome } = await import('./lib/cdp.mjs'); if (!findChrome()) { out({ skipped: true, reason: 'Chrome 없음 → PDF/PPTX 건너뜀' }); return EXIT.NODEP; }
      const base = file.replace(/\.html?$/i, '');
      if (a.pdf) { const { exportPdf } = await import('./lib/render.mjs'); out({ ok: true, pdf: await exportPdf(file, uniqueFile(path.resolve(a.o || base + '.pdf'))) }); }
      if (a.pptx) { const { exportPptx } = await import('./lib/pptx.mjs'); out({ ok: true, pptx: await exportPptx(file, uniqueFile(path.resolve(a.pptx && a.pdf ? base + '.pptx' : (a.o || base + '.pptx'))), { installDeps: !!a['install-deps'] }) }); }
      return EXIT.OK;
    }
    default: throw new InputError(`알 수 없는 명령 '${cmd}'\n\n${HELP}`);
  }
}

const major = +process.versions.node.split('.')[0];
if (major < 18) { console.error(`Node.js 18 이상이 필요합니다(현재 ${process.versions.node}). references/manual-fallback.md 의 수동 절차를 쓰세요.`); process.exit(EXIT.NODEP); }
main(process.argv.slice(2)).then(code => process.exit(code ?? 0), e => {
  const code = e.code === EXIT.INPUT || e.code === EXIT.NODEP ? e.code : (e instanceof InputError ? EXIT.INPUT : EXIT.FAIL);
  process.stdout.write(JSON.stringify({ ok: false, error: e.message, exit: code, ...(e.details ? { details: e.details } : {}) }, null, 2) + '\n');
  process.exit(code);
});
