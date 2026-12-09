# template-spec.json (모델 편집용 중간 파일)

스키마: `assets/schema/template-spec.schema.json` (`"schema": "ppt-html.template-spec/v1"`).

| 필드 | 설명 | 편집 |
|---|---|---|
| id | 소문자 kebab-case ≤ 40자, 원본 브랜드 단어 금지 | 모델 |
| name / name_en / use / mood | 표시 이름·용도·분위기(각 1~80자) | 모델 |
| origin | kind(자체/차용/참고), method, attested, adapter, sources[{name,license,url,copyright}] | 스크립트(분류 규칙 강제) |
| variables | 런타임 CSS 변수 → 값. 알 수 없는 변수·`url(`·`expression`·`@import`·`{};<>` 금지 | 모델 가능 |
| fonts | [{family, license(OFL/Apache/MIT), css(https)}] | 모델 가능 |
| layout_css | [{selector, props}] — `.slide[data-layout="…"]` 하위 + 런타임 구조 클래스, 허용 속성만 | 모델 가능 |
| animation | roles{kicker,title,body,card,chart,quote,deco → 프리셋}, transition, dur | 모델 가능 |
| layout_map | 원본 슬라이드별 레이아웃·점수·근거 | 모델이 확정 |
| needs_review | 확인할 항목 | 모델 |
| similar_bundled | 용도·색이 비슷한 내장 템플릿 | 참고 |
| notes_for_report | 보정·대체 내역 | 참고 |

편집 후 `TZ generate --force` 가 다시 검사한다(오류가 있으면 종료 코드 3 과 errors 목록).
