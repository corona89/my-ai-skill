# 레이아웃 7종 — 마크업 계약

빌드 스크립트가 아래 구조로 만든다. `custom` 슬라이드를 직접 쓸 때도 이 계약을 지킨다(런타임 CSS 가 이 클래스에 맞춰져 있다).

| id | 이름 | 구조 | 분량 한도 |
|---|---|---|---|
| cover | 표지 | `section.slide[data-layout=cover] > .hero-shape.pos-cover[data-morph=hero] + .kicker + h1.title.hero + p.subtitle + .meta` | 제목 ≤28자×2줄, 부제 1~2줄 |
| toc | 목차 | `… > .kicker + h2.title + ol.toc > li > span.num + span` | 항목 ≤8 (2열) |
| content | 본문 | `… > h2.title + .row > ul.bullets + aside.card.callout` | 불릿 ≤6, 각 ≤40자 |
| two-col | 2단 비교 | `… > h2.title + .cols > .card*2 (h3 + ul.bullets)` | 열마다 불릿 ≤5 권장 |
| data | 데이터 | `… > h2.title + .kpis > .kpi.card*N (.v[data-count][data-suffix] + .l) + .bars[data-anim=chart] > .bar[style=--v:NN;--j:N] > i + b` | KPI ≤4, 막대 ≤12 |
| quote | 인용 | `… > .hero-shape.pos-quote + blockquote.quote > span.qmark + 텍스트 + .cite` | 2~3줄 |
| closing | 마무리 | `… > .hero-shape.pos-closing + .kicker + h1.title.xl + p.subtitle` | 짧은 문구 |

공통:
- 꼬리말 `.foot > span + span[data-page]` (페이지 번호는 런타임이 채움)
- 애니메이션 대상은 `data-anim="<역할 또는 이름>"` + `style="--i:N"`(등장 순서)
- 단계 공개는 `data-step`(→ 키마다 하나씩)
- `aria-label` 을 슬라이드마다 둔다

## custom 슬라이드 규칙
- 루트는 반드시 `<section class="slide" data-layout="(7종 중 하나)" aria-label="…">`.
- 금지: `<script>`, 인라인 `animation:` 스타일, 슬라이드 안 `<style>` 의 텍스트 의사요소(`content: "…"`).
- 1920×1080 안에 들어가야 한다(validate render 가 오버플로를 잡는다). 본문 글자 28px 이상.
