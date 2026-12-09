---
name: ppt-html-make
description: >-
  Make an animation-rich HTML presentation (PPT-style slides, 16:9 fixed 1920x1080, one self-contained .html file)
  from a topic, manuscript, or document, using a pre-defined design template id (20 built in) or a recommended one;
  validates the result and can export PDF or approximate PPTX. 발표자료·슬라이드·PPT·프레젠테이션을 애니메이션 HTML 로
  만들어 달라는 요청에 사용(템플릿 id 지정 또는 용도별 추천, 단일 HTML, 렌더 검증, PDF/PPTX 내보내기).
  Use for "발표자료 만들어줘", "PPT 만들어줘", "HTML 슬라이드", "make a slide deck/presentation".
license: MIT
compatibility: Requires Node.js 18 or newer (no npm packages). Optional - Chrome, Chromium or Edge for render checks, screenshots and PDF; npm network access once for dom-to-pptx (PPTX only); internet for web fonts (Korean system-font fallback offline). Written for OpenCode 2.x and Claude Code; also follows the Agent Skills standard for Codex, Gemini CLI and Cursor.
metadata:
  version: "0.1.0"
  repo: "corona89/my-ai-skill"
  spec: "ppt_html/SKILL_SPEC.md"
---

# ppt-html-make — 애니메이션 HTML 프레젠테이션 만들기

주제·원고·문서를 받아 **1920×1080 고정, 슬라이드 단위, 단일 HTML 파일**의 애니메이션 덱을 만든다.
디자인은 **템플릿 id**(내장 20종)로 고르고, 모델은 구성·문안·템플릿·모션 강도를 판단하며, 반복 작업(조립·검증·내보내기)은 스크립트가 한다.

## 0. 스킬 루트와 명령 형식

- **스킬 루트** = 이 `SKILL.md` 가 있는 폴더. 아래의 `scripts/…`, `references/…`, `assets/…` 는 모두 스킬 루트 기준이다.
- 스크립트는 항상 `node <스킬 루트>/scripts/ppt-html.mjs <명령>` 으로 실행한다(작업 디렉터리는 사용자 프로젝트 그대로).
- 스킬 루트를 모르면: OpenCode 2.x 는 스킬을 로드할 때 기준 디렉터리를 알려 주고, Claude Code 는 `${CLAUDE_SKILL_DIR}` 로 쓸 수 있다. 그래도 모르면 `ppt-html-make/SKILL.md` 를 파일 검색으로 찾는다(보통 `~/.agents/skills/ppt-html-make` 또는 `~/.claude/skills/ppt-html-make`).
- 모든 명령은 JSON 을 출력한다. 종료 코드: `0` 성공 · `1` 검증 실패(보고서 확인) · `2` 의존성 없음(**실패가 아니라 건너뜀** — 결과에 "생략"으로 명시) · `3` 입력 오류.

아래에서 `PH` 는 `node <스킬 루트>/scripts/ppt-html.mjs` 를 뜻한다.

## 1. 워크플로우 (W0~W8)

### W0 환경 점검
`PH doctor` 를 실행해 `capabilities` 를 확인한다.
- Node 18+ 가 없으면 → `references/manual-fallback.md` 절차로 직접 작성하고, "Node 18+ 를 설치하면 단일 파일·검증 가능"이라고 안내한다.
- Chrome 이 없으면 → build·정적 검증까지만 하고 "렌더 검증 생략(미검증)"을 결과에 적는다.

### W1 입력 정리 (질문은 한 번에 묶어 5개 이하)
원고/문서를 읽고 목적·청중·분량을 파악한다. 모르면 **한 번에** 묻는다:
1. 청중과 발표 시간(분) 2. 템플릿 id(없으면 W2 의 추천 3개 제시) 3. 모션 강도(calm / standard / max) 4. PPTX 파일도 필요한지 5. 넣을 이미지·로고 파일.

**질문할 수 없는 실행(비대화형)** 이면 기본값: 10분 → 10~12장, `standard`, 추천 1순위 템플릿, `pptx: false`, 출력 `./ppt-out/<slug>/`.
사용자가 "이 덱 스타일로" 라며 기존 HTML 덱을 주면 → 스킬 `ppt-html-templatize` 를 먼저 로드해 새 템플릿 id 를 만든 뒤 W2 로 돌아온다.

### W2 템플릿 결정
- 사용자가 id 를 주면 그대로 쓴다. 확인: `PH templates --show <id>`.
- 없으면 `PH templates --recommend "<용도·청중·분위기 요약>"` (PPTX 필요 시 `--pptx`) → 후보 3개와 이유를 보여 주고 1개를 제안한다.
- 전체 목록: `PH templates --list` 또는 `references/templates.md`. **id 는 목록에 있는 값만** 쓴다(모르는 id 는 build 가 실패하고 가까운 후보 3개를 알려 준다).
- PPTX 가 필요하고 `pptx_risk: high` 템플릿이면 손실 위험을 알리고 저위험 대안을 함께 제시한다.

### W3 아웃라인
슬라이드마다 **한 문장 메시지 · 레이아웃 · 핵심 수치**를 정한다. 대화형이면 사용자에게 확인받는다.
레이아웃 7종: `cover` `toc` `content` `two-col` `data` `quote` `closing` (+ 탈출구 `custom`). 슬롯과 분량 한도는 `references/layouts.md`.

