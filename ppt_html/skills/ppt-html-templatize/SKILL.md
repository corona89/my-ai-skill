---
name: ppt-html-templatize
description: >-
  Reverse-templatize an existing HTML slide deck (ppt-html-make output, reveal.js, or generic single-page HTML slides)
  into a new ppt-html design template - extracts design tokens (colors, fonts, type scale, spacing, shapes, motion),
  maps them to the 7 runtime layouts, renders a preview, compares source vs generated screenshots and registers the
  template so ppt-html-make can use it as template id. 기존 HTML 발표자료의 디자인을 "템플릿으로 만들어줘",
  "이 덱 스타일로 템플릿 추출", "reveal.js 테마를 ppt-html 템플릿으로" 같은 요청에 사용(값만 추출, 출처·라이선스 확인 필수).
license: MIT
compatibility: Requires Node.js 18 or newer (no npm packages) and Chrome, Chromium or Edge for rendering and comparison (without a browser it falls back to a low-confidence static draft). Written for OpenCode 2.x and Claude Code; also follows the Agent Skills standard. Pairs with the ppt-html-make skill.
metadata:
  version: "0.1.0"
  repo: "corona89/my-ai-skill"
  spec: "ppt_html/SKILL_SPEC.md#8"
---

# ppt-html-templatize — 기존 HTML 덱 → 새 템플릿 (역방향 템플릿화)

이미 있는 HTML 슬라이드 덱에서 **디자인 값만**(색·폰트·크기·간격·모양·모션 성격) 뽑아 `ppt-html-make` 가 바로 쓰는
템플릿 폴더(`theme.css` · `template.json` · `preview.html` …)를 만든다. **원본 문구·코드·이미지·로고는 옮기지 않는다.**

## 0. 스킬 루트와 명령 형식
- **스킬 루트** = 이 `SKILL.md` 가 있는 폴더. `scripts/…`, `references/…`, `assets/…` 는 모두 여기 기준.
- 실행: `node <스킬 루트>/scripts/templatize.mjs <명령>` (아래 `TZ`). 작업 디렉터리는 사용자 프로젝트 그대로 둔다.
- 스킬 루트를 모르면: OpenCode 2.x 는 스킬 로드 시 기준 디렉터리를 알려 주고, Claude Code 는 `${CLAUDE_SKILL_DIR}`. 그래도 모르면 `ppt-html-templatize/SKILL.md` 를 파일 검색.
- 모든 명령은 JSON 을 출력. 종료 코드 `0` 성공(final) · `1` 검증 미달(draft) · `2` Chrome 없음(정적 저신뢰 draft) · `3` 입력 오류.
- 기본 위치: 작업 파일 `./.ppt-html/work/<해시6>/`, 템플릿 `./.ppt-html/templates/<id>/` (ppt-html-make 가 자동으로 읽는 곳).

## 1. 워크플로우 (T0~T8)

### T0 출처·허가 확인 — **반드시 먼저, 한 번에 묻는다**
`TZ detect <deck.html>` 로 어댑터·슬라이드 수·라이선스 힌트를 본 뒤 사용자에게 묻는다(최대 4개):
1. 이 덱은 **본인(소속 조직) 소유이거나 사용 허락**을 받았나요?
2. 아니라면 라이선스는? (MIT·Apache-2.0·BSD·CC0·CC-BY 등 허용 라이선스면 출처 표기와 함께 '차용')
3. 템플릿 이름·용도·분위기(없으면 제안) 4. 다크 모드 버전도 필요한가요?

분류(스크립트가 강제한다 — `references/licensing.md`):
| 답 | 옵션 | 처리 |
|---|---|---|
| 본인 소유/허락 | `--attest` | **자체** |
| 허용 라이선스 확인 | `--kind 차용 --license MIT --source-name … --source-url … --copyright …` | **차용** + `NOTICE` 자동 생성 |
| 모름·불명·비허용 | (없음) | **참고** 강제: 값 추출은 하되 비교 이미지(원본 화면)를 템플릿 폴더에 남기지 않음, 20자 연속 일치 검사 |

라이선스를 사용자가 확인해 주지 않았는데 `--attest` 나 `--kind 차용` 을 임의로 붙이지 않는다.

### T1~T4 감지·렌더·측정·초안 (스크립트)
`TZ extract <deck.html>` — 어댑터 자동 선택(`ours` · `reveal` · `generic`; Marp/Slidev 는 v1 에서 generic 으로 처리하고 경고),
1920×1080 정규화 렌더(비 16:9 는 경고 + 레터박스 보정), 최대 12장 층화 표본, computed style 측정,
OKLab 색 군집 → 역할 배정, 크기 스케일, 레이아웃 분류, 모션 후보. 슬라이드를 못 찾으면 `--selector "<css>"` 를 사용자와 확인해 다시 실행.
`.pptx` 는 v1 미지원 → PowerPoint 에서 HTML/PDF 로 내보낸 뒤 쓰라고 안내(D-13).

