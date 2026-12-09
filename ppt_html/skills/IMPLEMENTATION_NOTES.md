# 구현 메모 (ppt-html-make 0.1.0, 2026-12-09 KST)

기획서: [`../SKILL_SPEC.md`](../SKILL_SPEC.md) · 결정 D-01~D-19 = 기획서 권장값, **D-20 = OpenCode 2.x 확정**.

## 기획서와 다르게 한 것
| 항목 | 기획서 | 구현 | 이유 |
|---|---|---|---|
| 헤드리스 브라우저 제어 | `puppeteer-core` (선택 의존) | **자체 CDP 클라이언트**(`scripts/lib/cdp.mjs`, RFC6455 WebSocket + `DevToolsActivePort`) | Node 18+ 표준 모듈만으로 동작 → npm 설치 0. Linux 에서 샌드박스 실패 시 `--no-sandbox` 자동 재시도 |
| 텍스트 의사요소 검사 | 모든 슬라이드 | `custom` 슬라이드와 정적 HTML 에서만 오류 | 템플릿 장식(`::before` 도형 등)이 `content` 를 쓰므로 오탐 |
| OpenCode 서브에이전트 이름 | `ppt-designer` | `ppt-reviewer` | 역할이 "쓰기 금지·검증 전용 리뷰어"라 이름을 맞춤 |
| 렌더 reduced-motion 검사 | 전체 애니메이션 | `#stage` 안 CSSAnimation 만 | 진행 막대(`#progress`) CSS transition 오탐 제거 |
| 웹폰트 로드 판정 | `document.fonts` 상태 | 검사 전 `document.fonts.load()` 로 패밀리 선로딩 | 미사용 폰트 "not loaded" 오탐 제거 |

## 결정 반영
- 라이선스: 레포 MIT 유지, 템플릿 메타의 "라이선스 미지정" 문구를 MIT 로 정정(`template.json` 20개, `_tools/build.py`, README 2곳).
- 폰트 폴백(D-폰트): 번들 시 `font-family` 끝에 `"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", "Noto Sans KR", "NanumGothic", sans-serif` 접미사(serif: AppleMyungjo·Batang·Noto Serif CJK KR…, mono: D2Coding·Noto Sans Mono CJK KR…)를 붙임(`scripts/lib/fonts.mjs`).
- 기본 출력: `./ppt-out/<slug>/deck.html`, 기존 파일은 덮어쓰지 않고 `-2…` (`--force` 로 덮어쓰기).
- `.pptx` 입력은 v1 미지원. `--pptx` 는 옵트인(L2 모션 → L1 대체, 고위험 템플릿 경고 + 저위험 대안 제시).
- 런타임 `deck.js` 에 슬라이드별 `data-transition`(강도 max 의 전환 순환) 지원 추가, 인쇄 CSS 에서 빈 마지막 페이지 제거.

## OpenCode 2.x 기준(D-20)
- 스킬: `~/.agents/skills`(호환 경로) 정본 + 선택 `~/.config/opencode/skills` / `.opencode/skills`, ID = 폴더명, `skill` 도구 · `@ppt-html-make`.
- 커맨드: `~/.config/opencode/commands/ppt.md`(프로젝트 `.opencode/commands/`), frontmatter `description`, 본문 `$ARGUMENTS`.
- 에이전트: `agents/ppt-reviewer.md`, `mode: subagent`, `permissions: [{action, resource, effect}]` 배열.
- 1.x(단수 경로·`permission` 객체)는 참고로만 문서화, 설치기는 만들지 않음.

## 미확인(실기기/실 CLI 필요)
- (2단계에서 갱신) OpenCode 2.5.0 은 스킬 **목록 인식**까지 확인(아래 2단계 절). 자동 선택·로드 후 실행은 모델 호출이 필요해 미확인.
- Windows 실기기에서 install.ps1(Junction) — Linux 의 PowerShell 7 로만 시험(Junction 미지원 → 복사 폴백 경로 확인).
- PowerPoint/Keynote 에서 PPTX 애니메이션 재생, Safari/Firefox 동작.

---

# 2단계: ppt-html-templatize 0.1.0 (2026-12-09 KST)

기획서 §8(역방향 템플릿화) 구현. 파이프라인 T0~T8, 산출 규격은 기존 `templates/` 와 같고 `./.ppt-html/templates/<id>/` 에 저장 + `index.json` 등록.

