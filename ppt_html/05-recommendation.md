# 05. 스킬 제작용 권장 스택과 다음 단계

> 조사 기준일 2026-12-09 (KST). 이 문서는 01~04 의 확인 사실에 근거한 **제안**이며, ⚠️ 표시는 우리 판단이다. 스킬 자체는 아직 만들지 않았다.

## 1. 한 줄 결론
**"고정 1920×1080 단일 HTML 런타임(자체 제작, 무의존) + CSS/View Transitions/WAAPI 애니메이션 어휘를 기본으로 하고, GSAP 은 선택 모듈, PDF 는 Playwright, PPTX 는 dom-to-pptx 의 '호환 서브셋'으로 병행 산출"** 한다. 프레임워크가 꼭 필요하면 reveal.js 6.0.2 (auto-animate) 가 대안.

## 2. 권장 스택 (레이어별)

| 레이어 | 1순위 | 대안 / 보완 | 근거 |
|---|---|---|---|
| 슬라이드 런타임 | **자체 제작 제로 의존 HTML** (샘플 `samples/animated-deck.html` 가 출발점) | reveal.js 6.0.2 (MIT, ★72,726, 2026-09-10) | 단일 파일 산출·완전한 통제·PPTX 좌표 매핑 용이 / frontend-slides(★34k)도 같은 노선. reveal 은 성숙하지만 PPT식 절대 배치를 위해 CSS 보정 필요 |
| 캔버스 | `#stage` 1920×1080 + `transform: scale(min(vw/1920, vh/1080))` 레터박스 | — | 01 문서 §3 (방식 A) |
| 입장/강조 애니메이션 | CSS `@keyframes` + `data-anim` + `--i` 스태거 | anime.js(v5 고정), GSAP(SplitText) | 무의존, GPU 합성(transform/opacity) |
| 모프 전환 | View Transitions API (`view-transition-name`) + **WAAPI FLIP 폴백** | reveal `data-auto-animate`, GSAP Flip | 지원률 93.33% (caniuse), Safari 18/Firefox 144+ 에서도 가능 |
| 고급(텍스트 분할·타임라인) | **GSAP 3.15.1 고정** (Flip/SplitText 포함 무료) | anime.js | 라이선스는 "No Charge"(노코드 빌더 경쟁 금지 조건) — 템플릿에서 선택 로드 |
| 접근성 | `prefers-reduced-motion` + `M` 키 토글 + ARIA | — | 02 문서 §8 |
| PDF | Playwright `page.pdf({preferCSSPageSize:true, printBackground:true})` + `@page{size:1920px 1080px}` | DeckTape(reveal 등) | ✅ 5페이지 1440×810pt 검증 |
| PPTX (편집형) | **dom-to-pptx 2.1.3** + 호환 서브셋 클래스 | `pptx_motion.py` 방식(python-pptx+lxml)으로 XML 후처리 | ✅ `p:transition`/`p:timing` 생성 확인 |
| PPTX (폴백) | 슬라이드 PNG → PptxGenJS `addImage` (또는 Slidev/Marp export) | — | 애니메이션 0, 시각 100% |
| QA | Playwright 스크린샷(전환 중간 프레임 포함), 콘솔 에러, reduced-motion 에뮬레이션, 오버플로 검사 | python-pptx 열기, soffice PDF 변환, validate 스크립트 | 이번 실험에서 같은 방식으로 검증 |

## 3. "듀얼 어휘" 설계 — 핵심 아이디어
HTML 의 풍부한 연출과 PPTX 의 제한된 네이티브 애니메이션을 한 소스로 잇기 위해, 스킬이 정의하는 **애니메이션 어휘** 를 두 층으로 나눈다.

| 어휘 층 | 예 | 재생 | PPTX 변환 |
|---|---|---|---|
| **호환 서브셋(PPTX-safe)** | fade-in, fly-in(to-up/down/left/right), zoom-in, wipe-in, split-in, bounce-in, appear + 퇴장 쌍, 전환 fade/push/zoom/wipe… | HTML 에서 CSS 로 재생, 내보낼 때 dom-to-pptx 클래스로 1:1 치환 | 네이티브 (✅) |
| **HTML 전용(풍부)** | 모프, 카운트업, SVG 드로잉, 글자 분할, 파티클/canvas FX, 패럴랙스, 스크럽 | HTML 에서만 | 정적 상태 또는 가까운 호환 효과로 **자동 다운그레이드**(표로 문서화), 사용자에게 "PPTX 에서는 사라짐" 고지 |

구현 방식 제안(⚠️): 슬라이드 요소에 `data-anim="fly-in" data-dir="up" data-dur="700" data-trigger="after"` 형식의 속성을 쓰고, (1) 런타임 CSS 는 이 속성을 읽어 재생, (2) PPTX 내보내기 스크립트는 같은 속성을 읽어 dom-to-pptx 클래스(`fly-in to-up animate-duration-[700] animate-trigger-after`)로 변환한 뒤 export. 한 곳(속성)만 쓰게 하면 LLM 프롬프트가 단순해지고 불일치가 줄어든다.

