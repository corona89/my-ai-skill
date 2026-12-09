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
- OpenCode 2.x · Claude Code 에서 실제 스킬 로드/자동 호출(이 박스에 두 CLI 미설치 — 로드 시험 안 함).
- Windows 실기기에서 install.ps1(Junction) — Linux 의 PowerShell 7 로만 시험(Junction 미지원 → 복사 폴백 경로 확인).
- PowerPoint/Keynote 에서 PPTX 애니메이션 재생, Safari/Firefox 동작.
