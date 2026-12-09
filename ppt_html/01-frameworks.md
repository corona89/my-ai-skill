# 01. HTML 슬라이드 프레임워크 비교

> 조사 기준일: 2026-12-09 (KST). 스타·릴리스·커밋 날짜는 `gh api` / `npm view` 로 그날 직접 확인한 값이며, 날짜는 API가 주는 UTC 기준 날짜다(KST와 최대 1일 차이).
> 확인하지 못한 값은 **미확인** 으로 표기했다. 라벨 규칙: ✅ = 이번 조사에서 직접 확인(API/문서/로컬 실험), 📝 = 문서·README 서술을 읽고 정리, ⚠️ = 추정·주의.

## 1. 한눈에 보기

| 프레임워크 | 라이선스 | ★ | 최근 릴리스 | 기본 브랜치 최근 push | 유지보수 | 고정 캔버스 기본값 |
|---|---|---:|---|---|---|---|
| [reveal.js](https://github.com/hakimel/reveal.js) | MIT | 72,726 | 6.0.2 (2026-09-10) | 2026-09-30 | 활발 | `width/height` 기본 설정, 균일 스케일(✅ 코드 확인) |
| [Slidev](https://github.com/slidevjs/slidev) | MIT | 49,781 | v53.2.1 (2026-11-29) | 2026-11-29 | 매우 활발 | `aspectRatio 16/9`, `canvasWidth 980` |
| [impress.js](https://github.com/impress/impress.js) | MIT | 38,153 | v2.0.0 (2022-07-22) | 2026-07-23 | 릴리스 정체, 커밋은 간헐적 | 무한 3D 캔버스 + `width 1920/height 1080` 기준 스케일 |
| [Spectacle](https://github.com/FormidableLabs/spectacle) | MIT | 10,201 | spectacle@10.2.4 (2026-10-27) | 2026-12-08 | 활발 | 기본 테마 크기 1366×768 (16:9) |
| [Marp](https://github.com/marp-team/marp) (Marpit/Core/CLI) | MIT | 12,834 (marp-cli 3,965 / marpit 1,403) | marp-cli v4.5.1 (2026-09-06), marpit v3.2.3, marp-core 4.4.0 | 2026-11-07 (marp 모노 저장소) | 활발 | 1280×720 기본 (CSS `section` 크기) |
| [WebSlides](https://github.com/webslides/WebSlides) | MIT | 6,327 | 1.5.0 (2017-09-16) | 2022-12-10 | **사실상 중단** | 고정 캔버스 개념 없음(뷰포트 반응형) — 확인한 한도에서 |
| [Shower](https://github.com/shower/shower) | GitHub API `NOASSERTION` (LICENSE.md 텍스트는 MIT) | 4,880 | 미확인 | 2026-12-08 | 활발 | 16:9 기본 여부 **미확인** |
| [DeckTape](https://github.com/astefanutti/decktape) (PDF 도구) | MIT | 2,442 | v3.17.0 (2026-10-19) | 2026-11-09 | 활발 | (프레임워크 아님, 03 문서 참고) |

## 2. 프레임워크별 상세

### reveal.js — "프레임워크로 가려면 1순위"
- 출처: <https://revealjs.com> · <https://github.com/hakimel/reveal.js> · 라이선스 MIT · ★72,726 · 6.0.2(2026-09-10).
- 고정 캔버스: `Reveal.initialize({ width:1920, height:1080, margin:0, minScale, maxScale })` 로 논리 캔버스를 지정하고, 창 크기에 맞춰 **균일 스케일**(레터박스)한다. 우리 샘플 `samples/reveal-autoanimate.html` 에서 ✅ 확인(`margin:0`, `minScale 0.1`, `maxScale 3`).
- 슬라이드 단위 넘김: 가로/세로 `<section>` 중첩, 방향키·스페이스·PageUp/Down·터치 스와이프·오버뷰(ESC)·URL 해시. fragments(`class="fragment"`)로 클릭 단위 단계 애니메이션.
- 애니메이션: `data-transition`(slide/fade/convex/concave/zoom/none), **Auto-Animate**(`data-auto-animate` + `data-id`)로 두 슬라이드 사이 같은 요소를 자동 보간 → PPT의 Morph 와 가장 유사한 내장 기능(✅ 샘플로 중간 프레임 확인).
- 내보내기: `?print-pdf` + 브라우저 인쇄 또는 DeckTape. 발표자 노트(스피커 뷰) 내장.
- 장점: 성숙도·생태계·문서, 플러그인(마크다운, 하이라이트, 수식), 프레임워크 자체는 순수 JS(빌드 불필요, CDN 가능).
- 단점: 기본 CSS 가 "웹 문서형"이라 PPT식 절대 배치(1920×1080 좌표)를 쓰려면 `section` 패딩/`center:false` 를 직접 손봐야 함(샘플에서 `padding:120px 160px` 필요했음). Auto-Animate 는 같은 요소 매칭 규칙(텍스트·`data-id`)에 의존, 복잡한 레이아웃에서는 예측이 어려움. PPTX 로 구조 보존 내보내기는 없음.

### Slidev — "개발자 대상 마크다운+Vue, 내보내기 풍부"
- 출처: <https://sli.dev> · MIT · ★49,781 · v53.2.1(2026-11-29).
- 캔버스: `aspectRatio: 16/9`, `canvasWidth: 980`(논리 폭, 내부는 CSS 스케일). 슬라이드 단위 + `v-click` 단계, `view-transition`(View Transitions API 기반 전환) 지원, Motion 통합(`@vueuse/motion`) 등 📝.
- 내보내기: `slidev export` → PDF/PNG/**PPTX(이미지)**; `--format pptx-editable` 은 네이티브 도형으로 내보내되 일부 요소는 여전히 그림(📝 문서 서술, 우리가 직접 돌려보지는 않음).
- 장점: 코드 하이라이트·Monaco·LaTeX·다이어그램·테마 생태계, 에이전트가 마크다운 한 파일만 쓰면 되므로 AI 생성에 친화적, 빌드/호스팅(SPA) 지원.
- 단점: Node 빌드 체인(Vite/Vue) 필요 → "단일 HTML 파일" 결과물과 거리가 있음. 슬라이드를 임의 1920×1080 절대 좌표로 설계하기보다는 레이아웃 시스템(UnoCSS)에 맞춤. 버전 번호 변동이 빠름(v53대) — 핀 고정 필요.

### Marp (Marpit / Marp Core / Marp CLI) — "문서 중심, 변환이 강점"
- 출처: <https://marp.app> · MIT · marp-cli v4.5.1(2026-09-06), marpit v3.2.3, marp-core 4.4.0.
- 캔버스: 테마 CSS 의 `section { width:1280px; height:720px }` 가 기본(16:9). 브라우저 출력은 슬라이드를 `<svg>` 래핑해 스케일(📝).
- 전환: Marp CLI 의 bespoke 템플릿이 View Transitions 로 슬라이드 전환·**morph**(`view-transition-name`)를 지원(📝), `prefers-reduced-motion` 에서는 fade 로 강제(📝).
- 내보내기: HTML / PDF / PPTX(이미지) / `--pptx-editable`(실험적, LibreOffice 필요, 발표자 노트 미지원 — 📝).
- 장점: 마크다운+CSS 만으로 간단, 변환 파이프라인 안정적, VS Code 확장.
- 단점: 요소 단위 애니메이션/fragment 가 약함(전환 중심). 표현력을 높이려면 HTML/CSS 를 마크다운에 섞어야 함.

### Spectacle — "React 팀용"
- 출처: <https://github.com/FormidableLabs/spectacle> · MIT · ★10,201 · spectacle@10.2.4(2026-10-27), push 2026-12-08.
- 기본 테마 크기 1366×768 을 스케일, `<Appear>`/`Stepper` 로 단계 애니메이션, MDX 지원, 슬라이드 단위 라우팅(📝).
- 단점: React 빌드 필요, 단일 HTML 결과물 부적합, 스킬이 생성할 코드량이 큼.

### impress.js — "무한 캔버스 3D(Prezi 스타일)"
- 출처: <https://impress.js.org> · MIT · ★38,153 · v2.0.0(2022-07-22, npm 1.1.0은 2022-06), 기본 브랜치 push 2026-07-23.
- 슬라이드를 3D 공간(x/y/z/rotate/scale)에 배치하고 카메라가 이동하는 방식. 설정 `width 1920/height 1080`, `maxScale 3`(📝). "슬라이드 단위 넘김"은 되지만 **고정 16:9 슬라이드 스테이지가 아니라 공간 전환 모델**이다.
- 장점: 줌/회전/원근 카메라 전환이 내장(모프보다 화려한 "공간 이동").
- 단점: PPTX 로 의미 매핑 불가, 릴리스 정체, 접근성/reduced-motion 직접 처리 필요(⚠️ 우리 판단).

### WebSlides / Shower
- WebSlides: MIT · ★6,327 · 마지막 릴리스 1.5.0(2017-09-16), 마지막 push 2022-12-10 → **중단 상태**. 스킬 기반으로 채택하지 않는 것을 권장.
- Shower: ★4,880 · 라이선스 필드 `NOASSERTION`(LICENSE.md 본문은 MIT — ✅ 파일 확인은 못 함, **미확인**으로 취급) · push 2026-12-08. 단순·가벼움. 16:9 기본·릴리스 날짜는 **미확인**.

## 3. 16:9 고정 캔버스를 만드는 방법 (프레임워크 공통 패턴)

| 방식 | 설명 | 장점 | 단점 |
|---|---|---|---|
| **A. 고정 스테이지 + `transform: scale`** (reveal.js·우리 샘플 방식) | 1920×1080 `div` 를 만들고 `scale = min(vw/1920, vh/1080)` 로 통째 축소/확대, 중앙정렬(레터박스) | 모든 요소가 정확히 같은 비율로 유지(픽셀 단위 디자인·PPTX 좌표 매핑에 유리), 애니메이션 좌표 일관 | 아주 작은 화면에서 글자가 같이 작아짐, `getBoundingClientRect` 값에 스케일 보정 필요 |
| B. CSS `aspect-ratio:16/9` + `vw/cqw` 단위 | 컨테이너 쿼리 단위로 반응형 조정 | 선명한 벡터 렌더, 글자 크기 상대화 | 모든 크기를 `cqw` 로 써야 해 실수 쉬움, PPTX 좌표 변환이 번거로움 |
| C. `<svg viewBox="0 0 1920 1080">` 래핑 (Marp) | SVG 가 스케일 담당 | 스케일 자동 | `foreignObject` 렌더 편차(Safari 등), 텍스트 선택·접근성 주의 |

**권장**: A. 실제 우리 샘플은 `#stage {position:absolute; left:50%; top:50%; margin:-540px 0 0 -960px; transform: scale(var(--s))}` 형태이며, `--s` 를 `resize` 때 JS 로 갱신한다(✅ 헤드리스 Chrome 에서 여러 뷰포트로 확인). 슬라이드는 `visibility`/`opacity` 로 전환(`display:none` 은 View Transition/측정 문제).

## 4. 슬라이드 넘김(stepping) 구현 요소

| 기능 | reveal.js | Slidev | Marp(bespoke) | 직접 구현(샘플) |
|---|---|---|---|---|
| 키보드 ← → ␣ PgUp/PgDn Home/End | ✅ 내장 | ✅ | ✅ | ✅ |
| 단계(fragment/click) | `fragment` | `v-click` | 제한적(📝) | `[data-step]` |
| 터치 스와이프 | ✅ | ✅ | ✅ | ✅ (구현함) |
| URL 해시 딥링크 | ✅ | ✅ | ✅ | ✅ |
| 전체화면 | `F` | `F` | 버튼 | `F` |
| 발표자 노트/발표자 뷰 | ✅ | ✅ | PDF/HTML 일부 | ❌(스킬 확장 과제) |
| 인쇄(PDF) CSS | `?print-pdf` | export | `--pdf` | `@page {size:1920px 1080px}` |

## 5. 결론 (프레임워크 선택)
1. **자체 제작 런타임(제로 의존 단일 HTML)** vs **reveal.js** 가 최종 후보. 이유: 둘 다 고정 캔버스 스케일 모델이며, 스킬이 "한 파일 산출→브라우저에서 즉시 재생"을 보장하기 쉽다. 상세 선택은 `05-recommendation.md`.
2. Slidev/Marp 는 "마크다운 → 다양한 포맷 변환"이 필요한 경우의 대안(특히 PPTX/PDF 내보내기가 내장).
3. WebSlides 는 비권장(중단), impress.js 는 "공간 이동 연출"이 목적일 때만, Spectacle 은 React 프로젝트일 때만.

## 6. 검증 한계 (이 문서)
- 표의 ★/라이선스/릴리스/push 날짜 = ✅ API 확인값. 📝 로 표시한 기능 서술(Slidev `v-click`/Monaco, Marp SVG 래핑·bespoke 전환, Spectacle `Appear`/MDX, impress.js 3D 속성)은 공식 문서 요지에 근거하되 **이번에 코드를 돌려 재검증하지 않았다**.
- Shower 의 릴리스 날짜·16:9 기본값, WebSlides 의 고정 캔버스 유무(소스 일부만 확인)는 **미확인**.
- 실제로 돌려본 것: reveal.js 6.0.2(CDN) 샘플, 자체 제작 런타임 샘플. Slidev/Marp/Spectacle/impress.js 는 설치·실행하지 않았다.