## 4. 스킬 폴더 구조 제안 (아직 미작성)
```
ppt_html/                       # 스킬 루트(제안)
├─ SKILL.md                     # 트리거 설명, 불변 규칙, 워크플로우, 체크리스트 (≤ ~300줄)
├─ references/
│  ├─ animation-vocabulary.md   # data-anim 어휘, 시간/곡선, PPTX 호환 여부 표
│  ├─ design-rules.md           # 04 문서 §3 의 타이포·그리드·밀도 규칙
│  ├─ pptx-mapping.md           # 호환 서브셋 ↔ dom-to-pptx ↔ XML preset 표
│  └─ layouts.md                # 슬라이드 유형 카탈로그
├─ assets/
│  ├─ deck-template.html        # 런타임(스테이지·내비·reduced-motion·print) + 슬롯
│  ├─ animations.css            # 어휘 구현 (keyframes)
│  └─ themes/*.css              # 스타일 프리셋(3~6개)
└─ scripts/
   ├─ qa.mjs                    # Playwright: 스크린샷·콘솔·오버플로·reduced-motion
   ├─ export-pdf.mjs            # page.pdf
   ├─ export-pptx.mjs           # data-anim → dom-to-pptx 클래스 변환 후 export
   └─ postprocess_pptx.py       # (선택) Morph/노트/전환 XML 후처리 + 열기 검증
```

## 5. 워크플로우 제안 (SKILL.md 골격)
1. 요구 수집(주제·청중·분량·분위기·PPTX 필요 여부·브랜드/폰트) — 질문은 최소화.
2. 개요 → 슬라이드별 한 문장 메시지 + 레이아웃 유형 + 애니메이션 의도.
3. 스타일 프리셋 3개 미리보기 → 선택 (frontend-slides 방식).
4. 템플릿에 슬롯 채우기(생성) — 불변 규칙: 1920×1080, 어휘 외 애니메이션 금지, reduced-motion 필수.
5. QA 스크립트 실행 → 수정 반복(오버플로, 콘솔 에러, 모프 중간 프레임 확인).
6. 산출: `deck.html`(+`deck.pdf`, 요청 시 `deck.pptx`) + 사용 안내(키 조작·PPTX 에서 달라지는 점).

## 6. 다음 단계 (우선순위 순)
| # | 작업 | 산출 | 비고 |
|---|---|---|---|
| 1 | 사용자 결정 받기: ① 단일 HTML 런타임 vs reveal.js ② PPTX 필요 수준(이미지/편집형/애니메이션 포함) ③ GSAP 허용 여부 ④ 기본 폰트(Pretendard CDN vs 로컬) | 결정 메모 | 이후 설계 분기 |
| 2 | 실제 **PowerPoint/Keynote/Google Slides 에서 dom-to-pptx 출력 열어보기**(애니메이션 재생, wipe 표기 확인) | 호환성 표 | 현재 최대 미검증 |
| 3 | 어휘 확정(호환 서브셋 10+10+전환 N개) 및 `animations.css` 구현, 샘플 1 에 반영 | `animations.css`, 어휘 문서 | 샘플 1 의 `data-anim` 기반 확장 |
| 4 | `export-pptx.mjs`: data-anim → dom-to-pptx 클래스 치환, 스타일 화이트리스트 위반 검사(그라디언트·clip-path 폴백 경고) | 스크립트 | dom-to-pptx STYLE_WHITELIST 확인 필요 |
| 5 | Morph XML 후처리(`p159:morph` + `mc:AlternateContent`, `!!이름` 매칭) 프로토타입 | `postprocess_pptx.py` | `pptx_motion.py`(Akxan, MIT) 구조 참고 |
| 6 | QA 스크립트(`qa.mjs`): 슬라이드별 스크린샷, 텍스트 오버플로, 콘솔 에러, reduced-motion 비교 | 스크립트 | 이번 실험 코드 재사용 |
| 7 | 성능 실측(FPS·메모리, 40+ 슬라이드), Safari/Firefox 에서 View Transition 동작 확인 | 측정표 | 현재 미측정 |
| 8 | SKILL.md 초안 + 스타일 프리셋 3종 + 테스트 덱 3개(영문/한글/데이터 중심) | 스킬 v0.1 | 위 결정 후 |

## 7. 위험과 대응
| 위험 | 영향 | 대응 |
|---|---|---|
| dom-to-pptx 는 ★401 의 비교적 작은 프로젝트, 기여 커밋의 대부분이 한 명(atharva9167j 133건, 다음 기여자 7건 — ✅ contributors API) | 호환성/유지보수 | 버전 고정(2.1.3), 폴백(이미지 PPTX), XML 후처리 레이어 분리 |
| PowerPoint 실제 재생 미검증 | PPTX 애니메이션 신뢰도 | 다음 단계 2 를 첫 작업으로 |
| anime.js v4→v5 급변, GSAP 4 beta | LLM 지식과 API 불일치 | CDN 버전 고정, 기본 레이어에서 제외 |
| GSAP 라이선스 조건 | 배포 템플릿이 "애니메이션 빌더"로 해석될 위험 | 선택 모듈, 기본 비포함 |
| View Transitions 미지원/버그 환경 | 모프 안 보임 | WAAPI FLIP 폴백 + reduced-motion 시 즉시 전환 |
| 한글 폰트 미설치 환경(PPTX) | 레이아웃 깨짐 | PPTX 용 폰트 화이트리스트, 임베딩 검토 |
| 긴 발표/큰 이미지로 인한 성능 저하 | 끊김 | 비활성 슬라이드 `visibility:hidden`, 이미지 사전 로드, 동시 애니메이션 제한 |
| 외부 CDN 의존 | 오프라인 발표 실패 | 최종 산출물은 런타임 인라인(기본) + 선택 모듈은 로컬 번들 옵션 |

## 8. 미확인 사항 정리 (이 문서에 영향)
- PowerPoint/Keynote/Google Slides 에서의 실제 재생, Safari/Firefox 에서의 샘플 동작(이번엔 헤드리스 Chrome 만 사용).
- anime.js v5 CDN 번들 동작, Motion 번들/라이선스 세부, FPS 실측.
- dom-to-pptx 의 한글 폰트 임베딩 결과, 복잡 CSS(그라디언트 외) 폴백 범위.
