# 애니메이션 사양

## 어휘
| 층위 | 값 |
|---|---|
| 역할 토큰 `data-anim` | `kicker` `title` `body` `card` `chart` `quote` `deco` — 템플릿 변수 `--anim-<역할>` 로 해석되므로 템플릿을 바꾸면 모션 성격도 바뀐다 |
| 명시 이름(20종) | `fade` `fade-up` `fade-down` `fade-left` `fade-right` `zoom-in` `pop` `blur-in` `wipe-right` `wipe-up` `flip-up` `glitch` `stamp` `type` `grow-x` `grow-y` `drop` `skew-in` `pixel` `rise` |
| 순서·타이밍 | `--i`(등장 순번), 막대 `--j`, 변수 `--dur`(.8s) `--stagger`(90ms) `--delay-base`(120ms) `--dist`(48px) |
| 단계 공개 | `data-step` — → 키마다 하나씩 |
| 카운트업 | `data-count="1284" data-suffix="억"` |
| 슬라이드 전환 | `--transition` 또는 슬라이드별 `data-transition`: `fade` `slide` `rise` `zoom` `wipe` `none` (View Transitions, 미지원 브라우저는 즉시 전환) |
| 모프 | 인접 슬라이드의 같은 `data-morph` 값 요소가 위치·크기를 이어 간다(히어로 도형 `hero`) |
| 모드 | `?export` 정지·세로 나열 / `?reduce` 모션 줄이기 / 인쇄 CSS `@page 1920px 1080px` |

알 수 없는 이름은 validate 가 오류로 잡는다(런타임은 조용히 fade-up 으로 처리하므로).

## L1 (PPTX 호환) / L2 (HTML 전용)
| 층 | 이름 | PPTX 변환 |
|---|---|---|
| L1 12종 | fade, fade-up/down/left/right, zoom-in, wipe-right, wipe-up, grow-x, grow-y, drop, rise | 거의 1:1 |
| L2 8종 | blur-in, glitch, type, pop, stamp, flip-up, pixel, skew-in | 근사(손실) |

`"pptx": true` 또는 `calm` 이면 L2 는 자동으로 L1 으로 대체된다: blur-in→fade, glitch→fade, type→wipe-right, pop→zoom-in, stamp→zoom-in, flip-up→fade-up, pixel→fade, skew-in→fade-right.

## 강도 프리셋 (`intensity`)
| 항목 | calm | standard (기본) | max ("극대화" 요청 시) |
|---|---|---|---|
| `--dur` 배율 / `--stagger` | ×0.8 / 60ms | 템플릿 값 | ×1.15 / 120ms |
| 단계 공개 | 끔 | 불릿 ≥4 | 불릿 ≥3 |
| 모프 | 끔 | hero(표지·목차·인용·마무리 인접 시) | hero + 모든 히어로 도형 입장 모션 |
| 슬라이드 전환 | 템플릿 기본 | 템플릿 기본 | slide/rise/zoom 순환(섹션 또는 슬라이드마다) |
| L2 효과 | 금지(대체) | 템플릿 범위 | 허용(`pptx:false` 일 때) |
| 슬라이드당 총 입장 시간 상한 | 2.0s | 3.0s | 3.5s |
| 동시 모션 요소 상한 | 6 | 8 | 12 |

validate 는 "마지막 요소의 지연 + 지속 시간"이 상한을 넘거나 요소 수가 많으면 경고한다.

## 접근성
- `prefers-reduced-motion` / `M` 키 / `?reduce` → 모든 입장 애니메이션 0.15s 페이드, 카운터 즉시 최종값, 전환 없음.
- 정지·인쇄 모드에서는 애니메이션 없이 모든 정보가 보인다.
- 깜빡임: 점멸 계열 키프레임(glitch 등)은 투명도가 한 번만 0→1 로 바뀌며 반복 점멸이 없다(테스트 `motion-safety` 로 확인, 초당 3회 기준).
