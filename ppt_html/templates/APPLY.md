# 적용 방법 — 스킬이 템플릿 id 로 디자인을 고르는 방식

> 대상: ppt_html 스킬(작성 예정)이 사용자가 미리 지정한 템플릿 id 로 덱을 만들 때의 절차. 2026-12-09 (KST) 기준 v0.1.

## 1. 선택 규칙
1. 사용자가 id 를 지정했으면(예: `template: nordic-frost`) 그대로 쓴다. 지정이 없으면 `index.json → templates[].use / mood` 와 요청 내용을 비교해 고른다(아래 §5 표).
2. 반드시 `index.json` 에 있는 id 만 허용. 모르는 id → 가장 가까운 후보 3개를 제시.
3. PPTX 도 필요하다고 하면 `pptx_risk` 가 `low` 인 템플릿을 우선하고, `high` 템플릿을 고른 경우 "HTML 에서만 온전히 보인다"고 미리 알린다(`template.json → pptx.observed_libreoffice`).

## 2. 덱 조립 절차
```
index.json ──> templates[id] ──> <id>/template.json (fonts, variables, animation, pptx)
                               └─> <id>/theme.css
_runtime/deck.css + theme.css + (폰트 <link>) + 슬라이드 <section>들 + _runtime/deck.js  ──>  deck.html (단일 파일)
```
1. `template.json.fonts[].css` 를 `<link rel="stylesheet">` 로 넣는다(모두 OFL, CDN).
2. `_runtime/deck.css` → `theme.css` 순서로 CSS 를 넣는다(최종 산출물은 `<style>` 인라인).
3. 슬라이드는 아래 **레이아웃 마크업 계약**만 사용해 작성한다.
4. `_runtime/deck.js` 를 마지막에 넣는다.
5. 단일 파일화: `python3 _tools/inline.py <id> out.html --slides my-slides.html --title "제목"` (CSS/JS 인라인, 폰트는 CDN 유지).

## 3. 레이아웃 마크업 계약 (모든 템플릿 공통)
```html
<div id="viewport"><main id="stage">
  <section class="slide" data-layout="cover" aria-label="표지">
    <div class="hero-shape pos-cover" data-morph="hero" data-anim="deco"></div>
    <div class="kicker" data-anim="kicker" style="--i:0">작은 머리말</div>
    <h1 class="title hero" data-anim="title" style="--i:1">큰 제목<br>두 줄</h1>
    <p class="subtitle" data-anim="body" style="--i:2">부제</p>
    <div class="meta" data-anim="body" style="--i:3"><span><b>발표</b> 이름</span><span>날짜</span></div>
  </section>
  <section class="slide" data-layout="toc">  … .kicker + h2.title + ol.toc > li > span.num + span …  <div class="foot"><span>덱 이름</span><span data-page></span></div></section>
  <section class="slide" data-layout="content"> … h2.title + .row > ul.bullets > li (strong + span) + aside.card.callout (.tag + p.lead) …</section>
  <section class="slide" data-layout="two-col"> … h2.title + .cols > .card × 2 (h3 + ul.bullets) …</section>
  <section class="slide" data-layout="data"> … h2.title + .kpis > .kpi.card × 3 (.v[data-count][data-suffix] + .l) + .bars[data-anim=chart] > .bar[style="--v:72;--j:0"] > i + b …</section>
  <section class="slide" data-layout="quote"> … blockquote.quote > span.qmark + 문장 + .cite …</section>
  <section class="slide" data-layout="closing"> … .hero-shape.pos-closing[data-morph=hero] + .kicker + h1.title.xl + p.subtitle …</section>
</main></div>
<div id="progress"></div><div id="status" role="status" aria-live="polite"></div>
```
- 애니메이션: `data-anim` 에 **역할 토큰**(`kicker title body card chart quote deco`)을 쓰면 테마가 정한 모션이 적용된다. 특정 효과를 강제하려면 이름(`fade fade-up fade-down fade-left fade-right zoom-in pop blur-in wipe-right wipe-up flip-up glitch stamp type grow-x grow-y drop skew-in pixel rise`)을 쓴다. 순서는 `style="--i:N"`.
- 단계 공개: `data-step` (→ 키로 하나씩). 카운트업: `data-count="1284" data-suffix="억"`.
- 모프: 인접 슬라이드에 같은 `data-morph` 값을 가진 요소를 두면 위치·크기·모양이 이어진다(View Transitions, 미지원 시 FLIP).
- 금지: 1920×1080 밖으로 나가는 배치, 레이아웃 계약 밖의 임의 애니메이션 라이브러리 추가(필요하면 GSAP 을 선택 모듈로), 텍스트 의사요소(`::before{content:"…"}`)로 의미 있는 글자 넣기(PPTX 에서 중복 출력됨).

