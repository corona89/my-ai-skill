// 레이아웃 7종 분류 점수(§8.5). 최종 확정은 모델(스크린샷 확인) — 여기서는 점수와 근거만 낸다.
export const LAYOUTS = ['cover', 'toc', 'content', 'two-col', 'data', 'quote', 'closing'];
export function classify(m, i, n) {
  if (m.attrs && LAYOUTS.includes(m.attrs.layout)) return { layout: m.attrs.layout, score: 1, scores: { [m.attrs.layout]: 1 }, why: ['data-layout 속성'] };
  const T = m.texts, chars = T.reduce((s, t) => s + t.len, 0);
  const maxFs = Math.max(0, ...T.map(t => t.fs));
  const li = T.filter(t => t.in_li), olItems = T.filter(t => t.in_ol), quote = T.filter(t => t.in_quote), nums = T.filter(t => t.numeric && t.fs >= maxFs * 0.6);
  const media = m.media.filter(x => x.rect.w * x.rect.h > 1920 * 1080 * 0.08);
  const blocks = m.boxes.filter(b => b.text_chars > 0 && b.rect.w > 300);
  const pairs = blocks.filter((a, j) => blocks.some((b, k) => k !== j && Math.abs(a.rect.w - b.rect.w) < 60 && Math.abs(a.rect.y - b.rect.y) < 80 && Math.abs(a.rect.x - b.rect.x) > a.rect.w * 0.8));
  const cols = (() => { const xs = T.filter(t => t.len > 3 && !t.heading).map(t => t.rect.x); const left = xs.filter(x => x < 900).length, right = xs.filter(x => x > 960).length; return left >= 2 && right >= 2; })();
  const s = { cover: 0, toc: 0, content: 0.2, 'two-col': 0, data: 0, quote: 0, closing: 0 }; const why = [];
  if (i === 0) { s.cover += 0.5; why.push('첫 슬라이드'); }
  if (i === n - 1) { s.closing += 0.45; why.push('마지막 슬라이드'); }
  if (T.length <= 4 && maxFs >= 90) { s.cover += 0.25; s.closing += 0.25; why.push('큰 제목 + 짧은 텍스트'); }
  if (chars < 60) { s.closing += 0.15; s.cover += 0.1; }
  if (olItems.length >= 3 || (li.length >= 4 && li.length <= 8 && li.every(t => t.len <= 30))) { s.toc += 0.45; why.push('짧은 번호/목록 항목'); }
  if (li.length >= 2) { s.content += 0.35; why.push(`목록 ${li.length}`); }
  if (quote.length && quote.reduce((a, t) => a + t.len, 0) > chars * 0.4) { s.quote += 0.8; why.push('인용 블록'); }
  if (nums.length >= 2) { s.data += 0.6; why.push(`큰 숫자 ${nums.length}`); }
  if (media.some(x => ['canvas', 'svg'].includes(x.tag))) { s.data += 0.25; why.push('차트 후보(canvas/svg)'); }
  if (pairs.length >= 2 || cols) { s['two-col'] += 0.55; why.push('좌우 균형 블록'); }
  if (T.some(t => t.tag === 'table' || t.tag === 'td' || t.tag === 'th')) { s.data += 0.4; why.push('표'); }
  if (i > 0 && i < n - 1) { s.cover -= 0.3; s.closing -= 0.3; }
  const best = Object.entries(s).sort((a, b) => b[1] - a[1])[0];
  return { layout: best[0], score: +Math.min(1, Math.max(0, best[1])).toFixed(2), scores: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, +v.toFixed(2)])), why };
}
