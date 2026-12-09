# ppt-html 스킬 설치

대상: **OpenCode 2.x**(1순위) · Claude Code · Codex CLI · Gemini CLI · Cursor. 요구: Node.js 18+ (npm 의존성 0). 헤드리스 렌더 검증·스크린샷·PDF 에는 Chrome/Chromium/Edge 가 있으면 좋고(없으면 건너뜀, 종료 코드 2), PPTX 내보내기는 선택(`export --pptx --install-deps` 가 `dom-to-pptx@2.1.3` 을 사용자 캐시에 설치).

## 1. 스크립트로 설치(권장)
정본 1벌 = `~/.agents/skills/<스킬>` (OpenCode 2.x 전역 호환 경로 · Codex · Gemini CLI · Cursor), Claude Code 용 `~/.claude/skills/<스킬>` 링크를 추가합니다. 링크는 레포의 `ppt_html/skills/<스킬>` 을 직접 가리키므로 `git pull` 만으로 갱신됩니다.

```bash
# macOS / Linux / WSL / Git Bash
bash ppt_html/install/install.sh                 # 두 스킬(ppt-html-make·ppt-html-templatize) 링크 설치 + OpenCode 2.x /ppt · /ppt-template 커맨드
bash ppt_html/install/install.sh --dry-run       # 할 일만 출력
bash ppt_html/install/install.sh --mode copy     # 링크 대신 복사(.installed-by 마커 기록)
bash ppt_html/install/install.sh --scope project --project-dir . --target opencode,claude --agents-md
bash ppt_html/install/install.sh --uninstall     # 우리가 만든 링크/복사본/커맨드만 제거
```
```powershell
# Windows (PowerShell 5.1+ / 7) — Junction(관리자 권한 불필요) → 실패 시 복사 폴백
powershell -ExecutionPolicy Bypass -File ppt_html\install\install.ps1
powershell -ExecutionPolicy Bypass -File ppt_html\install\install.ps1 -Mode copy
powershell -ExecutionPolicy Bypass -File ppt_html\install\install.ps1 -Uninstall
```
옵션(두 스크립트 공통 의미): `--target/-Target agents,claude(기본)|opencode|codex|gemini|cursor|all` · `--scope user|project` · `--mode link|copy`(PS: `auto|junction|symlink|copy`) · `--skills make,templatize|all` · `--no-opencode-command` · `--opencode-agent`(리뷰 서브에이전트 `ppt-reviewer`) · `--agents-md` · `--dry-run` · `--uninstall` · `--force`.

안전 규칙: 남이 만든 같은 이름 폴더/파일은 건너뜁니다. `--force` 일 때만 `<이름>.bak-<시각>` 으로 **옮기고**(삭제하지 않음) 설치합니다. 제거는 우리 링크·마커가 있는 복사본·마커가 있는 커맨드 파일만 지웁니다. 네트워크 접근·비밀값 없음.

## 2. OpenCode 2.x 네이티브 소스(링크 없이)
`opencode.json(c)` 에 레포 폴더를 스킬 소스로 추가해도 됩니다(OpenCode 2.x docs/skills "Sources").
```jsonc
{ "skills": ["~/src/my-ai-skill/ppt_html/skills"] }
```
`/ppt`·`/ppt-template` 커맨드만 따로 쓰려면 `install/opencode/commands/ppt.md`·`ppt-template.md` 를 `~/.config/opencode/commands/` (프로젝트: `.opencode/commands/`) 에 복사합니다. 리뷰 서브에이전트는 `install/opencode/agents/ppt-reviewer.md` (2.x `mode: subagent`, `permissions` 배열 문법).

> 참고(지원 대상 아님): OpenCode 1.x 는 단수 경로(`.opencode/skill/`, `command/`)와 `permission` 객체 문법을 썼습니다. 이 저장소는 2.x 기준만 시험합니다.

## 3. 설치 확인
| CLI | 확인 |
|---|---|
| OpenCode 2.x | 새 세션에서 `@ppt-html-make` 또는 `/ppt 분기 실적 보고 template=corporate-navy` · 템플릿 추출 `@ppt-html-templatize` / `/ppt-template talk/index.html` |
| Claude Code | `/ppt-html-make`, `/ppt-html-templatize` (또는 `/skills`) — `~/.claude/skills` 링크/복사본을 읽음 |
| Codex CLI | `$ppt-html-make` |
| Gemini CLI | `/skills list` |
| Cursor | 채팅에서 `/ppt-html-make` |
| 스크립트 | `node ~/.agents/skills/ppt-html-make/scripts/ppt-html.mjs doctor` · `node ~/.agents/skills/ppt-html-templatize/scripts/templatize.mjs doctor` |

주의: OpenCode·Cursor 는 `~/.agents/skills` 와 `~/.claude/skills` 를 모두 읽습니다. 링크 설치면 두 경로가 같은 폴더라 내용 차이는 없습니다.
**OpenCode 2.5.0 실측(2026-12-09 KST, Linux)**: link·copy 설치 모두 `ppt-html-make`·`ppt-html-templatize` 가 **한 번씩만** 목록에 나오고 경로는 `~/.agents/skills/…`(나중 소스)로 해석됨 — T-07 중복 노출 없음. `/ppt`·`/ppt-template` 커맨드, `ppt-reviewer(subagent)` 도 인식. 기록: [`../tests/transcripts/`](../tests/transcripts/).

### LLM 호출 없이 OpenCode 2.x 인식 점검
```bash
npm install --prefix /tmp/oc @opencode/cli        # 무료, 로그인 불필요
OPENCODE_BIN=/tmp/oc/node_modules/.bin/opencode bash ppt_html/tools/cli-skill-probe.sh link   # 또는 copy
```
임시 HOME 에 설치 → `opencode serve`(127.0.0.1, 임시 비밀번호) → `opencode api GET /api/skill|/api/command|/api/agent` 로 목록만 조회하고 서버를 끕니다. 모델 호출·로그인 없음.