## 4. 브랜드 맞춤(테마 위에 덮어쓰기)
theme.css 는 고치지 말고 별도 `<style>` 로 변수만 덮어쓴다 — 레이아웃 코드는 건드리지 않는다.
```html
<style>:root { --accent: #0a7cff; --font-display: "Gothic A1", sans-serif; --transition: slide; --anim-title: k-wipe-right; }</style>
```
슬라이드 한 장만 바꾸려면 `<section class="slide" style="--slide-bg:#000; --text:#fff">`.

## 5. 용도 → 추천 id
| 요청 키워드 | 1순위 | 대안 |
|---|---|---|
| 경영 보고, 실적, 이사회, 사업 계획 | corporate-navy | nordic-frost, data-slate |
| 투자 유치, 피치덱, 데모데이 | pitch-sunrise | glass-aurora, brutal-block |
| 기술 발표, 개발자, 아키텍처 | dev-terminal | data-slate, stage-black |
| 디자인 원칙, 미니멀, 철학 | minimal-mono | stage-black, editorial-magazine |
| 게임, e스포츠, 야간 행사 | neon-cyber | retro-pixel |
| 수업, 어린이, 교육 | edu-pastel | warm-seminar |
| 브랜드 스토리, 매거진, 문화 기획 | editorial-magazine | pastel-mocha, luxury-noir |
| 레트로, 동아리, 커뮤니티 | retro-pixel | neon-cyber |
| 제품 런칭, 앱 소개, 쇼케이스 | glass-aurora | pitch-sunrise, luxury-noir |
| 캠페인, 해커톤, 크리에이티브 | brutal-block | neon-cyber |
| 컨설팅, 전략, 기획안 | nordic-frost | corporate-navy |
| 학술, 연구, 논문 | solar-paper | nordic-frost |
| 데이터, KPI, 대시보드 | data-slate | corporate-navy |
| 컨퍼런스 강연, 키노트, 연설 | stage-black | minimal-mono |
| 워크숍, 사내 교육, 온보딩 | warm-seminar | nordic-frost |
| 포트폴리오, 스튜디오, 디자인 리뷰 | pastel-mocha | editorial-magazine |
| 전통, 공공 문화 행사, 축제 | hanji-heritage | editorial-magazine |
| ESG, 지속가능, 환경 | eco-green | care-teal |
| 의료, 공공기관, 접근성 우선 | care-teal | corporate-navy |
| 프리미엄, VIP, 갤러리 | luxury-noir | editorial-magazine |

## 6. PPTX 를 함께 낼 때
1. `index.json → pptx_anim_map` 으로 각 요소의 해석된 키프레임(`getComputedStyle(el).getPropertyValue('--a')`)을 dom-to-pptx 클래스로 바꾸고, `pptx_transition_map` 으로 슬라이드 전환 클래스를 붙인다 — 구현 예: `_tools/export_pptx.js`.
2. 덱은 `?export` 로 열어 정지 상태로 내보낸다(애니메이션 최종 상태, 카운트업은 최종 숫자).
3. 결과를 `template.json → pptx.risks / observed_libreoffice` 와 함께 사용자에게 고지(예: "유리 효과·글로우는 PPTX 에서 사라짐").

## 7. template.json 필드 요약
`id, name, name_en, version, use, mood` · `origin{kind(차용|참고|자체), note, sources[{name,url,license,copyright}]}` · `license{template, upstream[], notice_file}` · `fonts[{family, css, license, source}]` · `variables{CSS 변수 전체}` · `animation{roles{역할: 키프레임}, transition, duration, easing, stagger, morph, pptx_map, pptx_transition}` · `layouts[]` · `pptx{risk_level, risks[{level,item,where,effect}], common[], observed_libreoffice, observed_common[], tested{도형·그림 수, 전환, 입장 효과 수, 렌더 결과…}}` · `files{}`.

## 8. 새 템플릿 추가
`_tools/themes.py` 에 항목 추가(외부 출처가 있으면 `registry.py → SOURCES` 에 라이선스를 **직접 확인 후** 기록, 불분명하면 `kind: 참고` 로 값 복사 금지) → `build.py` → `render.js` → `compose.py` → (PPTX 필요 시) `export_pptx.js` + `analyze_pptx.py` → `gallery.py` → `readme.py`.
