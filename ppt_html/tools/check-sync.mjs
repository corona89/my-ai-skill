#!/usr/bin/env node
// 번들(skills/*/assets/templates 등)이 정본(ppt_html/templates)과 같은지 검사. pre-commit/CI 용 (기획서 §9.1)
import { syncBundle } from './bundle.mjs';
const r = syncBundle({ check: true });
if (r.diffs.length) { console.error('check-sync FAIL — node ppt_html/tools/bundle.mjs 로 재생성하세요:\n  ' + r.diffs.join('\n  ')); process.exit(1); }
console.log(`check-sync OK — ${r.targets.join(', ')} (${r.count} files)`);
