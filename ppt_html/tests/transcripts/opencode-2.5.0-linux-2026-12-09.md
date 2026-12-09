# OpenCode 2.5.0 · Linux x64 · 2026-12-09 KST — 스킬 인식(P1) 점검

- 설치: `npm install --prefix <임시> @opencode/cli` → `opencode v2.5.0` (무료, 로그인 없음). 1.x 계열 `opencode-ai`(latest 1.19.6) 는 쓰지 않음.
- 방법(LLM 호출 없음): 임시 HOME 에 `install/install.sh [--mode link|copy] --opencode-agent` → 프로젝트 폴더에서 `opencode serve --hostname 127.0.0.1`
  (임시 `OPENCODE_PASSWORD`) → `opencode api --server … GET /api/skill`, `/api/command`, `/api/agent` → 서버 종료. 재현 스크립트: `tools/cli-skill-probe.sh`.
- 참고: `opencode api --standalone` 은 요청마다 새 서버를 띄워 스킬 스캔이 끝나기 전에 빈 목록(`data: []`)을 돌려주는 경우가 있어, 상주 서버 + 재시도로 확인함.

## 결과
| 항목 | link 설치 | copy 설치 |
|---|---|---|
| P1 스킬 목록 | `ppt-html-make`, `ppt-html-templatize` ✅ | ✅ |
| 해석 경로 | `~/.agents/skills/<id>/SKILL.md` | 같음 |
| T-07 `~/.agents/skills` + `~/.claude/skills` 동시 존재 | **중복 없음** — ID 당 1개(문서의 "나중 소스가 대체"와 일치) | **중복 없음** |
| 커맨드 | `ppt`, `ppt-template` ✅ | ✅ |
| 에이전트 | `ppt-reviewer (subagent)` ✅ | ✅ |
| description 길이 | 470 / 514 자 | 같음 |

```text
skills  : opencode ← skill://opencode/SKILL.md
          report ← skill://report/SKILL.md
          browser ← skill://browser/SKILL.md
          ppt-html-make ← ~/.agents/skills/ppt-html-make/SKILL.md
          ppt-html-templatize ← ~/.agents/skills/ppt-html-templatize/SKILL.md
중복 ID : 없음
commands: init, review, goal, automation, ppt-template, ppt
agents  : build(primary), general(subagent), explore(subagent), compaction(primary), title(primary), summary(primary), plan(primary), ppt-reviewer(subagent)
```

## 미확인(모델 호출이 필요해 하지 않음)
- P2 자연어 요청 시 자동 선택, P3 `skill` 도구 로드 후 `doctor` 실행, P4~P6 — 모델 공급자 로그인/유료 호출 필요.
