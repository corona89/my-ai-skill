# ppt_html 디자인 템플릿 20종

> 작성: 2026-12-09 (KST) · 위치: `ppt_html/templates/` · 상위 조사: `ppt_html/README.md`, `05-recommendation.md`
> 권장 스택 그대로: **1920×1080 고정 스테이지 · 무의존 단일 HTML · CSS `@keyframes` + `data-anim` · View Transitions 모프**.
> 공통 런타임 1벌(`_runtime/deck.css`, `deck.js`) + 템플릿별 `theme.css`(대부분 CSS 변수 교체) 구조다.

- **20종 한눈 보기**: [`gallery/index.html`](gallery/index.html) (필터·레이아웃 시트·PPTX 비교 링크) · [`gallery/contact-sheet.png`](gallery/contact-sheet.png)
- **스킬에서 id 로 고르는 법**: [`APPLY.md`](APPLY.md) · 기계용 인덱스 [`index.json`](index.json)
- 템플릿 폴더 구성: `theme.css` · `template.json`(메타: 변수·폰트·애니메이션 프리셋·레이아웃·라이선스·PPTX 위험/실측) · `preview.html`(7장 한글 미리보기 덱) · `preview.png`(표지) · `preview-sheet.png`(레이아웃 7종) · `pptx-check.png`(HTML vs PPTX 렌더 비교) · `NOTICE`(차용/참고 고지)

## 1. 카탈로그

구분: **차용** = 출처의 색 값·스타일 수치를 가져옴(고지 필수, NOTICE 포함) · **참고** = 분위기·구성 아이디어만 참고하고 코드/값은 자체 제작 · **자체** = 외부 출처 없이 제작.
PPTX 위험은 `template.json → pptx.risk_level` (CSS 정적 분석) — 실제 내보내기 결과는 §4.

