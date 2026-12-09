# 04. 참고 예제 · 레퍼런스 덱 · 디자인 가이드 · 기존 AI 슬라이드 스킬

> 조사 기준일 2026-12-09 (KST). ✅ = API/파일을 직접 열어 확인, 📝 = 문서/README 서술, ⚠️ = 우리 추정·권장. 날짜는 UTC 기준.

## 1. 기존 AI 슬라이드 생성 스킬/OSS (가장 중요한 선행 사례)

| 프로젝트 | 라이선스 | ★ | 최근 push | 핵심 접근 | 우리에게 주는 시사점 |
|---|---|---:|---|---|---|
| [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) | MIT | 34,113 | 2026-06-23 | 제로 의존 단일 HTML. SKILL.md 에 **"Fixed 16:9 Stage (NON-NEGOTIABLE)" — 모든 덱을 1920×1080 캔버스로 만들고 전체를 뷰포트에 맞춰 스케일**, `prefers-reduced-motion` 지원 명시, 3단계 스타일 미리보기→선택→생성, 12개 스타일 프리셋(`STYLE_PRESETS.md`), `viewport-base.css`(필수 고정 스테이지 CSS), `animation-patterns.md`(분위기→애니메이션 매핑), PPTX→HTML 변환 모드(Phase 4), PDF 내보내기(슬라이드를 1920×1080 PNG 로 캡처 → 18장 ≈ 20MB, 1280×720 로 줄이면 50~70% 감소 — ✅ SKILL.md) | **우리 스킬의 사실상 직접 선례.** 고정 스테이지·밀도 모드·미리보기 선택 UX 를 그대로 참고하되, "PPTX 호환 서브셋" 개념과 PPTX 내보내기는 없음 |
| [lewislulu/html-ppt-skill](https://github.com/lewislulu/html-ppt-skill) ("HTML PPT Studio") | MIT | 9,382 | 2026-09-14 | 24 테마·31 레이아웃·**27개 CSS 입장 애니메이션(`data-anim`)** + **20개 canvas FX(`data-fx`, 슬라이드 진입 시 자동 초기화/이탈 시 정리)**, 헤드리스 Chrome PNG 렌더 스크립트, 쇼케이스 덱 (✅ SKILL.md) | "한 클래스 = 한 입장 효과" 어휘 설계, FX 런타임의 생명주기 관리 방식 참고 |
| [Akxan/ppt-agent-skill](https://github.com/Akxan/ppt-agent-skill) | MIT | 255 | 2026-11-18 | 6단계 파이프라인(조사→개요→기획→HTML 설계→**HTML→SVG→PPTX 후처리**), 26 스타일·18 차트(순수 HTML/CSS/SVG, JS 런타임 없음). **`scripts/pptx_motion.py`(215줄): python-pptx 가 못 하는 `p:transition`·`p:timing` 입장 애니메이션을 lxml 로 직접 생성** — fade/push/wipe/cover/split/zoom/dissolve 전환. 모듈 주석: "PowerPoint 2010+ 인식, WPS/Keynote/Google Slides 지원은 불완전", `presetID` 는 애니메이션 창에 표시되는 이름에만 영향 (✅ 파일 확인) | **PPTX 애니메이션 후처리의 가장 좋은 참조 구현**(dom-to-pptx 대안/보완). 도입 시 라이선스(MIT)·한자 주석 확인 |
| [bluedusk/html-slides](https://github.com/bluedusk/html-slides) | MIT | 103 | 2026-11-02 | Claude 스킬로 HTML 슬라이드+발표자 노트 생성, 전용 "HTMLSlides app" 으로 재생 (📝 설명) | 발표자 노트 UX 참고 |
| [arcsin1/oh-my-ppt](https://github.com/arcsin1/oh-my-ppt) | Apache-2.0 | 2,830 | 2026-12-07 | 로컬 우선·오프라인 HTML 슬라이드 생성 앱 (📝 설명) | 앱 형태 사례 |
| [JeffeyChou/maliang-deck](https://github.com/JeffeyChou/maliang-deck) | **AGPL-3.0** | 8 | 2026-10-08 | DSL 우선 접근(📝 이름·설명 기준) | AGPL 이라 코드 차용 불가에 가까움(⚠️), 아이디어 참고만 |
| [anthropics/skills — pptx](https://github.com/anthropics/skills/tree/main/skills/pptx) | Apache-2.0 (`LICENSE.txt` ✅) | 205,935 (저장소) | 2026-12-04 | pptxgenjs 생성 + 기존 deck 의 XML 언팩/편집 + `validate.py`·`thumbnail.py`·`add_slide.py`·`clean.py`·`apply_theme.js` | 스킬 구조/QA 스크립트 구성의 모범. "Create=pptxgenjs, Edit=XML, Read=텍스트추출" 분기 |
| [0xRafie/nextslide](https://github.com/0xRafie/nextslide) | 미확인 | 미확인 | 미확인 | gh api 404 → 존재/상태 **미확인** | 목록에서 제외 |
| Gamma (상용) | 상용 | — | — | 카드(slide) 기반 문서/덱 + AI 생성. 도움말 확인 사항(✅ WebFetch): PDF/PNG/PPTX/Google Slides 내보내기, 내보낸 결과는 **Present Mode 기준**, 표는 네이티브 편집 가능 표로 내보냄, Google Sheets 차트는 정적 이미지로 내보냄, 폰트 임베딩 용량 한도 ~64MB. 애니메이션의 PPTX 내보내기 여부는 이번에 **미확인** | "AI → 레이아웃 카드 → 다포맷 내보내기" 제품 모델을 참고. 내부 프롬프트는 비공개(미확인) |

### 이 사례들에서 뽑은 공통 설계 패턴
1. **고정 1920×1080 + 통째 스케일** (frontend-slides, html-ppt-skill 샘플).
2. **애니메이션 어휘를 이름 있는 클래스/속성 세트로 한정** (`data-anim="fade-up"` 27종 등) → 프롬프트·검증·변환(PPTX 매핑)이 쉬워짐.
3. **스타일 프리셋을 먼저 보여주고 선택**(3개 미리보기) → 일관된 디자인 시스템.
4. **밀도 모드/오버플로 규칙**(콘텐츠가 1080px 안에 안 맞으면 슬라이드 분할) — frontend-slides.
5. **후처리 레이어 분리**: 생성(HTML) / 내보내기(PDF·PPTX) / QA(스크린샷·validate).

## 2. 참고용 데모/레퍼런스 덱 (URL 접속 ✅ HTTP 200)
- reveal.js 데모 덱 — <https://revealjs.com/demo/> (fragments, auto-animate, 전환 종류 총람)
- Slidev 쇼케이스 — <https://sli.dev/resources/showcases>, 테마 갤러리 — <https://sli.dev/resources/theme-gallery>
- Slidev View Transition 문서 — <https://sli.dev/features/view-transition>
- impress.js 공식 데모 — <https://impress.js.org/>
- Spectacle — <https://nearform.com/open-source/spectacle/>
- Marp — <https://marp.app/> (Marp 갤러리 `gallery.marp.app` 은 접속 실패 000: 미확인)
- View Transitions 공식 가이드 — <https://developer.chrome.com/docs/web-platform/view-transitions>
- 로컬 샘플 3종 → `samples/` (README 참고)
- 직접 확인하지 못한 항목: Codrops/CodePen 류 "애니메이션 슬라이드" 데모, Apple Keynote/PowerPoint 모프 템플릿 갤러리 — **미확인**

## 3. 16:9 디자인 가이드 (스킬 프롬프트에 넣을 만한 규칙)

> 아래 수치는 **우리 권장 휴리스틱(⚠️)** 이며, 근거가 확인된 부분은 따로 표시했다.

### 3.1 캔버스와 단위
- 논리 캔버스 **1920×1080 px** 고정(비율 16:9). PPTX 변환 시 1px = 0.375pt(10in×5.625in 슬라이드) 또는 0.5pt(13.333in×7.5in)로 환산된다(계산, ✅ dom-to-pptx 출력은 9144000×5143500 EMU=10in×5.625in 확인; PptxGenJS 기본 `LAYOUT_16x9` 도 10"×5.625" — Anthropic 스킬 문서 ✅).
- 안전 여백(마진): 좌우 **120~160px**, 상하 **80~100px** (프로젝터 가장자리 크롭 대비 — Microsoft 가이드에 "일부 프로젝터는 가장자리를 자른다" ✅ 언급).

### 3.2 타이포그래피
- **근거(✅ Microsoft Support)**: "18pt 보다 작은 글자는 피하라, 큰 방에서는 더 크게", "Arial/Calibri 같은 단순한 폰트", "가늘거나 장식적인 폰트 지양", "한 줄 짧은 문장·최소 텍스트", "배경은 은은하게, 고대비".
- 환산: 18pt = 13.333in 슬라이드 기준 **36px**, 10in 슬라이드 기준 **48px** → 1920×1080 에서 **본문 최소 40px, 권장 44~56px**, 캡션 ≥ 32px (⚠️).
- 제목 72~120px, 표지 타이틀 120~180px, 수치 강조(KPI) 160~280px (⚠️).
- 줄 길이 한글 기준 한 줄 ≤ 25~30자, 한 슬라이드 ≤ 6줄/40단어 안팎 (⚠️ 권장, 출처 없음).
- 한글 폰트: **Pretendard**(웹 폰트 CDN, 오픈 라이선스; 샘플이 사용) 또는 시스템 폴백 `"Noto Sans CJK KR","Malgun Gothic",sans-serif`. PPTX 로 내보낼 때는 수신자 PC 에 폰트가 없을 수 있어 **PPTX 용 폰트를 Malgun Gothic/Arial 등으로 한정**하거나 임베딩 옵션 확인(⚠️, 미검증).
- 숫자는 `font-variant-numeric: tabular-nums` (카운트업 흔들림 방지).

### 3.3 레이아웃·그리드
- 12컬럼 그리드(예: 마진 160px, 거터 40px → 컬럼 폭 약 99px)로 설계하면 PPTX 좌표 매핑이 단순 (⚠️ 권장).
- 슬라이드 유형 라이브러리: 표지 / 섹션 구분 / 한 문장 선언(Big statement) / 2단 비교 / 3-카드 / 큰 숫자 / 타임라인 / 이미지 풀블리드+캡션 / 표 / 차트 / 마무리·Q&A — 한 슬라이드 = 하나의 메시지.
- 콘텐츠가 1080px 안에 안 맞으면 **줄이거나 슬라이드를 분할** (frontend-slides 규칙 ✅).
- 대비: 본문 텍스트 대 배경 명도 대비 WCAG AA(일반 텍스트 4.5:1) 이상 (📝 WCAG 일반 기준).

### 3.4 모션 디자인 규칙 (분위기 매핑 — frontend-slides `animation-patterns.md` ✅ 요약 + 우리 보강)
| 분위기 | 모션 | 시간/곡선 |
|---|---|---|
| 프로페셔널/기업 | 빠르고 절제된 페이드/슬라이드 | 200~300ms, ease-out |
| 시네마틱/드라마틱 | 느린 페이드(1~1.5s), 큰 스케일 전환, 패럴랙스 | 800~1500ms |
| 테키/미래적 | 글리치/스크램블 텍스트, 그리드 리빌, 글로우 | 300~600ms |
| 플레이풀 | 바운스(스프링), 둥실 부유 | 500~800ms |
| 차분/미니멀 | 아주 느리고 미세한 이동, 여백 | 600~1000ms |
| 에디토리얼 | 텍스트 스태거 리빌, 이미지-텍스트 상호작용 | 400~700ms, 스태거 60~100ms |
- 한 슬라이드 입장 애니메이션 **총 길이 ≤ 2초**, 요소 수 ≤ 6~8 그룹, 한 번에 하나의 "주인공" 모션 (⚠️ 권장).
- 슬라이드 전환은 덱 전체에서 **1~2종만** 일관되게 사용, 모프는 "같은 요소가 의미를 이어갈 때" 한정.
- 모든 모션은 `prefers-reduced-motion` + 수동 토글 대응(02 문서).

## 4. 프롬프트 설계 사례(스킬 SKILL.md 구성 참고)
- frontend-slides: Phase 0 모드 감지(새 덱/PPT 변환/수정) → Phase 1 콘텐츠 발견 질문 → Phase 2 스타일 미리보기 3개 → Phase 3 생성 → Phase 5 전달 → Phase 6 공유·내보내기. "NON-NEGOTIABLE" 규칙 블록으로 고정 스테이지를 못 박는 방식 ✅.
- html-ppt-skill: 템플릿 주도 — "one layout file = one page type, one animation class = one entry effect" ✅.
- Anthropic pptx: 표(작업→접근법), 스크립트 표, "footgun" 체크리스트, 작성 후 `validate.py` 실행 규칙 ✅.
- 우리 스킬 권장: **(a) 불변 규칙 블록 (b) 어휘 사전(애니메이션/전환/레이아웃 이름) (c) 워크플로우 단계 (d) 산출물/검증 체크리스트 (e) 템플릿 파일(런타임 HTML)** — 05 문서에서 구체화.

## 5. 미확인 항목 (이 문서)
- 0xRafie/nextslide 존재·상태, Gamma 의 PPTX 애니메이션 내보내기, Marp 갤러리 접속 불가 원인.
- bluedusk/html-slides, oh-my-ppt, maliang-deck 의 내부 동작(README/설명 수준만 확인).
- 디자인 수치(폰트 크기·글자 수·12컬럼 값)는 권장 휴리스틱이며 외부 표준 근거는 Microsoft 가이드(≥18pt, 고대비, 단순 폰트)와 WCAG 일반 기준뿐.
