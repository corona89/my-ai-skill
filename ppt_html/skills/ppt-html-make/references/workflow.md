# 워크플로우 상세

`PH` = `node <스킬 루트>/scripts/ppt-html.mjs`

## 단계 요약

| 단계 | 모델이 할 일 | 스크립트 | 산출물 | 실패 시 |
|---|---|---|---|---|
| W0 환경 점검 | `doctor` 결과로 가능한 기능 파악 | `PH doctor` | 기능 플래그 | Node 없음 → `manual-fallback.md` |
| W1 입력 정리 | 목적·청중·분량 파악, 질문은 한 번에 ≤5개 | — | 요구사항 메모 | 비대화형 → 기본값 |
| W2 템플릿 결정 | id 지정 우선, 없으면 추천 3개 중 1개 제안 | `templates --list/--show/--recommend` | 템플릿 id + 이유 | 모르는 id → 가까운 3개 |
| W3 아웃라인 | 슬라이드별 한 문장 메시지·레이아웃·핵심 수치 | — | outline | — |
| W4 deck.json | 슬롯 채우기, 강도 프리셋, 예외만 명시 | `init`, `build --check-spec` | `deck.json` | 오류 메시지대로 수정 |
| W5 빌드 | — | `build deck.json` | `deck.html` | — |
| W6 검증 | 결과 해석·수정(최대 3회) | `validate --level render --shots` | 보고서·스크린샷 | Chrome 없음 → 정적만, "렌더 검증 생략" |
| W7 전달 | 경로·조작 키·제한 안내 | `shots --contact-sheet`(선택) | 안내문 | — |
| W8 내보내기 | PPTX 위험 고지 후 진행 | `export --pdf/--pptx` | pdf/pptx | 의존성 없음 → 안내 후 건너뜀 |

## 분량 기준 (D-19)
- 발표 시간 1분 ≈ 1장. 10분 → 10~12장(표지·목차·마무리 포함). 시간 정보가 없으면 10~12장.
- 원고가 길면(30장 이상 분량) 섹션별로 나누고 사용자에게 분할안을 먼저 보여 준다.

## 질문 정책
- 질문은 **한 번에 묶어서** 최대 5개. 답이 없거나 비대화형이면 아래 기본값을 쓰고, 기본값을 썼다는 사실을 결과에 적는다.

| 항목 | 기본값 |
|---|---|
| 청중·시간 | 일반 청중, 10분(10~12장) |
| 템플릿 | `templates --recommend` 1순위 |
| 강도 | `standard` |
| PPTX | 만들지 않음 |
| 이미지 | 쓰지 않음 |
| 출력 | `./ppt-out/<slug>/` |

## 레이아웃 고르기 힌트
- 첫 장 `cover`, 마지막 `closing`. 5장 이상이면 2번째에 `toc`.
- 비교 → `two-col`, 숫자 2~4개 → `data`(KPI), 추이 → `data`(bars), 핵심 문장 → `quote`, 나머지 → `content`.
- 같은 레이아웃이 3장 넘게 연속되면 `quote`·`data` 로 리듬을 준다.
- `cover`·`toc`·`quote`·`closing` 이 서로 붙어 있으면 히어로 도형이 모프로 이어진다(standard 이상).

## 체인
- "이 덱처럼/이 스타일로" + 기존 HTML 덱 → 스킬 `ppt-html-templatize` 를 로드해 새 템플릿을 만든 다음, 결과 id 로 W2 부터 진행.
- 템플릿 위치 우선순위: `--templates-dir` → 환경변수 `PPT_HTML_TEMPLATES` → `./.ppt-html/templates/` → `~/.ppt-html/templates/` → 스킬 번들.

## 수정 요청 대응
- 문안·순서 변경: deck.json 만 고치고 다시 build(새 파일 `deck-2.html` 이 생김. 덮어쓰려면 사용자 동의 후 `--force`).
- 디자인 변경: `template` id 교체 또는 `vars` 로 색만 덮어쓰기(`{"--accent": "#0a7cff"}`).
