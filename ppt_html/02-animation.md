# 02. 애니메이션 기법과 라이브러리

> 조사 기준일 2026-12-09 (KST). ✅ = 직접 확인(API·문서·로컬 실험), 📝 = 문서 서술, ⚠️ = 추정/주의. 날짜는 UTC 기준.

## 1. 라이브러리·기술 비교표

| 항목 | 라이선스 | ★ | 최신 버전 / 날짜 | 유지보수 | 용도·특징 |
|---|---|---:|---|---|---|
| **GSAP** ([gsap.com](https://gsap.com), [repo](https://github.com/greensock/GSAP)) | npm 필드: "Standard 'no charge' license" (저장소 LICENSE 필드는 GitHub API 상 없음) | 32,040 | 3.15.1 (npm, 2026-11-04) · `4.0.0-beta.5` (beta 태그, 2026-11-30) | 활발 | 타임라인, ScrollTrigger, **Flip**(FLIP 모프), **SplitText**(글자/단어 분할), MorphSVG 등 |
| **anime.js** ([animejs.com](https://animejs.com), [repo](https://github.com/juliangarnier/anime)) | MIT | 75,589 | **v5.0.0 (2026-12-01)**, npm 5.0.1 (2026-12-08) · v4.0.0은 2025-04-03 | 매우 활발 | `animate()`, `createTimeline()`, `stagger`, SVG 드로잉/모프, 스크롤 연동, WAAPI 래퍼 |
| **Motion** (구 Framer Motion) ([motion.dev](https://motion.dev), [repo](https://github.com/motiondivision/motion)) | MIT | 36,213 | npm `motion` 15.0.2 (2026-12-08) | 매우 활발 | 하이브리드(WAAPI+JS) 엔진, spring, layout 애니메이션(React), 일부 도구는 유료 Motion+ (📝) |
| **Lottie** (lottie-web [repo](https://github.com/airbnb/lottie-web)) | MIT | 32,854 | 5.13.0 (npm 2025-05-21), 기본 브랜치 마지막 커밋 2024-11-19 | 정체 | After Effects 벡터 애니메이션 재생. **dotLottie-web**(MIT, ★978, push 2026-12-07)가 활발 |
| **View Transitions API** ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API), [Chrome docs](https://developer.chrome.com/docs/web-platform/view-transitions)) | 웹 표준(브라우저 내장) | — | caniuse 전세계 사용률 93.33% | — | `document.startViewTransition()` + `view-transition-name` → 모프형 전환 |
| **CSS `@keyframes` / transitions** | 표준 | — | — | — | 입장/퇴장/강조 대부분, GPU 합성 가능 |
| **Web Animations API (WAAPI)** ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API)) | 표준 | — | — | — | JS 제어되는 `element.animate()`, FLIP 구현의 기본 도구 |
| **reveal.js** auto-animate / fragments | MIT | 72,726 | 6.0.2 (2026-09-10) | 활발 | 프레임워크 내장 모프·단계 애니메이션 |

## 2. GSAP — 라이선스 변경(Webflow 인수) 정리
- ✅ 라이선스 문서: <https://gsap.com/standard-license> — "Standard 'No Charge' License"(Webflow, 2025-04-30 시행, 2025-05-30 수정). 
- 핵심: **SplitText·MorphSVG 등 과거 Club 유료 플러그인을 포함해 무료**(상업 이용 포함). 금지: GSAP 으로 **Webflow 와 경쟁하는 노코드 시각 애니메이션 빌더를 만들어 사용자에게 제공**하는 경우. AI 생성 코드에서의 사용은 허용 서술.
- 우리 스킬 맥락: "사용자의 발표 자료를 만드는 코드 생성" 은 허용 범위에 해당한다고 읽히지만(⚠️ 법률 해석 아님) **GSAP 를 쓰는 템플릿을 배포하는 제품이 '애니메이션 빌더 툴'로 보이면 위험** → 기본 런타임은 GSAP 비의존으로 두고 GSAP 은 선택 모듈로 둘 것을 권장.
- 소스 공개 저장소의 license 필드가 비어 있다(✅ API) → 의존성 감사 도구가 "라이선스 없음"으로 오탐할 수 있음.
- 4.0 은 아직 `beta` 태그(4.0.0-beta.5). 안정 3.x(3.15.1)로 **핀 고정** 권장.
- 로컬 확인: GSAP 3.15.1 + Flip + SplitText (jsDelivr CDN) 로 `samples/gsap-flip-deck.html` 동작 ✅(글자 stagger 입장, Flip 으로 카드가 슬라이드 간 이동, `gsap.matchMedia()` 로 reduced-motion 대응).

## 3. anime.js — v4 → v5 주의
- 요청 문맥은 "v4" 였으나 확인 결과 **현재 안정 버전은 v5.0.0 (2026-12-01)**, npm 5.0.1(2026-12-08). v4.0.0 은 2025-04-03.
- v5 릴리스 노트(✅): 새 비주얼 에디터(animejs.com/editor), `muted` 파라미터, spring `stretch()`, `utils.parseColor()`, `engine.update(time)` 등. **Breaking changes**: 타이머/애니메이션/타임라인의 `duration` 이 read-only (→ `stretch()` 사용), `currentTime` 이 정수 ms 로 읽힘, `timeline.labels` 가 Object 상속 안 함, `computeDeltaTime()` 제거 등.
- 영향: LLM 이 학습한 v3/v4 코드 예시와 API 가 어긋날 수 있음 → 스킬에서 쓸 경우 버전(`animejs@5.0.1` 또는 `@4.x`)을 CDN URL 에 **명시 고정**하고, 간단한 `animate()`/`stagger` 위주로 제한.
- 이번 조사에서 anime.js 로 샘플을 만들어 실행해 보지는 않았다(**미확인**: v5 CDN ESM 번들 경로 동작).

## 4. Motion / Lottie
- Motion(MIT, ★36,213, 15.0.2): 프레임워크 중립 `animate()`, 스크롤, spring 지원. React 전용 `motion/react` 도 있음. 일부 고급 도구는 유료 Motion+ (📝, 상세 **미확인**). 슬라이드 스킬에서는 번들 크기/ESM 의존으로 단일 HTML 에는 과함 → 필요 시 CDN ESM 로 부분 사용.
- Lottie: After Effects 에서 내보낸 JSON 재생. **슬라이드 상 아이콘/일러스트 모션에 적합**하나 (1) 에셋 제작 필요, (2) lottie-web 은 2024-11-19 이후 기본 브랜치 커밋 없음, (3) PPTX 로 변환 불가(정지 이미지/GIF 만 가능, ⚠️ 우리 추정) → 선택 요소.

## 5. View Transitions API (모프 연출의 핵심)
- 지원(✅ caniuse 데이터, 2026-12-09 조회 · 전세계 93.33%): Chrome/Edge 111+, Opera 97+, **Safari 18.0+**(iOS 18.0+), **Firefox 144+**, Chrome Android 158. (Marp 문서는 "Safari 18.2+"로 적고 있어 서술이 다름 → 18.0 vs 18.2 는 **미확인 차이**; 안전하게 "18.x" 로 안내.)
- 사용 패턴(✅ 샘플 `animated-deck.html` 에서 검증): 
  1. 전환 직전 `outgoing` 요소에 `view-transition-name: hero` 를 부여, `startViewTransition(() => { 슬라이드 전환; incoming 요소에 같은 이름 부여 })`.
  2. 이름은 **문서 전체에서 유일**해야 하므로 활성 슬라이드의 요소에만 임시 부여.
  3. `::view-transition-group(hero) { animation-duration: .8s }` 로 이동/크기 변경 곡선 지정.
  4. 미지원 브라우저는 **WAAPI FLIP 폴백**(First 위치 측정 → 전환 → Last 측정 → `transform` 역보정 후 `animate`) — 샘플에 포함.
- ⚠️ 함정: 변환된 stage(`transform: scale`) 안에서도 동작하지만, `position: fixed`/`overflow:hidden` 클리핑, `border-radius` 보간(원 → 사각형)이 의도와 다를 수 있어 이미지 스냅샷 크로스페이드로 보일 수 있다. 우리 샘플은 모양(원/막대/둥근 사각)을 모프하는 중간 프레임을 헤드리스 Chrome 에서 캡처해 확인함(`samples/screenshots/animated-deck_morph-mid-transition.png`).

## 6. PPT 효과 → HTML 구현 매핑표

| PPT 효과 (분류) | HTML 구현(기본: CSS/WAAPI) | 라이브러리 옵션 | PPTX 로 되돌릴 때(03 문서) |
|---|---|---|---|
| **화면 전환**: 페이드/디졸브 | `opacity` 교차, `view-transition` 기본 cross-fade | — | `<p:fade/>`, `<p:dissolve/>` (네이티브) |
| 밀기(Push)/덮기(Cover)/당기기(Pull)/나타내기(Reveal) | 슬라이드 `translateX` 쌍방향, `z-index` 순서 | reveal `data-transition="slide"` | `<p:push dir>`, `<p:cover>`, `<p:pull>` (dom-to-pptx 클래스 `slide-transition-push` 등) |
| 줌(Zoom)/원/마름모/와이프 | `clip-path` 애니메이션, `scale` | GSAP | `<p:zoom>`, `<p:circle>`, `<p:wipe>` |
| **모프(Morph)** | View Transitions `view-transition-name`, FLIP, reveal `data-auto-animate` | GSAP Flip | `<p159:morph option="byObject">` — **dom-to-pptx 미지원**, XML 후처리 필요 (MS-PPTX 확인) |
| 갤러리·큐브·회전·문 등 3D 전환 | CSS 3D `perspective` + `rotateY` | impress.js 스타일 | dom-to-pptx 의 `slide-transition-*` 62개 중 일부(prism, doors, flip …) |
| **입장(Entrance)**: 나타내기/페이드/날아오기/닦아내기/확대/바운스/체커보드/랜덤 줄무늬 | `@keyframes` + `animation-delay` 스태거(`--i`), `clip-path` | anime/GSAP stagger | dom-to-pptx 입장 10종: `appear fade-in zoom-in fly-in wipe-in split-in wheel bounce-in checkerboard-in random-bars-in` → `presetClass="entr"` |
| **퇴장(Exit)** | 동일 키프레임 역방향, `animation-fill-mode: forwards` | 〃 | dom-to-pptx 퇴장 10종: `fade-out … random-bars-out` → `presetClass="exit"` |
| **강조(Emphasis)**: 펄스·스핀·색 변경·확대/축소·깜빡임 | `@keyframes` 무한/1회, `filter`, `scale` | 〃 | OOXML 스펙상 `presetClass="emph"` 존재(예: Spin id 3, Blink 14 — 서드파티 문서 확인) · **dom-to-pptx 는 미지원**(화이트리스트에 emphasis 없음) |
| **모션 경로** | `offset-path` + `offset-distance` 애니메이션, SVG 경로 따라가기 | GSAP MotionPath | `presetClass="path"`/`animMotion` (스펙 존재) · dom-to-pptx 미지원 |
| 텍스트 한 글자/단어씩 | SplitText(GSAP) 또는 직접 `<span>` 분할 + 스태거 | GSAP SplitText | PPT "문자 단위"는 `bldP`/`iterate` 로 가능하나 dom-to-pptx 미지원(⚠️) |
| 클릭마다 단계 | `[data-step]`·fragment | reveal fragment | `nodeType="clickEffect"` (dom-to-pptx `animate-trigger-on-click`), 직전과 같이/이후: `withEffect`/`afterEffect` |
| 숫자 카운트업·바 차트 성장·SVG 선 그리기 | JS 보간, `scaleX/Y`, `stroke-dashoffset` | anime.js, GSAP DrawSVG | PPTX 에서는 와이프/확대로 근사 |

## 7. 성능 가이드
- 📝 MDN·web.dev 문서 요지(이번에 FPS 실측은 하지 않음): 
  - **`transform` 과 `opacity`** 위주로 애니메이션(합성 레이어, 레이아웃/페인트 회피). `clip-path`, `filter` 는 제한적으로. `top/left/width/height/box-shadow` 변화는 지양. 
  - `will-change: transform, opacity` 는 **애니메이션 직전~직후에만** 설정(항상 켜두면 메모리 증가). 문서: <https://developer.mozilla.org/en-US/docs/Web/CSS/will-change>, <https://web.dev/articles/animations-guide>.
  - 한 슬라이드 동시 애니메이션 요소를 수십 개 이하로, 비활성 슬라이드는 `visibility:hidden` + 애니메이션 `paused`.
  - 큰 블러·그림자 중첩 금지. 큰 이미지는 `decoding="async"`, 사전 로드.
  - 1920×1080 스테이지 전체에 scale 이 걸리므로 텍스트 래스터라이징이 흐려질 수 있음 → `transform: scale()` 만 쓰고 `will-change: transform` 은 stage 에 상시 부여하지 않기(⚠️ 브라우저별 차이, 미측정).
- 이번 조사에서 FPS 를 **정량 측정하지는 않았다**(미확인). 스킬 단계에서 Playwright `trace`/Performance API 로 측정 과제.

## 8. 접근성: `prefers-reduced-motion`
- 표준: MDN `prefers-reduced-motion` (Baseline, 2020-01부터 주요 브라우저 지원) — 📝 MDN. 
- 필수 설계: ① `@media (prefers-reduced-motion: reduce)` 로 모든 입장 애니메이션을 **짧은 페이드(≤150ms)나 즉시 표시**로 대체, ② 모프/줌/패럴랙스 등 큰 이동은 끈다, ③ **수동 토글**(샘플은 `M` 키 + `html.reduce-motion` 클래스) 제공 — OS 설정을 못 바꾸는 발표 환경 대비, ④ 자동 재생·무한 루프 애니메이션은 제거, ⑤ JS 라이브러리는 `matchMedia('(prefers-reduced-motion: reduce)')` 로 분기(GSAP: `gsap.matchMedia()`; reveal: `transition:'none', autoAnimate:false`).
- ✅ 로컬 검증: 샘플 1(`animated-deck.html`)은 Puppeteer 로 `prefers-reduced-motion: reduce` 를 에뮬레이트했을 때 모프/stagger 가 짧은 페이드·즉시 전환으로 바뀌고 `no-preference` 로 되돌리면 복원됨을 확인. 샘플 2(reveal)·3(GSAP)은 reduced-motion 분기 코드를 넣었으나 **에뮬레이션 상태에서의 동작은 따로 검증하지 않았다(미확인)**.
- 추가: 키보드 조작·ARIA(`role="region"`, `aria-live` 슬라이드 번호 안내)를 샘플에 포함. 번쩍임(초당 3회 초과 플래시) 금지는 WCAG 2.x 의 일반 원칙(📝).

## 9. 권장 요약
1. **기본 레이어 = CSS `@keyframes` + `data-anim` 속성 + `--i` 스태거 + View Transitions(+WAAPI FLIP 폴백)**. 라이브러리 무의존으로 대부분의 PPT 효과를 커버(샘플 1).
2. **선택 레이어 = GSAP(Flip/SplitText) 또는 anime.js** — 복잡한 텍스트 분할·타임라인·스크럽이 필요할 때만, 버전 고정.
3. **PPTX 를 병행 산출하려면** 애니메이션 어휘를 dom-to-pptx 의 20개(입장 10+퇴장 10) + 전환 클래스로 제한한 "PPTX 호환 서브셋" 을 정의하고, 그 밖의 효과(모프·강조·경로)는 HTML 전용으로 둔다(→ 03, 05 문서).