| # | id (덱 링크) | 이름 | 용도 | 분위기 | 폰트 | 전환 | 출처 | 라이선스 | 구분 | PPTX 위험 — 주요 요소 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | [`corporate-navy`](corporate-navy/preview.html) | 코퍼레이트 네이비 | 기업 보고 · 경영 실적 · 이사회 보고 | 신뢰 · 단정 · 절제 | Pretendard Variable | fade | [frontend-slides](https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md) | MIT | **참고** | 낮음 — 특이 요소 없음 |
| 2 | [`pitch-sunrise`](pitch-sunrise/preview.html) | 피치 선라이즈 | 스타트업 피치덱 · 투자 제안 · 데모데이 | 에너지 · 낙관 · 대담 | SUIT Variable | rise | [frontend-slides](https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md) | MIT | **참고** | 높음 — 그라디언트 |
| 3 | [`dev-terminal`](dev-terminal/preview.html) | 데브 터미널 | 테크 발표 · 개발자 컨퍼런스 · 기술 공유회 | 개발자 · 정밀 · 다크 | JetBrains Mono, Nanum Gothic Coding | wipe | [Dracula color spec](https://draculatheme.com/spec) | MIT | **차용** | 높음 — 그라디언트, CSS 패턴 배경, 의사요소 텍스트 장식(::before/::after) |
| 4 | [`minimal-mono`](minimal-mono/preview.html) | 미니멀 모노 | 디자인 리뷰 · 철학/원칙 발표 · 미니멀 키노트 | 여백 · 정적 · 모노톤 | Pretendard Variable | fade | — | — | **자체** | 낮음 — 특이 요소 없음 |
| 5 | [`neon-cyber`](neon-cyber/preview.html) | 네온 사이버 | 게임·e스포츠 · 야간 행사 · 해커톤 오프닝 | 미래적 · 강렬 · 다크 네온 | Orbitron, Do Hyeon, Noto Sans KR | zoom | [frontend-slides](https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md) | MIT | **차용** | 높음 — 그라디언트, text-shadow/글로우, 복잡한 box-shadow, CSS 패턴 배경 |
| 6 | [`edu-pastel`](edu-pastel/preview.html) | 에듀 파스텔 | 초중등 수업 · 교육 콘텐츠 · 키즈 프로그램 | 친근 · 밝음 · 놀이 | Jua, Gowun Dodum | slide | [frontend-slides](https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md) | MIT | **참고** | 높음 — 그라디언트, CSS 패턴 배경 |
| 7 | [`editorial-magazine`](editorial-magazine/preview.html) | 에디토리얼 매거진 | 브랜드 스토리 · 매거진형 리포트 · 문화 기획 | 문학적 · 고급 · 지면 | Noto Serif KR, Playfair Display, Pretendard Variable | fade | [frontend-slides](https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md) | MIT | **차용** | 낮음 — 특이 요소 없음 |
| 8 | [`retro-pixel`](retro-pixel/preview.html) | 레트로 픽셀 | 게임 커뮤니티 · 레트로 테마 행사 · 동아리 발표 | 8비트 · 장난스러움 · 향수 | Galmuri11, Press Start 2P | wipe | [html-ppt-skill](https://github.com/lewislulu/html-ppt-skill/tree/main/assets/themes) | MIT | **참고** | 높음 — 그라디언트, text-shadow/글로우, CSS 패턴 배경, 의사요소 텍스트 장식(::before/::after) |
| 9 | [`glass-aurora`](glass-aurora/preview.html) | 글래스 오로라 | 제품 런칭 · 앱 소개 · 디자인 쇼케이스 | 몽환 · 세련 · 반투명 | Pretendard Variable, Syne | rise | [html-ppt-skill](https://github.com/lewislulu/html-ppt-skill/tree/main/assets/themes) | MIT | **차용** | 높음 — 그라디언트, backdrop-filter, 복잡한 box-shadow, filter: blur |
| 10 | [`brutal-block`](brutal-block/preview.html) | 브루탈 블록 | 크리에이티브 에이전시 · 해커톤 피치 · 캠페인 기획 | 거침 · 직설 · 고대비 | Black Han Sans, Noto Sans KR, Space Grotesk | slide | [html-ppt-skill](https://github.com/lewislulu/html-ppt-skill/tree/main/assets/themes) | MIT | **차용** | 낮음 — 특이 요소 없음 |
| 11 | [`nordic-frost`](nordic-frost/preview.html) | 노르딕 프로스트 | 컨설팅 · 전략 보고 · 기획안 리뷰 | 차분 · 북유럽 · 냉정 | IBM Plex Sans KR | slide | [Nord palette](https://github.com/nordtheme/nord/blob/develop/src/nord.css) | MIT | **차용** | 낮음 — 특이 요소 없음 |
| 12 | [`solar-paper`](solar-paper/preview.html) | 솔라 페이퍼 | 학술 발표 · 연구 세미나 · 논문 디펜스 | 학구적 · 따뜻한 종이 · 가독성 | Noto Serif KR, Noto Sans KR | fade | [Solarized palette](https://github.com/altercation/solarized) | MIT | **차용** | 높음 — 그라디언트, 의사요소 텍스트 장식(::before/::after) |
| 13 | [`data-slate`](data-slate/preview.html) | 데이터 슬레이트 | 데이터 리포트 · KPI 대시보드 · 월간 지표 리뷰 | 분석적 · 다크 · 수치 중심 | Gothic A1, JetBrains Mono | fade | — | — | **자체** | 높음 — 그라디언트, CSS 패턴 배경 |
| 14 | [`stage-black`](stage-black/preview.html) | 스테이지 블랙 | 컨퍼런스 강연 · 대형 무대 키노트 · 오프닝 연설 | 대형 타이포 · 무대 · 집중 | Pretendard Variable | zoom | [reveal.js](https://github.com/hakimel/reveal.js/blob/master/css/theme/black.scss) | MIT | **차용** | 낮음 — 특이 요소 없음 |
| 15 | [`warm-seminar`](warm-seminar/preview.html) | 웜 세미나 | 사내 워크숍 · 교육 세미나 · 온보딩 | 따뜻 · 차분 · 친절 | Sunflower, Noto Sans KR | slide | [Marp Core](https://github.com/marp-team/marp-core/blob/main/themes/gaia.scss) | MIT | **차용** | 낮음 — 특이 요소 없음 |
| 16 | [`pastel-mocha`](pastel-mocha/preview.html) | 파스텔 모카 | 크리에이티브 포트폴리오 · 디자인 리뷰 · 스튜디오 소개 | 부드러운 다크 · 파스텔 · 감성 | Hahmlet, Pretendard Variable | rise | [Catppuccin palette](https://github.com/catppuccin/palette/blob/main/palette.json) | MIT | **차용** | 중간 — 비대칭 border-radius(블롭) |
| 17 | [`hanji-heritage`](hanji-heritage/preview.html) | 한지 헤리티지 | 문화·공공 행사 · 전통 예술 · 지역 축제 | 전통 · 단아 · 오방색 | Song Myung, Gowun Batang | fade | — | — | **자체** | 중간 — SVG 데이터 URI 배경(노이즈), 의사요소 텍스트 장식(::before/::after) |
| 18 | [`eco-green`](eco-green/preview.html) | 에코 그린 | ESG · 지속가능경영 보고 · 환경 캠페인 | 자연 · 건강 · 희망 | Noto Sans KR | rise | — | — | **자체** | 중간 — 비대칭 border-radius(블롭) |
| 19 | [`care-teal`](care-teal/preview.html) | 케어 틸 (고대비) | 헬스케어 · 공공기관 · 접근성 우선 발표 | 명료 · 신뢰 · 고대비(AA 이상) | Pretendard Variable | fade | [Open Color](https://github.com/yeun/open-color) | MIT | **자체** | 중간 — 의사요소 텍스트 장식(::before/::after) |
| 20 | [`luxury-noir`](luxury-noir/preview.html) | 럭셔리 누아르 | 프리미엄 브랜드 런칭 · VIP 초청 행사 · 갤러리 | 고급 · 고요 · 골드 | Cormorant Garamond, Nanum Myeongjo | fade | [frontend-slides](https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md) | MIT | **차용** | 낮음 — 특이 요소 없음 |

레이아웃 세트(모든 템플릿 공통 클래스): **표지(cover) · 목차(toc) · 본문(content) · 2단(two-col) · 데이터·차트(data) · 인용(quote) · 마무리(closing)**. 표지→목차, 인용→마무리 사이에 `data-morph="hero"` 도형이 모프한다.

## 2. 구조와 설계

```
templates/
├─ index.json                 # 스킬용 인덱스(id → 경로·용도·분위기·위험도, 레이아웃·애니메이션 이름, PPTX 매핑표)
├─ APPLY.md                   # 적용 방법(스킬이 id 로 고르는 절차)
├─ _runtime/deck.css, deck.js # 공통 런타임(스테이지·레이아웃 7종·키프레임 20종·전환·모프·reduced-motion·인쇄·?export)
├─ _tools/                    # build.py(생성) render.js(렌더 검증) compose.py(PNG) export_pptx.js analyze_pptx.py(PPTX 실측) gallery.py readme.py inline.py(단일 HTML)
├─ _reports/                  # render-report.json, pptx-export-report.json, pptx-analyze.json
├─ gallery/                   # index.html, contact-sheet.png, mid-transition-corporate-navy.png(전환 중간 프레임)
└─ <id>/                      # theme.css · template.json · preview.html · preview.png · preview-sheet.png · pptx-check.png · NOTICE
```

- **테마 = CSS 변수 묶음**: 색(`--bg --surface --text --text-2 --accent* --chart-*`), 폰트(`--font-display/body/mono`, 굵기·자간), 크기(`--fs-*`), 간격(`--pad-x/y --gap --card-pad`), 모서리(`--radius*`), 카드(`--card-bg/border/shadow/blur`), 배경 패턴(`--bg-pattern*`), 히어로 도형(`--hero-*`), 표지 정렬(`--cover-*`), 모션(`--dur --ease --stagger --transition --anim-<역할>`).
- **애니메이션 프리셋 = 역할 토큰**: 마크업은 `data-anim="kicker|title|body|card|chart|quote|deco"` 처럼 *역할*만 적고, 테마의 `--anim-<역할>` 이 실제 키프레임(`k-fade-up`, `k-glitch`, `k-type` …)을 정한다 → 테마만 바꿔도 모션 성격이 바뀜. 명시 이름(`data-anim="wipe-right"`)도 가능. 순서는 `style="--i:N"` 스태거.
- **전환**: 테마 변수 `--transition` (fade/slide/rise/zoom/wipe/none) 을 런타임이 읽어 View Transitions 로 재생, 미지원 브라우저는 즉시 전환 + 모프는 WAAPI FLIP 폴백.
- **장식**은 템플릿별 `theme.css` 하단 소량 규칙(예: 터미널 커서, 네온 글로우, 픽셀 그림자, 한지 도장).

## 3. 라이선스 정리 (2026-12-09 KST, `gh api repos/... /license` · LICENSE 파일로 직접 확인)

- 차용(고지 필수, 폴더별 `NOTICE` + `template.json → origin/license`): `dev-terminal`, `neon-cyber`, `editorial-magazine`, `glass-aurora`, `brutal-block`, `nordic-frost`, `solar-paper`, `stage-black`, `warm-seminar`, `pastel-mocha`, `luxury-noir`
- 참고(영감만, 코드·값 복사 없음, 투명성 위해 NOTICE 에 기록): `corporate-navy`, `pitch-sunrise`, `edu-pastel`, `retro-pixel`
- 자체 제작: `minimal-mono`, `data-slate`, `hanji-heritage`, `eco-green`, `care-teal`
- 레포(`corona89/my-ai-skill`)에는 **MIT LICENSE** 가 있다(커밋 `df8c8f8`, "Copyright (c) 2026 corona89"). 자체 제작분은 MIT 이고, 차용분의 MIT 고지(NOTICE)는 그대로 유지한다. (이전 문구 "LICENSE 없음 → 미지정"은 LICENSE 추가 전 정보라 정정함, 2026-12-09 KST)
- 상표: 회사·제품·특정 브랜드를 연상시키는 템플릿 이름/로고를 쓰지 않았다(예: "Dracula" 팔레트를 쓰지만 id 는 `dev-terminal`, frontend-slides 'Terminal Green' 의 'GitHub dark' 표현은 쓰지 않음). 미리보기 문구의 회사·서비스명(이웃창고 등)은 가상이며 연락처는 `example.com`.

### 3.1 디자인 출처
| 출처 | 링크 | 라이선스 | 저작권 고지 |
|---|---|---|---|
| reveal.js — black 테마 (css/theme/black.scss) | [github.com/hakimel/reveal.js/blob/master/css/theme/black.scs](https://github.com/hakimel/reveal.js/blob/master/css/theme/black.scss) | MIT | Copyright (C) 2011-2026 Hakim El Hattab, http://hakim.se, and reveal.js contributors |
| Marp Core — gaia 테마 (themes/gaia.scss) | [github.com/marp-team/marp-core/blob/main/themes/gaia.scss](https://github.com/marp-team/marp-core/blob/main/themes/gaia.scss) | MIT | Copyright (c) 2018 Marp team (marp-team@marp.app) |
| frontend-slides — STYLE_PRESETS.md | [github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRES](https://github.com/zarazhangrui/frontend-slides/blob/main/STYLE_PRESETS.md) | MIT | Copyright (c) 2025 Zara Zhang |
| html-ppt-skill — assets/themes/*.css | [github.com/lewislulu/html-ppt-skill/tree/main/assets/themes](https://github.com/lewislulu/html-ppt-skill/tree/main/assets/themes) | MIT | Copyright (c) 2026 lewis <sudolewis@gmail.com> |
| Catppuccin palette (Mocha) | [github.com/catppuccin/palette/blob/main/palette.json](https://github.com/catppuccin/palette/blob/main/palette.json) | MIT | Copyright (c) 2021 Catppuccin |
| Nord palette (src/nord.css) | [github.com/nordtheme/nord/blob/develop/src/nord.css](https://github.com/nordtheme/nord/blob/develop/src/nord.css) | MIT | Copyright (c) 2016-present Sven Greb <development@svengreb.de> (https://www.svengreb.de) |
| Solarized palette (README 값) | [github.com/altercation/solarized](https://github.com/altercation/solarized) | MIT | Copyright (c) 2011 Ethan Schoonover |
| Dracula color spec | [draculatheme.com/spec](https://draculatheme.com/spec) | MIT | Copyright (c) 2023 Dracula Theme (github.com/dracula/dracula-theme LICENSE) |
| Open Color | [github.com/yeun/open-color](https://github.com/yeun/open-color) | MIT | Copyright (c) 2016 heeyeun |

### 3.2 폰트 (모두 SIL OFL 1.1, CDN `<link>` 로만 사용 — 파일 재배포 없음)
| 폰트 | 라이선스 | 출처 | 비고 |
|---|---|---|---|
| Black Han Sans | OFL-1.1 | [google/fonts/tree/main/ofl/blackhansans](https://github.com/google/fonts/tree/main/ofl/blackhansans) |  |
| Cormorant Garamond | OFL-1.1 | [google/fonts/tree/main/ofl/cormorantgaramond](https://github.com/google/fonts/tree/main/ofl/cormorantgaramond) | 라틴 전용 |
| Do Hyeon | OFL-1.1 | [google/fonts/tree/main/ofl/dohyeon](https://github.com/google/fonts/tree/main/ofl/dohyeon) |  |
| Galmuri11 | OFL-1.1 | [quiple/galmuri](https://github.com/quiple/galmuri) | 픽셀 한글 |
| Gothic A1 | OFL-1.1 | [google/fonts/tree/main/ofl/gothica1](https://github.com/google/fonts/tree/main/ofl/gothica1) |  |
| Gowun Batang | OFL-1.1 | [google/fonts/tree/main/ofl/gowunbatang](https://github.com/google/fonts/tree/main/ofl/gowunbatang) |  |
| Gowun Dodum | OFL-1.1 | [google/fonts/tree/main/ofl/gowundodum](https://github.com/google/fonts/tree/main/ofl/gowundodum) |  |
| Hahmlet | OFL-1.1 | [google/fonts/tree/main/ofl/hahmlet](https://github.com/google/fonts/tree/main/ofl/hahmlet) |  |
| IBM Plex Sans KR | OFL-1.1 | [google/fonts/tree/main/ofl/ibmplexsanskr](https://github.com/google/fonts/tree/main/ofl/ibmplexsanskr) | 폰트 이름의 'Plex' 는 예약 폰트명(RFN) — 폰트를 수정·재배포할 때만 해당 |
| JetBrains Mono | OFL-1.1 | [google/fonts/tree/main/ofl/jetbrainsmono](https://github.com/google/fonts/tree/main/ofl/jetbrainsmono) |  |
| Jua | OFL-1.1 | [google/fonts/tree/main/ofl/jua](https://github.com/google/fonts/tree/main/ofl/jua) |  |
| Nanum Gothic Coding | OFL-1.1 | [google/fonts/tree/main/ofl/nanumgothiccoding](https://github.com/google/fonts/tree/main/ofl/nanumgothiccoding) |  |
| Nanum Myeongjo | OFL-1.1 | [google/fonts/tree/main/ofl/nanummyeongjo](https://github.com/google/fonts/tree/main/ofl/nanummyeongjo) |  |
| Noto Sans KR | OFL-1.1 | [google/fonts/tree/main/ofl/notosanskr](https://github.com/google/fonts/tree/main/ofl/notosanskr) |  |
| Noto Serif KR | OFL-1.1 | [google/fonts/tree/main/ofl/notoserifkr](https://github.com/google/fonts/tree/main/ofl/notoserifkr) |  |
| Orbitron | OFL-1.1 | [google/fonts/tree/main/ofl/orbitron](https://github.com/google/fonts/tree/main/ofl/orbitron) | 라틴 전용 |
| Playfair Display | OFL-1.1 | [google/fonts/tree/main/ofl/playfairdisplay](https://github.com/google/fonts/tree/main/ofl/playfairdisplay) | 라틴 전용 |
| Press Start 2P | OFL-1.1 | [google/fonts/tree/main/ofl/pressstart2p](https://github.com/google/fonts/tree/main/ofl/pressstart2p) | 라틴 전용 |
| Pretendard Variable | OFL-1.1 | [orioncactus/pretendard](https://github.com/orioncactus/pretendard) | GitHub API 는 NOASSERTION, LICENSE 본문이 SIL OFL 1.1 (확인) |
| SUIT Variable | OFL-1.1 | [sun-typeface/SUIT](https://github.com/sun-typeface/SUIT) |  |
| Song Myung | OFL-1.1 | [google/fonts/tree/main/ofl/songmyung](https://github.com/google/fonts/tree/main/ofl/songmyung) |  |
| Space Grotesk | OFL-1.1 | [google/fonts/tree/main/ofl/spacegrotesk](https://github.com/google/fonts/tree/main/ofl/spacegrotesk) | 라틴 전용 |
| Sunflower | OFL-1.1 | [google/fonts/tree/main/ofl/sunflower](https://github.com/google/fonts/tree/main/ofl/sunflower) |  |
| Syne | OFL-1.1 | [google/fonts/tree/main/ofl/syne](https://github.com/google/fonts/tree/main/ofl/syne) | 라틴 전용 |

### 3.3 검토했지만 쓰지 않은 것
| 대상 | 이유 |
|---|---|
| morhetz/gruvbox 팔레트 | GitHub API license 필드 없음 + 저장소에 LICENSE 파일 없음 → 불분명하여 제외 |
| Fontshare 폰트(Clash Display, Satoshi — frontend-slides 'Neon Cyber' 추천) | OFL 이 아닌 ITF Free Font License → OFL 폰트(Orbitron/Do Hyeon)로 대체 |
| Slidev `theme-apple-basic` | 특정 회사를 연상시키는 이름 → 참고하지 않음 |
| reveal.js `dracula.scss` 테마 파일 | 같은 색을 Dracula 원 스펙(MIT)에서 직접 가져옴 |
| Pretendard 저장소 license 필드 | GitHub API 는 `NOASSERTION` 이나 LICENSE 본문이 SIL OFL 1.1 → 사용 |

## 4. PPTX(dom-to-pptx) 위험 요소와 실측

### 4.1 정적 분석 기준 (template.json `pptx.risks`)
그라디언트(배경·도형) · `backdrop-filter` · `mix-blend-mode` · 정적 `clip-path` · `text-shadow`/글로우 · 복잡한 `box-shadow`(다중/inset/글로우) · `filter: blur` · CSS/SVG 패턴 배경 · 비대칭 `border-radius`(블롭) · 점선 테두리 · 정적 회전 · 무한 애니메이션 · 텍스트 의사요소 · `steps()` 이징 · 근사 변환되는 애니메이션(블러/글리치/타자기 등).

### 4.2 실제 내보내기 결과 (20종 전부, dom-to-pptx 2.1.3 → LibreOffice 로 PDF 렌더 후 HTML 과 눈으로 비교)
- 20종 모두 내보내기 성공(에러 0), 7장, 슬라이드 전환 XML(`<p:transition>`) 생성, 입장 효과(`presetClass="entr"`) 노드 85~115개(역할 토큰 31개 요소 → 자식 요소 포함). 퇴장 효과는 미리보기 덱에서 쓰지 않음.
- 각 폴더의 `pptx-check.png` 가 HTML(위) vs PPTX(아래) 비교. **PowerPoint 실기 확인은 하지 않았다**.
- 공통 관찰: (1) 막대 차트 뒤쪽 막대가 짧아지거나 사라지는 현상(원인 미확인) (2) 한쪽만 테두리가 있는 요소(목차 행·콜아웃)와 위쪽만 둥근 막대는 그림으로 래스터화(텍스트는 편집 가능 상태 유지) (3) 텍스트 요소의 `::before` 텍스트는 **두 번 출력** → 인용 부호는 실제 요소 `.qmark` 로 바꿔 해결했고, `## `(dev-terminal)·`§ `(solar-paper)는 남아 있음 (4) LibreOffice 렌더에서 숫자와 한글 사이에 공백이 생김(웹폰트 미설치 대체 렌더 영향 추정).

| id | 정적 위험 | 그림/도형 수(7장) | 전환 | LibreOffice 렌더 관찰 |
|---|---|---|---|---|
| `corporate-navy` | 낮음 | 22 / 101 | fade | 거의 동일. 공통 이슈만 있음 |
| `pitch-sunrise` | 높음 | 32 / 92 | cover | 표지 그라디언트 배경·반투명 원 유지(그림으로 들어감). 공통 이슈만 있음 |
| `dev-terminal` | 높음 | 32 / 112 | wipe | 스캔라인 패턴 사라짐, 깜빡이는 커서는 정지, 제목 앞 '## ' 의사요소 텍스트가 두 번 출력됨 |
| `minimal-mono` | 낮음 | 12 / 100 | fade | 거의 동일 |
| `neon-cyber` | 높음 | 29 / 96 | zoom | 격자 패턴이 슬라이드 하단의 청록 그라디언트 띠로 잘못 렌더됨, 텍스트 네온 글로우·링 글로우 사라짐(테두리만 남음) |
| `edu-pastel` | 높음 | 25 / 96 | push | 점 패턴 배경 사라짐. 나머지 유지 |
| `editorial-magazine` | 낮음 | 15 / 92 | fade | 거의 동일 |
| `retro-pixel` | 높음 | 14 / 101 | wipe | 제목 픽셀 그림자(text-shadow)·스캔라인 사라짐. 카드 하드 섀도 유지 |
| `glass-aurora` | 높음 | 27 / 92 | cover | 오로라 배경이 단색으로, 표지 그라디언트 오브 누락, 인용 슬라이드 오브가 검은 사각형으로, 유리 블러 사라짐 → PPTX 부적합 |
| `brutal-block` | 낮음 | 13 / 102 | push | 거의 동일(두꺼운 테두리·하드 섀도·회전 유지) |
| `nordic-frost` | 낮음 | 25 / 96 | push | 거의 동일 |
| `solar-paper` | 높음 | 26 / 101 | fade | 콜아웃의 반복 그라디언트 도판이 근사 이미지로 바뀜, 꼬리말 '§ ' 의사요소가 두 번 출력됨 |
| `data-slate` | 높음 | 35 / 96 | fade | 격자 패턴이 하단 그라디언트 띠로 잘못 렌더됨 |
| `stage-black` | 낮음 | 25 / 96 | zoom | 거의 동일 |
| `warm-seminar` | 낮음 | 25 / 96 | push | 거의 동일 |
| `pastel-mocha` | 중간 | 37 / 92 | cover | 블롭(비대칭 모서리) 도형이 둥근 사각형으로 바뀜 |
| `hanji-heritage` | 중간 | 22 / 97 | fade | 한지 노이즈 질감 약해짐, 도장 회전은 유지 |
| `eco-green` | 중간 | 37 / 92 | cover | 블롭 도형이 둥근 사각형으로 바뀜 |
| `care-teal` | 중간 | 25 / 97 | fade | 거의 동일 |
| `luxury-noir` | 낮음 | 7 / 106 | fade | 거의 동일 |

→ PPTX 를 함께 줘야 하는 발표라면 **corporate-navy · minimal-mono · editorial-magazine · brutal-block · nordic-frost · stage-black · warm-seminar · care-teal · luxury-noir** 가 안전하고, glass-aurora · neon-cyber · data-slate 는 HTML 전용으로 권장.

## 5. 렌더 검증 (헤드리스 Chrome, 2026-12-09 KST, `_tools/render.js`)
콘솔 에러 0건 · 페이지 에러 0건 · 요청 실패(폰트 CDN 포함) 0건 · HTTP 4xx/5xx 0건 · 오버플로 감지 0건 · 키보드 내비 정상 20/20 · reduced-motion 즉시 전환 20/20 · 웹폰트 24종 모두 로드(24/24)
- 확인 내용: 정지 모드(`?export`) 슬라이드별 1920×1080 스크린샷, `document.fonts` 로드 상태(한글/라틴), 요소가 슬라이드 밖으로 나가는지, 라이브 모드에서 → 키 7회로 0→6 이동, `prefers-reduced-motion: reduce` 에뮬레이션에서 즉시 전환. 원본 결과: `_reports/render-report.json`.
- 전환 중간 프레임 예: `gallery/mid-transition-corporate-navy.png` (cross-fade 와 히어로 도형 모프가 동시에 진행).
- 갤러리 HTML 과 `inline.py` 로 만든 단일 HTML 도 콘솔 에러 0 으로 확인.

## 6. 다시 생성하기
```bash
cd ppt_html/templates
python3 _tools/build.py                                   # theme.css / template.json / NOTICE / preview.html / index.json
export NODE_PATH=<puppeteer-core·dom-to-pptx 가 설치된 node_modules>   # npm i puppeteer-core dom-to-pptx@2.1.3
node _tools/render.js /tmp/tpl_render && python3 _tools/compose.py     # 렌더 검증 + PNG
node _tools/export_pptx.js /tmp/tpl_pptx && python3 _tools/analyze_pptx.py   # PPTX 실측 (soffice·pdftoppm 필요)
python3 _tools/gallery.py && python3 _tools/readme.py                   # 갤러리·README
```

## 7. 미확인 / 한계
- PowerPoint·Keynote·Google Slides 에서 연 PPTX 모습과 애니메이션 재생(LibreOffice 렌더만 확인).
- 막대 차트가 PPTX 에서 짧아지는 원인, Safari·Firefox 에서의 View Transitions/폰트 렌더(Chrome 만 확인), 저사양 기기 성능(FPS 미측정).
- 폰트 CDN 은 이번 환경에서 모두 로드됐지만 오프라인·사내망에서는 시스템 폰트로 폴백된다(인라인 폰트 번들은 미구현).
- Dracula 스펙 페이지 값은 웹 페이지에서 확인(저장소 LICENSE 는 MIT 확인) — 스펙 페이지 자체의 별도 약관은 확인하지 않음.
