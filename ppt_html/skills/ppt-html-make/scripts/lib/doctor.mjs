// 환경 점검 (W0): Node·브라우저·선택 의존성·폰트 CDN 도달 여부 → JSON
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from './cdp.mjs';
import { hasDomToPptx, cacheDir, installHint } from './pptx.mjs';
import { loadTemplates } from './templates.mjs';
import { SKILL_ROOT, VERSION } from './util.mjs';

async function reach(url, ms = 3000) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { method: 'HEAD', signal: ac.signal }); return r.ok || r.status < 500; } catch { return false; } finally { clearTimeout(t); }
}

export async function doctor({ network = true, ...opts } = {}) {
  const major = +process.versions.node.split('.')[0];
  const chrome = findChrome();
  const { templates, warnings } = loadTemplates(opts);
  const fonts = network ? await reach('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css') : null;
  const r = {
    skill: 'ppt-html-make', version: VERSION, skill_root: SKILL_ROOT, platform: `${process.platform}-${process.arch}`,
    node: { version: process.versions.node, ok: major >= 18 },
    chrome: chrome ? { path: chrome, ok: true } : { path: null, ok: false, hint: 'Chrome/Edge/Chromium 설치 또는 CHROME_PATH 지정. 없으면 렌더 검증·스크린샷·PDF·PPTX 는 건너뜀' },
    cdp: { client: 'built-in (no puppeteer)', ok: true },
    dom_to_pptx: { installed: hasDomToPptx(), cache: cacheDir(), hint: hasDomToPptx() ? null : installHint() },
    network_fonts: fonts,
    templates: { count: templates.length, sources: [...new Set(templates.map(t => t.source))], warnings },
    bundle_ok: fs.existsSync(path.join(SKILL_ROOT, 'assets', 'templates', '_runtime', 'deck.js')),
  };
  r.capabilities = {
    build: r.node.ok && r.bundle_ok, validate_static: r.node.ok, validate_render: r.node.ok && !!chrome, shots: !!chrome, pdf: !!chrome,
    pptx: !!chrome && r.dom_to_pptx.installed, web_fonts: fonts === null ? 'unchecked' : fonts,
  };
  return r;
}