## 기획서와 다르게 한 것
| 항목 | 기획서 | 구현 | 이유 |
|---|---|---|---|
| 공유 코드 위치 | `skills/_shared/` | 각 스킬 `scripts/shared/` 에 **생성 복사본**(`tools/bundle.mjs`, "생성물" 머리말, check-sync 로 정본 일치 검사) | 스킬 폴더가 자기완결이어야 함(Gemini `skills install --path`·복사 설치·T-15) |
| Marp · Slidev 어댑터 | 전용 어댑터 | 마커만 감지하고 **generic 으로 처리 + 경고** | 실제 출력 구조 확인 전(기획서도 '미확인'), 코퍼스 미확보 |
| 비 16:9 | 중앙 16:9 영역 측정 또는 중단 | 1920×1080 **레터박스**로 정규화해 측정, 여백은 레터박스 오프셋을 빼고 계산, 경고 | 4:3·960×700 덱에서 내용 잘림 방지 |
| 자동 보정 | 모델 수정 중심 | `run` 이 배경색 재지정·넘침 축소만 자동(최대 3회), 나머지는 모델이 spec 수정 | 방향을 알 수 없는 보정(크기 비율 등)은 자동으로 하지 않음 |
| 20자 일치 검사 | 원본 vs 산출물 | 우리 런타임·내장 테마에도 있는 구간(일반 CSS 문법)은 제외 | `text-transform: uppercase` 같은 오탐 제거 |
| ours 어댑터 | CSS 변수 직접 읽기 | + 구조 요소 색 덮어쓰기(`.kpi .v` 등)를 탐침으로 찾아 `layout_css` 로 이식 | neon-cyber 처럼 테마가 런타임 기본 색 규칙을 바꾼 경우 |

## 결과
- 라운드트립(내장 20종 preview → 추출 → 비교): **final 18/20** (`tools/templatize-roundtrip.mjs`). draft 2종: corporate-navy(상단 띠 `::after` 장식은 옮기지 않음), pitch-sunrise(목차·인용·마무리의 장식/그라디언트 차이).
- 시연: (a) ppt-html-make 덱 → `paper-seal` final 8/9, (b) reveal.js 6.0.2 demo → `charcoal-sky` draft 1/12 (`screenshots/templatize/README.md`).
- 테스트: `tests/templatize-unit.test.mjs`(12) · `tests/templatize-e2e.test.mjs`(7, reveal 은 `REVEAL_DIR` 있을 때만).

## 명도 대비 보정(선택 과제, `templates/_tools/themes.py` → `build.py` 재생성)
| 템플릿 | 변경 | 이유(렌더 검증 low_contrast) |
|---|---|---|
| pitch-sunrise | `--accent` #ff5a36→#d4380f, 표지 그라디언트 #c8400c→#b0500a · 표지 `--text-2` #fff4ec · 표지 `--accent` #fff | 강조·태그·목차 번호 2.9~3.1, 표지 흰 글자 vs 노란 끝색 1.8 |
| edu-pastel | 키커·목차 번호·`--accent-ink` 글자 #2a2440(파스텔 배경 유지), `.kpi .v` #c2185b | 흰 글자 vs 파스텔 2.2~2.5 |
| brutal-block | `--accent` #ff5ca8→#e8308a | 목차 번호 2.82 |
| nordic-frost | `--accent` #5e81ac→#4a6a94 | 태그 3.5 |
| solar-paper | `--text-2` #586e75→#4d6168 | 태그·KPI 라벨 4.39 |
| warm-seminar | `--text-2` #6b7f88→#566a73, `--accent` #0288d1→#0277bd | 보조 글자 3.7~3.9, 태그 3.86 |
- 렌더 검증기 수정: 그라디언트 슬라이드 배경을 검은색으로 가정하던 오탐/누락 → 색 정지점 전부와 비교(최악값). 수정 후 20종 preview 모두 low_contrast 0.
- 6종 `preview.png`/`preview-sheet.png`, `gallery/contact-sheet.png` 재생성(ppt-html-make `shots` + `_tools/compose.py`).

## CLI 실측(LLM 호출 없음)
- OpenCode 2.5.0(`@opencode/cli`): 두 스킬·`/ppt`·`/ppt-template`·`ppt-reviewer` 인식, **T-07 중복 노출 없음**(link·copy 모두). `tests/transcripts/opencode-2.5.0-linux-2026-12-09.md`, `tools/cli-skill-probe.sh`.
- Claude Code 2.1.337: 설치·`claude doctor` 정상, 스킬 목록은 로그인·모델 호출이 필요해 **미확인**. `tests/transcripts/claude-code-2.1.337-linux-2026-12-09.md`.

## 남은 한계(미확인 포함)
- Marp·Slidev 실제 덱, JS 구동 모션(GSAP 등) 추출, `.pptx` 입력(D-13 → v1.1).
- 합격선(M1~M6)은 초기 가설 — 외부 덱 코퍼스로 보정 필요.
- reveal `auto-animate` 슬라이드는 정지 상태 텍스트가 측정되지 않는 경우가 있음(데모 12번).
