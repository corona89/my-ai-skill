# Claude Code 2.1.337 · Linux x64 · 2026-12-09 KST — 스킬 인식 점검

- 설치: `npm install --prefix <임시> @anthropic-ai/claude-code` → `2.1.337 (Claude Code)` (설치 자체는 무료).
- `claude doctor`(설정 읽기만, 로그인 불필요): 설치 정상("No installation issues found"), 로그인 없음 표시. **스킬 목록은 출력하지 않음.**
- `claude --help` 의 비대화형 명령(agents, auth, doctor, mcp, plugin …)에 스킬 목록 명령이 없음.

## 결과: **미확인**
- 스킬 목록은 대화형 세션의 `/skills` 또는 `-p` 실행으로만 볼 수 있는데, 둘 다 로그인(구독/API 키)과 모델 호출이 필요해 규칙(LLM 호출·로그인 금지)에 따라 실행하지 않음.
- 파일 배치는 확인: `~/.claude/skills/ppt-html-make/SKILL.md`, `~/.claude/skills/ppt-html-templatize/SKILL.md` 가 레포를 가리키는 링크(설치 스크립트 테스트로 검증). 실제 인식은 로그인 가능한 환경에서 `/skills` 로 확인 필요.
- T-07(중복)은 Claude Code 가 `~/.agents/skills` 를 읽지 않으므로 해당 없음(문서 기준, 미실측).
