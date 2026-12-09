# 레이아웃 7종 · 모션 프리셋 대응

## 레이아웃 분류 (`lib/layout.mjs`)
`data-layout` 속성이 있으면 그대로. 없으면 점수(0~1)로 고르고 근거(`why`)를 남긴다. **최종 확정은 모델**(src-shots 확인).
| 레이아웃 | 주요 신호 |
|---|---|
| cover | 첫 슬라이드, 큰 제목 + 짧은 텍스트 |
| closing | 마지막 슬라이드, 짧은 텍스트 |
| toc | 번호 목록 3개 이상 또는 짧은 항목 4~8개 |
| content | 목록 2개 이상(기본값) |
| two-col | 폭이 비슷한 좌우 블록 쌍 / 좌우 텍스트 분포 |
| data | 큰 숫자 2개 이상, canvas/svg 차트, 표 |
| quote | 인용 블록이 텍스트의 40% 이상 |

표현할 수 없는 슬라이드(코드 전용·iframe·전체 이미지 배경·자유 배치 도형)는 가장 가까운 레이아웃으로 근사하고 report 에 "표현 한계"로 적는다.
관측되지 않은 레이아웃은 `needs_review: layout:<이름>(미관측)` — 모델이 기본값을 확인한다.

## 모션 프리셋 (`lib/motion.mjs`, 첫 프레임 → 최근접)
| 첫 프레임 | 프리셋 |
|---|---|
| `steps()` 이징 | type |
| blur 필터 | blur-in |
| clip-path inset | wipe-up / wipe-right |
| scaleX(0) / scaleY(0) | grow-x / grow-y |
| 회전 + 확대축소 | stamp |
| scale < 0.6 / < 1 | pop / zoom-in |
| +Y 이동(≥70px / 그 외) | rise / fade-up |
| −Y 이동(바운스 이징 / 그 외) | drop / fade-down |
| +X 이동 | fade-left (오른쪽에서 들어옴 — deck.css 키프레임 기준) |
| −X 이동 | fade-right |
| opacity 만 | fade |

역할(kicker/title/body/card/chart/quote/deco)별 최빈 프리셋 → `--anim-<역할>`. duration 중앙값 → `--dur`.

### reveal.js
- 전환: `transition` 설정 → none/fade/slide/convex/concave/zoom 을 런타임 `--transition`(none·fade·slide·zoom)으로.
- fragment 클래스(덱 전체 수집): fade-up→fade-up, fade-in→fade, grow→pop, zoom-in→zoom-in, fade-left/right 등 방향 대응.
