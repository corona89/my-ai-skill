// 라운드트립 점검(SKILL_SPEC §10.5): 내장 템플릿 preview.html → templatize run(자체) → final/draft 집계. 목표 ≥ 18/20.
// 사용: node ppt_html/tools/templatize-roundtrip.mjs [--jobs 4] [id ...]   (Chrome 필요, 결과는 임시 폴더)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const PPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TZ = path.join(PPT, 'skills/ppt-html-templatize/scripts/templatize.mjs');
const args = process.argv.slice(2); const jobs = args.includes('--jobs') ? +args[args.indexOf('--jobs') + 1] : 4;
const only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--jobs');
const ids = fs.readdirSync(path.join(PPT, 'templates')).filter(id => fs.existsSync(path.join(PPT, 'templates', id, 'preview.html')) && (!only.length || only.includes(id))).sort();
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ppt-tz-rt-'));
const runOne = id => new Promise(res => { const d = path.join(work, id); fs.mkdirSync(d);
  const p = spawn(process.execPath, [TZ, 'run', path.join(PPT, 'templates', id, 'preview.html'), '--work', 'w', '--out', 't', '--attest', '--id', 'roundtrip-check', '--name', '왕복 점검', '--name-en', 'Roundtrip Check', '--use', '점검', '--mood', '점검'], { cwd: d });
  let out = ''; p.stdout.on('data', b => { out += b; }); p.on('close', code => { let j = {}; try { j = JSON.parse(out); } catch { /* */ } res({ id, code, status: j.status || 'error', passed: j.passed || '-', error: j.error || (j.errors || [])[0] }); }); });
const results = []; const queue = [...ids];
await Promise.all(Array.from({ length: jobs }, async () => { while (queue.length) results.push(await runOne(queue.shift())); }));
results.sort((a, b) => a.id.localeCompare(b.id));
for (const r of results) console.log(`${r.id.padEnd(20)} ${r.status.padEnd(6)} ${r.passed}${r.error ? '  ' + r.error : ''}`);
const fin = results.filter(r => r.status === 'final').length;
console.log(`\nfinal ${fin}/${results.length} (목표 ≥ ${Math.ceil(results.length * 0.9)}) · 작업 폴더 ${work}`);
process.exit(fin >= Math.ceil(results.length * 0.9) ? 0 : 1);
