import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export const PPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SKILL = path.join(PPT, 'skills', 'ppt-html-make');
export const CLI = path.join(SKILL, 'scripts', 'ppt-html.mjs');
export const SAMPLE = path.join(SKILL, 'assets', 'examples', 'deck.sample.json');
export const tmp = (p = 'ppt-html-test-') => fs.mkdtempSync(path.join(os.tmpdir(), p));
export function cli(args, opts = {}) {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', timeout: 180000, ...opts });
  let json = null; try { json = JSON.parse(r.stdout); } catch { /* 텍스트 출력 */ }
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, json };
}
export const sample = () => JSON.parse(fs.readFileSync(SAMPLE, 'utf8'));
export function writeDeck(dir, deck, name = 'deck.json') { const f = path.join(dir, name); fs.writeFileSync(f, JSON.stringify(deck)); return f; }
export const TZ_SKILL = path.join(PPT, 'skills', 'ppt-html-templatize');
export const TZ = path.join(TZ_SKILL, 'scripts', 'templatize.mjs');
export function tz(args, opts = {}) {
  const r = spawnSync(process.execPath, [TZ, ...args], { encoding: 'utf8', timeout: 300000, ...opts });
  let json = null; try { json = JSON.parse(r.stdout); } catch { /* 텍스트 출력 */ }
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, json };
}
