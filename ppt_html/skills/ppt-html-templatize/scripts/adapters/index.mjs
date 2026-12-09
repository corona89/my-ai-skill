// 어댑터 선택(T1). marp·slidev 는 v1 에서 구조 세부 미확인 → generic 휴리스틱으로 처리하고 경고(기획서 §8.1).
import ours from './ours.mjs';
import reveal from './reveal.mjs';
import { makeGeneric } from './generic.mjs';
export function getAdapter(name) {
  if (name === 'ours') return Object.create(ours);
  if (name === 'reveal') return Object.create(reveal);
  if (name === 'marp') return makeGeneric('marp', 'Marp 출력 구조는 v1 에서 미확인 — generic 휴리스틱으로 측정(낮은 신뢰도)');
  if (name === 'slidev') return makeGeneric('slidev', 'Slidev SPA 는 v1 에서 미확인 — 슬라이드가 DOM 에 모두 있지 않으면 측정 실패(PDF/정적 HTML 내보내기 후 재시도 권장)');
  return makeGeneric('generic');
}
export const ADAPTERS = ['ours', 'reveal', 'marp', 'slidev', 'generic'];
