# deck.json 스키마 (ppt-html.deck/v1)

```jsonc
{
  "schema": "ppt-html.deck/v1",
  "title": "2026년 4분기 경영 실적 보고",   // <title> 과 꼬리말 기본값
  "short_title": "4Q 경영 보고",            // 선택: 꼬리말용 짧은 제목
  "footer": null,                          // 선택: 꼬리말 문구, false 면 꼬리말 없음
  "lang": "ko",
  "template": "corporate-navy",            // templates --list 의 id 만
  "intensity": "standard",                 // calm | standard | max
  "pptx": false,                           // true 면 L1(PPTX 호환) 모션만, 고위험 템플릿 경고
  "transition": null,                      // null=템플릿 기본, 또는 fade|slide|rise|zoom|wipe|none
  "vars": { "--accent": "#0a7cff" },       // 선택: CSS 변수 덮어쓰기(theme.css 는 그대로)
  "slides": [ /* 아래 */ ],
  "slide_overrides": { "3": { "anim": { "title": "wipe-right" } } }   // 선택: 슬라이드 번호(1부터)별 모션 덮어쓰기
}
```

## 텍스트 규칙
- 모든 텍스트는 HTML 이스케이프된다. 허용 서식은 줄바꿈 `\n` 과 `**굵게**` 뿐이다.
- 제목은 28자 이내, 길면 `\n` 으로 2줄까지.

## 슬라이드 공통 선택 필드
| 필드 | 뜻 |
|---|---|
| `kicker` | 제목 위 작은 머리말(cover/content/two-col/data/closing/toc) |
| `anim` | `{ 역할: 애니메이션 이름 }` 이 슬라이드만 덮어쓰기. 역할: kicker title body card chart quote deco |
| `transition` | 이 슬라이드로 들어올 때의 전환(fade slide rise zoom wipe none) |
| `section` | `true` 면 새 섹션 시작(max 강도의 전환 순환 기준) |

## 레이아웃별 필드

| layout | 필수 | 선택 |
|---|---|---|
| `cover` | `title` | `kicker`, `subtitle`, `meta`(문자열 배열, 예 `"**발표** 홍길동"`) |
| `toc` | `items`(문자열 배열, ≤8) | `title`(기본 "목차"), `kicker`(기본 "Contents") |
| `content` | `title`, `bullets` | `callout {tag?, text}` 또는 `image {src, alt, caption?}`, `steps`(true/false: 클릭마다 불릿 공개) |
| `two-col` | `title`, `cols`(정확히 2개 `{h, bullets[]}`) | — |
| `data` | `title`, `kpis` 또는 `bars` | `kpis[] {value, suffix?, label, example?}`(≤4), `bars[] {label, v(0~100)}` 또는 `{label, value}`(최댓값 기준 자동 비율), `source`(출처 한 줄), `chart_label` |
| `quote` | `quote` | `cite` |
| `closing` | `title` | `kicker`, `subtitle` |
| `custom` | `html`(`<section class="slide" data-layout="…">…</section>`) | — |

- `bullets` 항목은 문자열 또는 `{ "strong": "요점", "text": "설명" }`.
- `kpis.value` 가 숫자면 카운트업 애니메이션이 붙는다(`1,284` 처럼 쉼표 가능). 숫자가 아니면 그대로 표시.
- `steps` 를 생략하면 강도 규칙(standard: 불릿 4개 이상, max: 3개 이상)으로 단계 공개가 정해진다.

## 예시
- 완성 예: `assets/examples/deck.sample.json`
- 골격: `assets/examples/deck.skeleton.json` (`PH init` 이 복사)

## 검사
`PH build deck.json --check-spec` → `{ ok, errors[], warnings[] }`. 오류(필수 필드·알 수 없는 레이아웃/애니메이션·KPI 5개 이상 등)는 빌드를 막고, 경고(긴 제목·불릿 수 등)는 알려만 준다.
