# 03. PPTX 호환(HTML → PPTX)과 PDF 내보내기

> 조사 기준일 2026-12-09 (KST). ✅ = 직접 확인(API·소스·로컬 실험), 📝 = 문서 서술, ⚠️ = 추정. 날짜는 UTC 기준.
> 핵심 질문: "애니메이션을 극대화한 HTML" 을 PPTX 로도 줄 수 있는가? → **일부만 가능**. 이미지 기반 PPTX 는 애니메이션이 0, 편집 가능한 PPTX 는 dom-to-pptx 가 유일하게 네이티브 입장/퇴장/전환 XML 을 생성(✅ 실험), Morph·강조·경로는 어느 도구도 자동 생성하지 않음.

## 1. 도구 비교

| 도구 | 라이선스 | ★ | 최근 릴리스 / 커밋 | 방식 | 애니메이션·전환 보존 |
|---|---|---:|---|---|---|
| **dom-to-pptx** ([repo](https://github.com/atharva9167j/dom-to-pptx), npm `dom-to-pptx`) | MIT | 401 | v2.1.3 (2026-12-01), push 2026-12-01 | 브라우저에서 DOM 을 읽어 **네이티브 PPTX 도형/텍스트**로 변환(내부적으로 PptxGenJS + XML 후처리) | **입장 10 + 퇴장 10 효과, 슬라이드 전환 CSS 클래스 62종** 을 `<p:timing>`/`<p:transition>` 으로 생성 (✅ 로컬 검증) |
| **PptxGenJS** ([repo](https://github.com/gitbrent/PptxGenJS)) | MIT | 6,453 | v4.0.1 (2025-06-26), push 2025-11-28 | JS API 로 슬라이드 직접 구성 | **없음** — 4.0.1 dist 소스에 `p:transition`/`p:timing` 문자열 0건 (✅ grep). 그라디언트 도형 미지원 등 제약(📝 Anthropic pptx 스킬 문서) |
| **python-pptx** ([repo](https://github.com/scanny/python-pptx)) | MIT | 3,606 | v1.0.2, 기본 브랜치 마지막 커밋 2024-08-07 | Python 으로 PPTX 읽기/쓰기 | **API 없음**(애니메이션/전환 미지원, ✅ 문서/이슈 확인). lxml 로 XML 직접 삽입은 가능(⚠️) |
| **Slidev export** ([docs](https://sli.dev/features/build-with-pptx)) | MIT | 49,781 | v53.2.1 (2026-11-29) | `pptx`: 슬라이드 **이미지**, `pptx-editable`: 네이티브 도형 변환(일부 요소는 그림으로 남음) | 이미지 PPTX 는 **애니메이션 없음**(클릭 단계는 슬라이드별 이미지로 분해) (📝 문서) |
| **Marp CLI** ([repo](https://github.com/marp-team/marp-cli)) | MIT | 3,965 | v4.5.1 (2026-09-06) | `--pptx`(이미지), `--pptx-editable`(실험적; LibreOffice 필요, 발표자 노트 미지원) | **없음** (📝 문서) |
| html2pptxgenjs 류 | 미확인 | 미확인 | 미확인 | HTML 텍스트 조각 → PptxGenJS 텍스트 변환(전체 슬라이드 변환기 아님으로 판단) | 없음(⚠️, 상세 **미확인**) |
| **Anthropic skills `pptx`** ([repo](https://github.com/anthropics/skills)) | pptx 스킬 `LICENSE.txt` = Apache-2.0 (✅ 파일 확인; 저장소 전체 license 필드는 없음) | 205,935 | 마지막 push 2026-12-04 | `pptxgenjs` 로 생성 + 기존 deck 은 **XML 언팩→편집→압축**, `validate.py`/`thumbnail.py` 제공 | 애니메이션 생성 가이드 없음(✅ SKILL.md 확인) → 우리가 `<p:timing>` 을 직접 삽입해야 함 |
| 스크린샷→PPTX (Playwright/Puppeteer 로 슬라이드 PNG 캡처 + PptxGenJS `addImage`) | — | — | — | 슬라이드를 1920×1080 PNG 로 찍어 한 장짜리 풀 이미지 배경 | 애니메이션 **0**, 편집 불가, 텍스트 검색 불가. 그러나 시각 충실도 100% |

## 2. dom-to-pptx 로컬 실험 (✅ 직접 실행)

환경: Node, `dom-to-pptx@2.1.3`, `puppeteer-core` + 시스템 Chrome. 입력은 `samples/dom-to-pptx-export/export-test.html` (2슬라이드, 1920×1080), 실행기는 `export.js`.

입력 마크업 예:
```html
<div class="slide slide-transition-fade">
  <h1 class="fade-in animate-duration-[800]">…</h1>
  <p  class="fly-in to-up animate-duration-[700] animate-trigger-after">…</p>
  <div class="box zoom-in animate-trigger-on-click"></div>
</div>
<div class="slide slide-transition-push">
  <h1 class="wipe-in to-right animate-duration-[600]">…</h1>
  <p  class="fade-out animate-trigger-on-click">…</p>
</div>
```

결과(생성된 PPTX 를 언집해 XML 확인):
- 슬라이드 1: `<p:transition spd="med"><p:fade/></p:transition>` + `<p:timing>` 안에 `presetClass="entr"` 3건 (fade-in·fly-in·zoom-in), `nodeType` = `clickEffect`/`afterEffect`.
- 슬라이드 2: `<p:transition spd="med"><p:push dir="l"/></p:transition>` + `presetClass="entr"` 1건 + `presetClass="exit"` 1건.
- 크기: 슬라이드 9144000×5143500 EMU(=10in×5.625in, 16:9 정확), python-pptx 로 열기 OK (슬라이드 2장, 도형 이름/텍스트 보존), LibreOffice(soffice)로 PDF 변환 OK(2페이지).
- 그라디언트가 있는 원형 `.box` 는 **네이티브 도형이 아니라 Picture 로 래스터화**되어 들어감(편집 불가, 하지만 `zoom-in` 애니메이션은 그 그림에 붙음).
- LibreOffice PDF 렌더에서는 클릭 시 나타나는 효과 대상(`.box`)이 초기 상태로 숨겨져 보이지 않음 — 입장 애니메이션 초기 상태가 올바르게 반영됐다는 뜻으로 해석(⚠️; 실제 재생은 확인 못 함).
- ⚠️ **PowerPoint 실제 재생은 이 환경에서 검증하지 못했다(미확인)**. 특히 `wipe-in to-right` 가 `presetID="10"`(OOXML 상 Fade 프리셋 번호) + `animEffect filter="wipe(right)"` 조합으로 생성됨 → 동작은 하겠지만 PowerPoint 애니메이션 창에서 이름이 "페이드"로 표시되거나 "사용자 지정"으로 뜰 가능성이 있음. 실제 PowerPoint/Keynote 에서 열어 확인이 필요.
- 화이트리스트(✅ repo `packages/dom-to-pptx-skills/.../reference/*_WHITELIST.md`):
  - 입장 10: `fade-in appear zoom-in fly-in wipe-in split-in wheel bounce-in checkerboard-in random-bars-in`
  - 퇴장 10: `fade-out disappear zoom-out fly-out wipe-out split-out wheel-out …`
  - 방향 변형: `to-up/to-down/to-left/to-right`, 타이밍: `animate-duration-[ms]`, `animate-trigger-on-click|after|with`(이전과 함께), 스타일 화이트리스트(STYLE_WHITELIST.md) 존재.
  - 전환: `slide-transition-*` CSS 클래스 **62종**(우리가 CSS 에서 고유 이름 수를 셈; README 는 "70+" 로 서술 → 차이는 미확인), 방향/속도 보조 클래스.
  - **강조(emphasis)·모션 경로·Morph 는 화이트리스트에 없음.**
- 한계: CSS 전체가 네이티브로 가지는 않음(그라디언트·복잡 clip-path·SVG·특수 필터는 이미지 폴백) — 스타일 화이트리스트 기준으로 슬라이드를 설계해야 함.

## 3. PPTX XML 관점의 애니메이션 모델 (직접 삽입이 필요할 때)
- 슬라이드 XML 순서: `cSld → clrMapOvr → transition → timing` ([Microsoft Learn: Working with animation](https://learn.microsoft.com/en-us/office/open-xml/presentation/working-with-animation), ✅ 검색 확인).
- `p:timing` 안의 효과 노드는 `cTn` 속성으로 분류: `presetClass`(`entr`/`exit`/`emph`/`path`/`verb`/`mediacall`), `presetID`, `presetSubtype`(방향 비트), `nodeType`(`clickEffect`/`withEffect`/`afterEffect`). 대상은 `<p:spTgt spid="…">`. 상세 구조 설명 출처: <https://fileformats.org/document/presentation/pptx/animations/>.
- ECMA-376 기본 전환 21종: blinds, checker, circle, dissolve, comb, cover, cut, diamond, fade, newsflash, plus, pull, push, random, randomBar, split, strips, wedge, wheel, zoom (서드파티 문서 요약, 📝).
- **Morph 전환**: ECMA 기본에 없고 MS 확장 `p159:morph option="byObject|byWord|byChar"` (네임스페이스 `http://schemas.microsoft.com/office/powerpoint/2015/09/main`). [MS-PPTX morph](https://learn.microsoft.com/en-us/openspecs/office_standards/ms-pptx/68d26d78-f7f5-47ab-835d-4e6c82ff39f0) ✅ 확인. 보통 `mc:AlternateContent`(Choice=morph, Fallback=fade)로 감싸 호환성을 확보하며, 매칭을 위해 양 슬라이드 도형 이름을 `!!이름` 으로 맞춘다(서드파티 가이드 📝). → **우리 스킬이 Morph 슬라이드가 필요하면 dom-to-pptx 출력 후 XML 후처리로 삽입**해야 하며, 이번에 그 삽입 자체를 구현·검증하지는 않았다(미확인).

## 4. 애니메이션 보존 매트릭스 (결론표)

| HTML 쪽 효과 | 이미지 PPTX (Slidev/Marp/스크린샷) | dom-to-pptx | 수동 XML 후처리 |
|---|---|---|---|
| 입장 fade/fly/zoom/wipe/split/bounce 등 | ✗ | ✓ 네이티브(10종) | ✓ |
| 퇴장 | ✗ | ✓ (10종) | ✓ |
| 클릭 단계(fragment) | 슬라이드 복제(이미지) | ✓ `animate-trigger-on-click` | ✓ |
| 슬라이드 전환(fade/push/zoom 등) | ✗ | ✓ (62 클래스) | ✓ |
| Morph | ✗ | ✗ | 가능 (`p159:morph`, 구현 필요) |
| 강조(펄스·스핀) | ✗ | ✗ | 가능(`emph`) |
| 모션 경로 / SVG 드로잉 / 카운트업 / 파티클 / GSAP 타임라인 | ✗ | ✗ | 대부분 불가 → HTML 전용 |
| 폰트 임베딩 | 이미지라 무관 | `autoEmbedFonts` 옵션 존재(📝, 미검증) | — |

→ "애니메이션 극대화 HTML" 의 **풀 표현은 HTML(+PDF)로 제공**하고, PPTX 는 **호환 서브셋(입장/퇴장/전환)** 으로만 제공하는 것이 현실적.

## 5. PDF / 이미지 내보내기

| 방법 | 출처 | 라이선스/★ | 비고 |
|---|---|---|---|
| reveal.js `?print-pdf` + Chrome 인쇄 | [문서](https://revealjs.com/pdf-export/) | MIT | 스크롤형 세로 목록, 프래그먼트 상태 표시 옵션(`pdfSeparateFragments`) |
| **DeckTape** | [repo](https://github.com/astefanutti/decktape) | MIT · ★2,442 · v3.17.0 (2026-10-19) | reveal.js·impress.js·WebSlides·Shower·Slidev 등 + generic 모드, Puppeteer 기반 (📝) |
| Slidev `slidev export` | [docs](https://sli.dev/guide/exporting) | MIT | PDF/PNG/PPTX, `--with-clicks` 로 클릭 단계별 페이지(📝) |
| **Playwright `page.pdf()`** | [docs](https://playwright.dev/docs/api/class-page#page-pdf) | Apache-2.0 · ★102,119 · npm 1.65.2 | `preferCSSPageSize:true`, `printBackground:true` + `@page { size:1920px 1080px; margin:0 }` |
| Puppeteer `page.pdf()` | [pptr.dev](https://pptr.dev) | Apache-2.0 · ★95,948 · 26.0.0 (2026-12-02) | 동일 접근 |

✅ 로컬 검증: 샘플 1 에서 `@page { size: 1920px 1080px }` + `.slide + .slide { break-before: page }` + `#status{display:none}`(인쇄 시) → Chrome PDF **5페이지, 페이지당 1440×810pt**(=1920×1080px @96dpi), 빈 페이지 없음. 처음에는 `break-after: page` 때문에 마지막에 **빈 6번째 페이지**가 생겼고 `break-before` 로 바꿔 해결했다.

PDF 의 한계: 애니메이션 없음(정적), `backdrop-filter`/일부 `mix-blend-mode`는 래스터화 편차(⚠️ 미측정), 모프 전환은 첫/마지막 상태만 남음.

## 6. 권장 파이프라인

```
slides.html (1920×1080 고정 캔버스, data-anim 어휘)
 ├─ 재생용 HTML (그대로 배포, 단일 파일)
 ├─ PDF  : Playwright page.pdf (preferCSSPageSize) — 정적 보관/배포용
 ├─ 썸네일/QA : Playwright 스크린샷 (슬라이드별 PNG, 모프 중간 프레임 포함)
 └─ PPTX : 호환 서브셋 클래스(예: fade-in/fly-in/…) 를 병행 부여 → dom-to-pptx → (선택) XML 후처리(Morph, 노트)
            └ 폴백: 이미지 PPTX (스크린샷 → PptxGenJS addImage, 또는 Slidev/Marp)
검증 : python-pptx 로 열기 + soffice PDF 변환 + (가능하면) 실제 PowerPoint 열기 + Anthropic pptx 스킬의 validate.py 아이디어 차용
```

## 7. 이 문서의 미확인 항목
- PowerPoint/Keynote 실제 재생(특히 wipe 의 presetID 10 표기), Google Slides 가져오기 시 애니메이션 보존 여부.
- Slidev `pptx-editable`·Marp `--pptx-editable` 의 실제 출력 품질(설치·실행하지 않음).
- html2pptxgenjs 류 도구의 최신 상태·라이선스.
- Morph XML 삽입의 실제 동작(스펙 확인만 함).
- `autoEmbedFonts` 동작, 한글 폰트 임베딩 결과.
