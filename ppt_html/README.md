# ppt_html — "애니메이션을 극대화한 PPTX 형식 HTML 프레젠테이션" 스킬 사전 조사

- 조사 시점: **2026-12-09 (KST)** · 레포: `corona89/my-ai-skill` (private) · 위치: `ppt_html/`
- **스킬 구현(2026-12-09 KST)**: [`skills/ppt-html-make/`](skills/ppt-html-make/SKILL.md) · [`skills/ppt-html-templatize/`](skills/ppt-html-templatize/SKILL.md)(기존 HTML 덱 → 새 템플릿, 시연 [`screenshots/templatize/`](screenshots/templatize/)) — 설치는 [`install/README.md`](install/README.md), 구현 메모는 [`skills/IMPLEMENTATION_NOTES.md`](skills/IMPLEMENTATION_NOTES.md), 기획서는 [`SKILL_SPEC.md`](SKILL_SPEC.md), 테스트 `node tests/run.mjs`, 스크린샷 [`screenshots/make/`](screenshots/make/).
- 성격(아래 조사 문서): 스킬 **제작 전 자료 조사**. 스킬/제품 코드는 만들지 않았고, 근거 확인을 위한 샘플 HTML 3종과 내보내기 실험 파일만 포함한다.
- 요구 사양: 16:9 고정 캔버스(1920×1080) · 슬라이드 단위 넘김 · 애니메이션 극대화 · 가능하면 PPTX 호환
- 표기 규칙: ✅ = `gh api`/`npm view`/WebFetch/로컬 실험으로 이번에 직접 확인 · 📝 = 공식 문서·README 서술을 읽은 것(재현은 안 함) · ⚠️ = 추정/권장 · **미확인** = 확인 실패
- 날짜는 API 의 UTC 기준(KST 와 최대 1일 차이).

## 목차
| 문서 | 내용 |
|---|---|
| [01-frameworks.md](01-frameworks.md) | reveal.js·Slidev·impress.js·Spectacle·Marp·WebSlides 비교, 16:9 고정 캔버스 스케일 방식, 슬라이드 넘김 |
| [02-animation.md](02-animation.md) | GSAP(라이선스 변경)·anime.js(v5)·Motion·Lottie·View Transitions·CSS/WAAPI, **PPT 효과→HTML 매핑표**, 성능, 접근성 |
| [03-pptx-export.md](03-pptx-export.md) | PptxGenJS·python-pptx·dom-to-pptx·Slidev/Marp export 비교, **로컬 실험(네이티브 전환/애니메이션 XML 생성)**, Morph XML, PDF 내보내기 |
| [04-references-design.md](04-references-design.md) | 기존 AI 슬라이드 스킬(frontend-slides 등), 참고 덱, 16:9 디자인 가이드, 프롬프트 설계 사례 |
| [05-recommendation.md](05-recommendation.md) | 권장 스택, 듀얼 어휘 설계, 스킬 구조/워크플로우 제안, 다음 단계, 위험 |

## 샘플 (`samples/`)
| 파일 | 설명 | 의존성 |
|---|---|---|
| [animated-deck.html](samples/animated-deck.html) | **무의존 런타임**: 1920×1080 스케일링(레터박스), 키보드/클릭/스와이프/해시 내비, 입장 애니메이션(stagger), 단계 공개, 카운터·바·SVG 드로잉, **View Transitions 모프(+WAAPI FLIP 폴백)**, `prefers-reduced-motion` + `M` 키 토글, 인쇄 CSS(PDF 5p) | 선택적 Pretendard 폰트 CDN |
| [reveal-autoanimate.html](samples/reveal-autoanimate.html) | reveal.js 6.0.2 (jsDelivr) 의 1920×1080, Auto-Animate 모프, fragments | CDN |
| [gsap-flip-deck.html](samples/gsap-flip-deck.html) | GSAP 3.15.1 + Flip + SplitText (jsDelivr), 글자 stagger·Flip 이동, `gsap.matchMedia` | CDN |
| [dom-to-pptx-export/](samples/dom-to-pptx-export/) | `export-test.html`(2슬라이드, dom-to-pptx 클래스 어휘) + `export.js`(Puppeteer 로 PPTX 생성) | `npm i dom-to-pptx@2.1.3 puppeteer-core` |
| [screenshots/](samples/screenshots/) | 헤드리스 Chrome 캡처(모프 중간 프레임 등), LibreOffice 렌더 | — |

실행: HTML 은 그냥 브라우저로 열기. 조작 키 — `→ ␣ PageDown Enter` 다음 / `← PageUp Backspace` 이전 / `Home End` / `F` 전체화면 / `M` 모션 줄이기 토글. 

## 핵심 요약 (상세는 각 문서)
1. **프레임워크**: 고정 캔버스 모델(통째 `scale`)은 reveal.js(★72,726, MIT, 6.0.2)와 자체 런타임이 적합. Slidev/Marp 는 변환·내보내기 중심 대안, WebSlides 는 2017 이후 릴리스 없음(비권장), impress.js 는 공간 이동형.
2. **애니메이션**: 기본은 CSS `@keyframes` + View Transitions(모프) + WAAPI FLIP 폴백. GSAP 은 현재 "No Charge" 라이선스로 SplitText/Flip 포함 무료지만(노코드 애니메이션 빌더 경쟁 금지) 선택 모듈로. anime.js 는 현재 **v5.0.0(2026-12-01)** 이며 v4 대비 breaking change 가 있어 버전 고정 필수.
3. **PPTX**: PptxGenJS·python-pptx 는 애니메이션/전환 API 가 없다(✅). **dom-to-pptx 2.1.3 만** 입장 10 + 퇴장 10 효과와 전환 62클래스를 네이티브 `p:timing`/`p:transition` 으로 생성(✅ 직접 실행·XML 검증). Morph·강조·모션경로는 자동 변환 불가 → XML 후처리 또는 HTML 전용.
4. **권장 스택**: 무의존 단일 HTML 런타임(1920×1080) + CSS/View Transitions 어휘, GSAP 선택, PDF=Playwright, PPTX=dom-to-pptx "호환 서브셋"(+이미지 PPTX 폴백), QA=Playwright 스크린샷·reduced-motion 에뮬레이션.
5. **선행 사례**: frontend-slides(★34k, MIT)는 고정 1920×1080 스테이지를 "NON-NEGOTIABLE" 로 규정, html-ppt-skill 은 `data-anim` 27종, ppt-agent-skill 은 `pptx_motion.py` 로 PPTX 전환/애니메이션 XML 을 직접 생성(참조 구현).

## 직접 검증한 것 / 못 한 것
| ✅ 검증함 | ⛔ 미확인 |
|---|---|
| 샘플 3종 헤드리스 Chrome 동작(스케일, 키 내비, 모프 중간 프레임, 콘솔 에러 0), CDN 응답 200 | Safari/Firefox 에서의 샘플 동작, 모바일 실기기 |
| 샘플 1 의 reduced-motion 에뮬레이션, PDF 5페이지 1440×810pt | 샘플 2·3 의 reduced-motion 에뮬레이션 동작 |
| dom-to-pptx 로 PPTX 생성 → XML 에 `p:transition`·`p:timing`(entr/exit) 확인, python-pptx·LibreOffice 로 열림 | **PowerPoint/Keynote/Google Slides 에서의 실제 재생**, wipe 의 `presetID=10` 표기 |
| 각 저장소 ★/라이선스/릴리스/push 날짜, npm 버전·게시일 | Shower 릴리스·16:9 기본, Slidev/Marp editable-PPTX 실출력, Morph XML 삽입 실동작, FPS 실측 |