### W4 deck.json 작성
1. `PH init "<발표 제목>" --template <id>` → `./ppt-out/<slug>/deck.json` 골격 생성(기존 폴더는 덮어쓰지 않고 `-2` 를 붙임).
2. 그 파일을 편집해 슬라이드를 채운다. 스키마·예시: `references/deck-json.md`, 완성 예: `assets/examples/deck.sample.json`.
3. `PH build <deck.json> --check-spec` 로 스키마를 검사하고 오류 메시지대로 고친다.

### W5 단일 HTML 빌드
`PH build <deck.json>` → 같은 폴더에 `deck.html`(이미 있으면 `deck-2.html`). 런타임·테마 CSS/JS 가 인라인되고 웹폰트만 CDN 링크로 남는다.
이미지는 기본적으로 `assets/` 로 복사되고, `--embed-images` 면 data URI 로 인라인된다. build 는 정적 검증을 함께 돌린다.

### W6 검증 (최대 3회 수정 루프)
`PH validate <deck.html> --level render --shots <폴더>/screens`
- `errors` 가 있으면 고쳐서 다시 build → validate (최대 3회). 오버플로는 문장을 줄이거나 슬라이드를 나눈다.
- `warnings`(대비·28px 미만·웹폰트 미로드 등)는 결과 보고에 요약한다.
- 이미지를 볼 수 있는 모델이면 `screens/*.png` 를 열어 시각 품질(겹침·빈 공간·가독성)을 직접 확인한다.
- 오프라인 발표가 예상되면 `--offline` 으로 폴백 폰트에서도 넘치지 않는지 확인한다.

### W7 전달
파일 경로, 조작 키(→ ␣ 다음 · ← 이전 · F 전체화면 · M 모션 줄이기), URL 옵션 `?export`(정지·세로 나열) · `?reduce`(모션 줄이기), 검증 결과, 알려진 제한을 알린다.
선택: `PH shots <deck.html> --contact-sheet` 로 한 장짜리 미리보기를 만든다.

### W8 내보내기 (요청 시에만)
- PDF: `PH export <deck.html> --pdf`
- PPTX(옵트인): 먼저 "PPTX 는 근사 변환이라 모프·블러·글로우·배경 패턴 등이 손실될 수 있다"고 알린 뒤 `PH export <deck.html> --pptx`. dom-to-pptx 가 없으면 종료 코드 2 와 설치 명령이 나온다 → 사용자 동의 후 `--install-deps`(사용자 캐시에만 설치). 자세히: `references/export.md`.

## 2. 반드시 지킬 규칙

- **지어내기 금지**: 원고에 없는 수치·고유명사·인용을 만들지 않는다. 수치가 없으면 되묻거나 KPI 에 `"example": true`(예시 배지)를 붙인다. 템플릿 미리보기의 가상 회사 데이터는 재사용하지 않는다.
- **분량 한도**: 제목 ≤ 28자(최대 2줄, 줄바꿈은 `\n`), 불릿 ≤ 6개·각 ≤ 40자, KPI ≤ 4개, 본문 글자 ≥ 28px, 슬라이드당 입장 애니메이션 ≤ 8개(standard). 넘치면 슬라이드를 나눈다.
- **모션 강도**: 기본 `standard`. 사용자가 "애니메이션 극대화/화려하게"를 요청할 때만 `max`. 정의는 `references/animation.md`.
- **PPTX 호환** (`"pptx": true`): PPTX 와 1:1 인 L1 애니메이션만 쓴다(스크립트가 L2 를 자동 대체하고 경고).
- **출력 위치**: 기본 `./ppt-out/<slug>/`. 기존 파일은 덮어쓰지 않는다. 사용자 레포의 다른 위치(`docs/` 등)는 건드리지 않는다.
- **이미지·로고**: 사용자가 준 파일만 쓴다(`content` 의 `image` 슬롯 또는 `custom`). 대체 텍스트를 넣는다.
- **custom 슬라이드**: `<section class="slide" data-layout="…">` 계약을 지키고 `<script>`·인라인 `animation` 스타일·텍스트 의사요소를 쓰지 않는다(validate 가 막는다).
- **접근성**: 정지 모드에서 모든 정보가 보여야 한다(모션만으로 정보 전달 금지). reduced-motion 은 런타임이 처리한다.
- 의존성이 없어 건너뛴 기능은 실패로 숨기지 말고 "생략(사유)"으로 보고한다.

## 3. 결과 보고 형식

1. 산출물 경로(`deck.html`, 선택 `deck.pdf`/`deck.pptx`, `screens/`)
2. 템플릿 id·강도·슬라이드 수
3. 검증 결과: 정적/렌더 통과 여부, 남은 경고 요약, 생략한 검증과 사유
4. 조작 방법과 알려진 제한(PPTX 근사, 웹폰트는 인터넷 필요 등)

## 4. 참고 파일 (필요할 때만 읽는다)

| 파일 | 내용 |
|---|---|
| `references/workflow.md` | 단계별 상세, 질문 정책, 비대화형 기본값, 체인(templatize) |
| `references/deck-json.md` | deck.json 스키마 전체와 예시 |
| `references/layouts.md` | 레이아웃 7종 마크업 계약·슬롯·분량 |
| `references/animation.md` | 역할 토큰·애니메이션 20종·전환·모프·강도 프리셋·L1/L2 |
| `references/templates.md` | 템플릿 20종 카탈로그(생성물) |
| `references/export.md` | PDF/PPTX 내보내기와 위험 고지 문구 |
| `references/manual-fallback.md` | Node 를 못 쓸 때 수동 절차 |
| `references/troubleshooting.md` | 자주 나는 오류와 해결, CLI 별 메모(OpenCode 2.x · Claude Code) |
