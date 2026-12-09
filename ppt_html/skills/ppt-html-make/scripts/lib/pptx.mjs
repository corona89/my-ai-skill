// PPTX 근사 내보내기 (옵트인, 기획서 D-05 a). dom-to-pptx@2.1.3 을 사용자 캐시에 지연 설치해 브라우저 안에서 변환.
// 스킬 폴더·사용자 레포는 더럽히지 않는다. 의존성이 없으면 종료코드 2(건너뜀) + 설치 안내.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { launch } from './cdp.mjs';
import { BUNDLED_TEMPLATES, readJSON, DepError } from './util.mjs';

export const DOM_TO_PPTX = 'dom-to-pptx@2.1.3';
export function cacheDir(env = process.env) {
  if (env.PPT_HTML_CACHE) return env.PPT_HTML_CACHE;
  if (process.platform === 'win32') return path.join(env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'ppt-html');
  return path.join(env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'ppt-html');
}
export const bundlePath = () => path.join(cacheDir(), 'node_modules', 'dom-to-pptx', 'dist', 'dom-to-pptx.bundle.js');
export const hasDomToPptx = () => fs.existsSync(bundlePath());
export const installHint = () => `npm install --prefix "${cacheDir()}" ${DOM_TO_PPTX} --no-audit --no-fund   (또는 export --pptx --install-deps)`;

export function installDeps() {
  fs.mkdirSync(cacheDir(), { recursive: true });
  const r = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--prefix', cacheDir(), DOM_TO_PPTX, '--no-audit', '--no-fund', '--loglevel=error'],
    { stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0 || !hasDomToPptx()) throw new DepError(`${DOM_TO_PPTX} 설치 실패(네트워크/npm 확인). 수동: ${installHint()}`);
}

export async function exportPptx(htmlPath, outFile, { chromePath, installDeps: doInstall = false } = {}) {
  if (!hasDomToPptx()) { if (doInstall) installDeps(); else throw new DepError(`PPTX 내보내기에 ${DOM_TO_PPTX} 가 필요합니다(사용자 캐시에 설치). ${installHint()}`); }
  const index = readJSON(path.join(BUNDLED_TEMPLATES, 'index.json'));
  const browser = await launch({ chromePath });
  try {
    const p = await browser.newPage(); const errs = [];
    p.on((m, x) => { if (m === 'Runtime.exceptionThrown') errs.push(x.exceptionDetails?.exception?.description || x.exceptionDetails?.text); });
    await p.goto(pathToFileURL(path.resolve(htmlPath)).href + '?export');
    await p.eval('document.fonts.ready.then(() => true)', 20000).catch(() => {});
    const applied = await p.eval(`((amap, tmap) => {
      const n = { anim: 0, unmapped: [] }; const root = getComputedStyle(document.documentElement);
      const dur = Math.round(parseFloat(root.getPropertyValue('--dur')) * 1000) || 700;
      document.querySelectorAll('#stage > .slide').forEach(s => {
        const t = tmap[s.dataset.transition || root.getPropertyValue('--transition').trim()] || ''; if (t) s.classList.add(t);
        s.querySelectorAll('[data-anim]').forEach(el => { const a = getComputedStyle(el).getPropertyValue('--a').trim(); const cls = amap[a];
          if (!cls) { n.unmapped.push(a); return; } cls.split(' ').forEach(c => el.classList.add(c)); el.classList.add('animate-duration-[' + dur + ']', 'animate-trigger-after'); n.anim++; });
      }); return n; })(${JSON.stringify(index.pptx_anim_map)}, ${JSON.stringify(index.pptx_transition_map)})`);
    await p.send('Runtime.evaluate', { expression: fs.readFileSync(bundlePath(), 'utf8') });
    const b64 = await p.eval(`(async () => { const blob = await window.domToPptx.exportToPptx(Array.from(document.querySelectorAll('#stage > .slide')), { fileName: 'deck.pptx', skipDownload: true, autoEmbedFonts: false });
      const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); return btoa(s); })()`, 120000);
    fs.writeFileSync(outFile, Buffer.from(b64, 'base64'));
    await p.close();
    return { file: outFile, bytes: fs.statSync(outFile).size, animations_mapped: applied.anim, unmapped: [...new Set(applied.unmapped)], page_errors: errs,
      note: 'PPTX 는 근사 변환입니다(모프·블러·글로우·배경 패턴 등 HTML 전용 효과는 손실). PowerPoint 재생은 미확인.' };
  } finally { await browser.close(); }
}
