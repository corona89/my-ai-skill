# 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| `알 수 없는 템플릿 id` (종료 3) | 목록에 없는 id. 메시지의 가까운 후보 또는 `templates --list` 의 값 사용 |
| `deck.json 스키마 오류` (종료 3) | 메시지의 경로(`slides[3].bullets` 등)대로 수정. `build --check-spec` 으로 재검사 |
| validate render 가 종료 2 | Chrome/Edge/Chromium 없음. 설치하거나 `CHROME_PATH` 지정. 그 전까지는 "렌더 검증 생략"으로 보고 |
| `Chrome 실행 실패` | 컨테이너에서 샌드박스 불가일 수 있음(Linux 는 자동으로 `--no-sandbox` 재시도). 경로 확인 |
| 오버플로 오류 | 문장 줄이기, 불릿 수 줄이기, 슬라이드 나누기. 오프라인이면 폴백 폰트가 더 넓을 수 있음 → `--offline` 으로 재확인 |
| 웹폰트 미로드 경고 | 인터넷 차단. 시스템 폰트(Apple SD Gothic Neo / Malgun Gothic / Noto Sans CJK KR)로 표시됨 |
| 대비 부족 경고 | 템플릿 장식 텍스트(kicker 등)에서 흔함. 본문이면 `vars` 로 `--text-2` 등을 조정 |
| 출력이 `deck-2.html` | 덮어쓰기 방지. 덮어쓰려면 사용자 동의 후 `--force` |
| PPTX 종료 2 | dom-to-pptx 미설치 → `export.md` 절차 |

## CLI 별 메모 (2026-12-09 KST 공식 문서 기준)

### OpenCode 2.x (기준 버전, D-20 확정)
- 스킬 탐색: 전역 `~/.config/opencode/skills`, 호환 `~/.agents/skills`·`~/.claude/skills`, 프로젝트 `.opencode/skills`·`.agents/skills`·`.claude/skills`. **ID 는 폴더 경로로 결정**(`ppt-html-make`).
- 같은 ID 가 여러 곳에 있으면 나중에 등록된 소스가 이긴다(순서: `.claude/skills` → `.agents/skills` → `~/.config/opencode/skills` → `.opencode/skills` → 설정 `skills` 배열). 링크 설치는 두 곳 모두 같은 폴더를 가리키므로 내용 차이 없음.
- 직접 로드: 프롬프트에 `@ppt-html-make`. 모델은 `skill` 도구에 `{"id": "ppt-html-make"}` 로 로드하고, 스킬 기준 디렉터리를 함께 받는다.
- `/ppt` 커맨드(설치 스크립트가 `~/.config/opencode/commands/ppt.md` 로 설치): `/ppt <주제 또는 파일> [template=id]`.
- 권한(V2 문법): `"permissions": [{ "action": "skill", "resource": "ppt-html-*", "effect": "allow" }]`.
- 레포를 직접 소스로: `opencode.jsonc` 에 `"skills": ["~/src/my-ai-skill/ppt_html/skills"]`.
- 참고(지원 대상 아님): 1.x 계열 문서의 단수 경로(`.opencode/skill/`)·`permission` 객체 문법은 2.x 에서 쓰지 않는다.

### Claude Code
- 개인 `~/.claude/skills/ppt-html-make/`(심볼릭 링크 가능, 대상의 SKILL.md 를 읽음), 프로젝트 `.claude/skills/`. `/ppt-html-make` 로 직접 호출.
- 스킬 디렉터리는 세션 중에도 변경을 감지한다. 새 최상위 폴더가 안 보이면 재시작.
- 스킬 본문에서 `${CLAUDE_SKILL_DIR}` 가 스킬 폴더 경로로 치환된다.
- Claude Code 는 `.agents/skills` 를 읽지 않으므로 `~/.claude/skills` 링크가 필요하다(설치 스크립트 기본값).

### Codex CLI · Gemini CLI · Cursor
- 모두 `~/.agents/skills` 를 읽는다(Codex `$ppt-html-make`, Gemini `/skills list`, Cursor `/ppt-html-make`). 실동작은 미확인.