### T5 해석·편집 (모델)
`TZ propose --id <kebab> --name … --name-en … --use … --mood … <출처 옵션>` → `<work>/template-spec.json`.
모델이 확인·편집할 것(`references/template-spec.md`):
- `needs_review`(미관측 레이아웃, 저신뢰 항목)와 `similar_bundled`(기존 템플릿과 용도 중복) 검토 — 중복이면 사용자에게 알린다.
- id/이름에 **원본 회사·제품·행사명 금지**(브랜드 토큰 검사가 막는다).
- 폰트는 OFL 등 오픈 폰트로 대체된 결과 확인, 모션 역할은 정해진 프리셋 이름만.
- `layout_css` 는 `.slide[data-layout]` 하위 선택자·허용 속성만(`url(`·`@import` 등 금지).

### T6~T7 생성·검증 (스크립트 + 모델 보정)
`TZ generate` → `TZ verify`. 또는 한 번에 `TZ run <deck.html> <propose 옵션>`(자동 보정 최대 3회).
- 검증은 원본 슬라이드 텍스트를 넣은 **parity 덱**과 원본을 나란히 찍어 M1(팔레트 ΔE)·M2(밝기 구조)·M3(텍스트 상자 IoU)·M4(크기 비율)·M5(모션)·M6(대비)를 잰다(`references/verification.md`).
- 70% 이상 쌍 통과 + 대비·넘침 OK → `status: final`, 아니면 `draft`. draft 여도 템플릿은 쓸 수 있으나 **보고서에 draft 와 이유를 그대로 적는다.**
- 보정이 필요하면 spec 을 고치고 `TZ generate --force && TZ verify` 를 다시(최대 3회).

### T8 보고 (모델)
`<out>/<id>/report.md` 를 요약해 알린다: 분류(자체/차용/참고), status·통과 수, 대체된 폰트, 표현 못 한 요소(코드·iframe·이미지 배경 등), NOTICE 여부, 그리고 사용법:
> ppt-html-make 에서 `"template": "<id>"` (프로젝트의 `.ppt-html/templates` 를 자동 탐색, 다른 곳이면 `--templates-dir <out>`).

## 2. 빠른 예
```bash
TZ="node <스킬 루트>/scripts/templatize.mjs"
$TZ doctor
$TZ detect talk/index.html
$TZ run talk/index.html --attest --id ink-grid --name "잉크 그리드" --name-en "Ink Grid" --use "사내 기술 공유" --mood "단정 · 선명"
# 차용 예(reveal.js 데모, MIT)
$TZ run reveal/demo.html --kind 차용 --license MIT --source-name "reveal.js demo" --source-url "https://github.com/hakimel/reveal.js" --copyright "Copyright (C) 2011-2024 Hakim El Hattab" --id charcoal-sky --name "차콜 스카이" --name-en "Charcoal Sky" --use "기술 발표" --mood "어두움 · 대담"
```

## 3. 하지 말 것
- 원본 문장·CSS·이미지·로고·폰트 파일 복사(값만 옮긴다). 원격 리소스 URL 을 theme.css 에 넣기.
- 출처 확인 없이 `--attest`/`--kind 차용` 지정. `provenance.json` 에 경로·URL 기록(스크립트는 해시만 남긴다).
- draft 를 final 이라고 보고하기.

## 4. 참고 문서 (필요할 때만 읽기)
- `references/workflow.md` — 단계별 명령·산출물·작업 폴더 구조
- `references/extraction.md` — 측정 항목 → 테마 변수 매핑, 색 군집·역할 규칙
- `references/mapping.md` — 레이아웃 7종 분류와 모션 프리셋 대응표
- `references/verification.md` — M1~M6 지표, 합격선, 자동 보정
- `references/licensing.md` — 자체/차용/참고, 브랜드 토큰, 20자 일치 검사, NOTICE
- `references/adapters.md` — ours/reveal/generic 어댑터, 선택자 지정, 비 16:9
- `references/template-spec.md` — `template-spec.json` 필드(스키마: `assets/schema/template-spec.schema.json`)
- `references/manual-fallback.md` — Node/Chrome 이 없을 때 수동 절차
- `references/templates.md` — 내장 템플릿 목록(중복 점검용)
