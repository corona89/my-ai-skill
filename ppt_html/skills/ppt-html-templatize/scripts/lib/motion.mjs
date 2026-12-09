// 애니메이션 프리셋 추출(§8.6): 첫 프레임 → 20종 최근접. 방향은 deck.css 키프레임 기준(fade-left = 오른쪽(+X)에서 들어옴).
export function nearestPreset(first = {}, { easing = '', steps = 0 } = {}) {
  const op = first.opacity == null ? null : +first.opacity; const tf = String(first.transform || 'none');
  const clip = String(first.clipPath || ''); const filter = String(first.filter || '');
  if (/steps\(/.test(easing)) return { name: 'type', why: 'steps() 이징' };
  if (/blur/.test(filter)) return { name: 'blur-in', why: 'blur 필터' };
  if (/inset/.test(clip)) { const m = clip.match(/inset\(([^)]+)\)/); const p = m ? m[1].split(/\s+/) : []; return parseFloat(p[0]) > 0 ? { name: 'wipe-up', why: 'clip 위로' } : { name: 'wipe-right', why: 'clip 오른쪽' }; }
  const n = parseTransform(tf);
  if (n.sx === 0 && n.sy !== 0) return { name: 'grow-x', why: 'scaleX(0)' };
  if (n.sy === 0 && n.sx !== 0) return { name: 'grow-y', why: 'scaleY(0)' };
  if (n.rot && n.scale !== 1) return { name: 'stamp', why: '회전+확대축소' };
  if (n.scale < 1) return { name: n.scale < 0.6 ? 'pop' : 'zoom-in', why: `scale ${n.scale}` };
  if (Math.abs(n.ty) > Math.abs(n.tx) && Math.abs(n.ty) > 1) return n.ty > 0 ? { name: Math.abs(n.ty) >= 70 ? 'rise' : 'fade-up', why: `+Y ${n.ty}` } : { name: /cubic-bezier\([^)]*1\.[3-9]/.test(easing) ? 'drop' : 'fade-down', why: `-Y ${n.ty}` };
  if (Math.abs(n.tx) > 1) return n.tx > 0 ? { name: 'fade-left', why: `+X ${n.tx}` } : { name: 'fade-right', why: `-X ${n.tx}` };
  if (op != null && op < 0.5) return { name: 'fade', why: 'opacity 만' };
  return null;
}
export function parseTransform(t) {
  const r = { tx: 0, ty: 0, scale: 1, sx: 1, sy: 1, rot: 0 }; if (!t || t === 'none') return r;
  let m = t.match(/matrix\(([^)]+)\)/); if (m) { const [a, b, c, d, e, f] = m[1].split(',').map(parseFloat); r.tx = e; r.ty = f; r.sx = Math.hypot(a, b); r.sy = Math.hypot(c, d); r.scale = +((r.sx + r.sy) / 2).toFixed(3); r.rot = Math.abs(Math.atan2(b, a)) > 0.01 ? 1 : 0; return r; }
  for (const x of t.matchAll(/(translate[XY3d]*|scale[XY]?|rotate[Z]?)\(([^)]+)\)/g)) { const v = x[2].split(',').map(s => parseFloat(s));
    if (x[1] === 'translateX') r.tx = v[0]; else if (x[1] === 'translateY') r.ty = v[0]; else if (/^translate/.test(x[1])) { r.tx = v[0] || 0; r.ty = v[1] || 0; }
    else if (x[1] === 'scaleX') r.sx = v[0]; else if (x[1] === 'scaleY') r.sy = v[0]; else if (x[1] === 'scale') { r.sx = v[0]; r.sy = v[1] ?? v[0]; } else if (/^rotate/.test(x[1])) r.rot = v[0] ? 1 : 0; }
  r.scale = +((r.sx + r.sy) / 2).toFixed(3); return r;
}
/** 측정된 애니메이션 목록 → 역할별 프리셋 + 타이밍 */
export function motionFromAnims(anims) {
  const roles = {}, conf = {}, durs = [], delays = [], eases = [];
  const roleOf = a => a.heading || /title|heading/.test(a.cls) ? 'title' : /kicker|eyebrow|label/.test(a.cls) ? 'kicker' : /card|panel|box/.test(a.cls) ? 'card' : /quote/.test(a.cls) || a.tag === 'blockquote' ? 'quote' : /bar|chart/.test(a.cls) ? 'chart' : a.in_li || ['p', 'li', 'span'].includes(a.tag) ? 'body' : 'deco';
  const votes = {};
  for (const a of anims) { if (a.type !== 'CSSAnimation' && a.type !== 'Animation') continue; const p = nearestPreset(a.first || {}, { easing: a.timing_fn || a.easing || '' }); if (!p) continue;
    const r = roleOf(a); (votes[r] ||= {})[p.name] = ((votes[r] || {})[p.name] || 0) + 1; if (a.duration) durs.push(a.duration); if (a.delay) delays.push(a.delay); if (a.easing && a.easing !== 'linear') eases.push(a.easing); }
  for (const [r, v] of Object.entries(votes)) { const best = Object.entries(v).sort((a, b) => b[1] - a[1])[0]; roles[r] = best[0]; conf[r] = best[1] >= 2 ? 'medium' : 'low'; }
  const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
  const ds = [...new Set(delays)].sort((a, b) => a - b); const diffs = ds.slice(1).map((d, i) => d - ds[i]).filter(d => d > 10 && d < 400);
  return { roles, confidence: conf, dur_ms: med(durs), stagger_ms: med(diffs), easing: eases.length ? mode(eases) : null, observed: anims.length };
}
export const mode = arr => { const c = {}; for (const x of arr) c[x] = (c[x] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; };
