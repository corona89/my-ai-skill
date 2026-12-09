# ppt_html 스킬 기획서 — 애니메이션 극대화 HTML 프레젠테이션 스킬 + 역방향 템플릿화 스킬

| 항목 | 내용 |
|---|---|
| 작성일 | 2026-12-09 (KST) |
| 기준 레포/커밋 | `corona89/my-ai-skill` · 로컬 `/workspace/my-ai-skill-repo` · **HEAD = `9f3361482f4183e53d548ceb83a4ffeaae6ae4e0` (`9f33614`, "Add 20 design templates for ppt_html") — 요청서의 기준 커밋과 일치함을 `git rev-parse HEAD` 로 확인** · 작업 트리 clean(작성 시작 시점) |
| 문서 성격 | **기획서(문서만).** 코드·템플릿·기존 파일은 변경하지 않았고 커밋/푸시도 하지 않았다. 이 파일(`ppt_html/SKILL_SPEC.md`)만 새로 만든다. |
| 입력 자료 | `ppt_html/01~05-*.md`(조사), `ppt_html/templates/`(템플릿 20종·`_runtime`·`_tools`·`index.json`), 아래 §2 의 공식 문서 |
| 표기 규칙 | ✅ = 이번 작업(2026-12-09 KST)에 공식 문서/`gh api`/로컬 파일로 직접 확인 · 📝 = 문서를 읽었으나 동작은 재현하지 않음 · ⚠️ = 설계상 추정/권고 · **미확인** = 확인 못함(§14 에 모음) |
| 범위 | 스킬 2개: ① `ppt-html-make`(HTML 프레젠테이션 생성) ② `ppt-html-templatize`(기존 덱 → 새 템플릿 역추출). 대상 CLI는 OpenCode 가 1순위이고 Claude Code · Codex CLI · Gemini CLI · Cursor 에서도 같은 폴더가 그대로 동작해야 한다. |

> **결정 기록 (2026-12-09 KST, 사용자 승인)** — 이 기획서를 기준으로 구현을 시작했다.
> - 스킬 ① 이름은 `ppt-html-deck` 이 아니라 **`ppt-html-make`** 로 확정(문서 내 이름 일괄 변경). 스킬 ② 는 `ppt-html-templatize`.
> - D-01~D-19 는 아래 §13 의 **추천값 그대로** 채택.
> - **D-20 확정: OpenCode 2.x** (사용자 결정, 17:10 KST). OpenCode 관련 부분(스킬 경로, `/ppt` 커맨드, AGENTS.md 스니펫, 설치 스크립트)은 모두 2.x 문서(V2 문법) 기준. 1.x 호환은 참고로만 적는다. Claude Code 는 code.claude.com/docs/en/skills (2026-12-09 확인) 기준.
> - 추가 결정: 템플릿 한글 폰트 폴백에 macOS/Linux 글꼴(Apple SD Gothic Neo, Noto Sans CJK KR 등)을 추가(§7.4 접미사 규칙, 번들 단계 적용).
> - 구현 위치: `ppt_html/skills/ppt-html-make/`, 설치 `ppt_html/install/`, 도구 `ppt_html/tools/`, 테스트 `ppt_html/tests/`. 구현 중 기획과 달라진 점은 `ppt_html/skills/IMPLEMENTATION_NOTES.md` 에 기록.

> 이 문서의 시간 표기는 모두 KST. 외부 문서의 "마지막 수정일"은 각 페이지가 표시한 값을 그대로 적었다.

---

## 0. 요약 (한 장)

1. **공통 포맷 = Agent Skills 오픈 표준(`SKILL.md` + 선택 `scripts/` `references/` `assets/`)의 표준 필드만 사용.** OpenCode · Claude Code · Codex · Gemini CLI · Cursor 모두 이 표준을 따른다고 각 공식 문서가 밝히고 있다(§2). CLI 전용 필드·명령·에이전트는 "있으면 좋은 부가물"로만 두고 핵심 동작은 의존하지 않는다.
2. **설치 = 정본 1벌을 `~/.agents/skills/<name>/`에 두고, Claude Code 용으로만 `~/.claude/skills/<name>` 링크를 추가.** `~/.agents/skills` 는 OpenCode(전역 호환 경로) · Codex(USER) · Gemini CLI(user alias) · Cursor(user)가 모두 읽는다(§2.7). 링크는 macOS/Linux 는 심볼릭 링크, Windows 는 Junction(관리자 권한 불필요) 을 기본으로 하고 실패하면 복사로 폴백.
3. **스킬 폴더는 자기완결형**(템플릿 런타임·테마 슬림 번들 포함, 약 354 KB — 로컬 측정). 네이티브 설치기(`gemini skills install --path`, Codex `$skill-installer` 등)가 폴더만 복사해도 동작하도록.
4. **런타임 의존성 = Node.js ≥ 18, npm 의존성 0개가 기본(생성·인라인·정적 검증).** 헤드리스 렌더 검증/스크린샷/PDF/PPTX 는 *있으면 쓰는* 선택 기능(시스템 Chrome/Edge + 필요 시 `puppeteer-core`·`dom-to-pptx` 지연 설치). 없으면 건너뛰고 "검증 생략"을 보고한다. Python 은 레포 개발 도구에만 쓰고 스킬 런타임에서는 쓰지 않는다.
5. **워크플로우 = 입력 → 템플릿 결정(id 지정 또는 용도 추천) → 아웃라인 → `deck.json`(슬라이드별 레이아웃·애니메이션) → 단일 HTML → 검증 → (선택) PDF/PPTX.** 모델은 판단(구성·문안·템플릿·모션 강도), 스크립트는 결정적 작업(조립·검증·내보내기)을 맡는다.
6. **애니메이션 = 2층.** L1 "PPTX 호환"(키프레임 12종: PPTX 효과에 1:1 근사 매핑) / L2 "HTML 전용"(8종 손실 매핑 + View Transitions 모프·`backdrop-filter`·카운트업 등). `?export` 정지 모드와 `prefers-reduced-motion` 을 항상 지원한다.
7. **스킬 2(역방향 템플릿화) = 헤드리스 브라우저의 computed style 을 1차 근거로, 화면 픽셀 팔레트 군집화를 교차검증으로, 정적 CSS 는 `@font-face/@keyframes/변수명` 보조용**으로 쓰는 하이브리드. 스크립트가 측정, 모델이 해석(레이아웃 7종 대응·이름·폰트 대체·목적)을 맡고, **원본/생성물 스크린샷 비교 점수로 최대 3회 반복 보정**한다.
8. **라이선스 원칙**: 타인 덱에서는 값(색·크기·간격)만 추상화해 추출하고 코드·문구·이미지·로고·전용 폰트 파일은 복사하지 않는다. 출처 라이선스가 불분명하면 '참고' 모드. **index.json 의 `licenses`(MIT 16종) vs `kind=차용`(11종) 불일치는 '필드 의미가 달라서 생긴 표기 차이'로 라이선스 요건 위반은 아님**(§12.1). 단, 레포에 이미 MIT LICENSE 가 추가되어(커밋 `df8c8f8`) 템플릿 메타의 "레포 라이선스 미지정" 문구는 낡았다(§12.2).

---

## 1. 목표 · 비목표 · 용어

### 1.1 목표
- 사용자가 "발표자료 만들어줘"(주제/원고/문서)라고 말하면, **1920×1080 고정 · 슬라이드 단위 · 단일 HTML 파일 · 의존성 없는 런타임**의 애니메이션 덱을 만든다. 디자인은 사용자가 미리 정한 **템플릿 id** 로 적용하고, 지정이 없으면 용도로 추천한다.
- PPTX 와 같은 감각(슬라이드 단위 넘김, 입장 효과 순서, 전환 효과)을 유지하되, 브라우저에서만 가능한 표현(모프·블러·글로우 등)을 "HTML 전용 층"으로 확장한다.
- **한 벌의 스킬 폴더가 OpenCode · Claude Code · Codex CLI · Gemini CLI · Cursor 에서 공통으로 동작**한다.
- 보조 스킬로, **이미 만들어진 HTML 덱(우리 런타임·reveal.js·Slidev·Marp·임의 단일 HTML)에서 디자인 토큰을 뽑아 새 템플릿**(`theme.css` + `template.json` + `preview.html/png` + `index.json` 등록)을 만든다.

### 1.2 비목표 (이번 기획 범위 밖)
- 유료 API 호출, 클라우드 렌더링, 외부 전송(전부 로컬 실행).
- PowerPoint/Keynote/Google Slides 에서의 애니메이션 완전 재현 보장(PPTX 는 "근사 내보내기"로 명시).
- 이미지 생성·스톡 이미지 수집. (덱에 이미지가 필요하면 사용자가 파일을 제공)
- 실시간 협업·클라우드 호스팅.
- `.pptx` 파일을 입력으로 받는 역추출은 v1 범위에서 제외(미정 항목 D-13).

### 1.3 용어
| 용어 | 뜻 |
|---|---|
| 스킬 | `SKILL.md` 가 있는 폴더. 모델이 필요할 때 읽는 절차서 + 보조 파일 |
| 템플릿 | `templates/<id>/` — `theme.css`(CSS 변수) + `template.json` + `preview.html` 등 |
| 런타임 | `_runtime/deck.css`, `deck.js`(전 템플릿 공통) |
| 역할 토큰 | `data-anim="title"` 처럼 모션을 직접 지정하지 않고 테마가 정하게 하는 값 |
| 정지(export) 모드 | `?export` — 모든 슬라이드를 세로로 펼친 정적 상태(스크린샷·PPTX 변환용) |

---

## 2. 규격 조사 (공식 문서, 확인일 2026-12-09 KST)

> 방법: WebFetch(HTML→텍스트)로 공식 문서를 읽고, 일부는 `curl` 로 원문을 재확인. 아래 표의 "✅"는 해당 문장이 문서에 그대로 있음을 뜻하며, **실제 CLI 를 설치해 동작을 재현한 것은 아니다**(재현은 §10 테스트 계획).

### 2.1 Agent Skills 오픈 표준 (공통 기반)
출처: <https://agentskills.io/specification> (확인 2026-12-09 KST) ✅

| 항목 | 규격 |
|---|---|
| 구조 | `skill-name/SKILL.md`(필수) + `scripts/` `references/` `assets/` + 임의 파일 |
| 필수 frontmatter | `name`(1~64자, 소문자·숫자·하이픈, 앞뒤 하이픈 금지, 연속 하이픈 금지, **부모 디렉터리 이름과 일치**), `description`(1~1024자, "무엇을 하고 언제 쓰는지") |
| 선택 frontmatter | `license`, `compatibility`(≤500자: 필요한 환경·패키지·네트워크), `metadata`(문자열→문자열 맵), `allowed-tools`(공백 구분, **실험적**) |
| 점진적 공개 | 메타데이터(~100토큰, 시작 시 전부 로드) → `SKILL.md` 본문(**권장 <5000토큰, 500줄 이내**) → 리소스(필요할 때만) |
| 파일 참조 | 스킬 루트 기준 상대경로, `SKILL.md` 에서 **1단계 깊이**로 참조 |
| 검증 | 참조 라이브러리 `skills-ref validate ./my-skill` |

### 2.2 OpenCode (타깃)
출처: <https://opencode.ai/docs/skills/> · <https://opencode.ai/docs/rules/> · <https://opencode.ai/docs/commands/> · <https://opencode.ai/docs/agents/> (확인 2026-12-09 KST) ✅

| 주제 | 내용 |
|---|---|
| 스킬 위치 | 전역 `~/.config/opencode/skills` · 전역 호환 `~/.claude/skills`, `~/.agents/skills` · 프로젝트 `.opencode/skills` · 프로젝트 호환 `.claude/skills`, `.agents/skills`. 프로젝트 경로는 현재 디렉터리부터 루트까지 모든 단계에서 탐색, 소스 루트 아래 6단계까지 |
| 형태 | `skills/<id>/SKILL.md`(권장) 또는 루트의 `*.md`. `SKILL.md` 는 묶음 폴더 안에 중첩 가능. 숨김 파일·`node_modules` 제외 |
| 추가 소스 | `opencode.json(c)` 의 `"skills": ["./team-skills","~/shared","/abs","https://…/"]` — 로컬 경로 또는 HTTP 카탈로그(`index.json` 의 `skills[{name,version,files}]`) |
| ID 규칙 | **ID 는 파일 경로로 결정**(대소문자 구분). frontmatter `name` 은 표시용 라벨. 이식성을 위해 소문자 kebab 1~64자 + 디렉터리명과 일치 권장(현행 버전은 강제하지 않음) |
| frontmatter | 전부 선택. `description` 이 없으면 모델에게 노출되지 않음. `metadata.opencode/autoinvoke: false` 또는 `disable-model-invocation: true` 로 모델 목록에서 숨김. `license`·`compatibility` 는 받아들이지만 해석하지 않음 |
| 로딩 | 모델이 `skill` 도구에 `{"id": …}` 로 호출 → 본문(frontmatter 제외) + 스킬 기준 디렉터리 + 보조 파일 경로 최대 10개 샘플 제공. 사용자는 프롬프트에 `@skill-id` 로 직접 로드. 보조 파일 내용은 자동 로드 안 됨(스킬이 읽도록 지시해야 함) |
| 우선순위(낮→높) | 내장 → `.claude/skills` → `.agents/skills` → `~/.config/opencode/skills` → 프로젝트 `.opencode/skills` → `skills` 설정 항목 |
| 권한 | `{ "action":"skill", "resource":"<id|glob>", "effect":"allow|ask|deny" }`, 마지막 일치 규칙 적용 |
| AGENTS.md | 전역 `~/.config/opencode/AGENTS.md` + 작업 디렉터리에서 위로 올라가며 모든 `AGENTS.md` 결합. `AGENTS.md` 가 없는 디렉터리에서는 `CLAUDE.md` 를 대신 읽음(`~/.claude/CLAUDE.md` 포함). `instructions` 배열로 파일/glob/URL 추가 |
| 커맨드 | `.opencode/commands/<name>.md`, `~/.config/opencode/commands/`. frontmatter `description`, `agent`, `model`, `subagent`; 본문이 프롬프트 템플릿; `$ARGUMENTS`, `$1..`, `` !`shell` `` 삽입. JSON `commands.<name>.template` 도 가능 |
| 에이전트 | `.opencode/agents/<name>.md`, `~/.config/opencode/agents/`. frontmatter `description`, `mode(primary|subagent|all)`, `model`, `permissions[]`, `steps`, `hidden`, `color` …; 본문이 system 프롬프트. 내장: build/plan/general/explore |

주의: 위 문서는 "V2" 계열 설정 문법(`permissions` 배열, `commands` 키 등)을 설명한다. **D-20 확정(2026-12-09 KST): 사용자는 OpenCode 2.x 를 쓰므로 이 V2 문법을 기준으로 한다.** (참고: 과거 1.x 계열의 `.opencode/skill/`(단수) 경로·`permission` 객체 문법은 지원 대상이 아니며 참고로만 남긴다.) 이번에 읽은 현행 문서에는 스킬 단수 디렉터리가 나오지 않는다(커맨드는 레거시 단수 `command/` 를 명시). → 핵심 설치 경로는 버전과 무관하게 읽히는 `~/.agents/skills`/`~/.claude/skills` 로 잡고, `.opencode/skills` 는 프로젝트 설치 옵션으로 둔다.

### 2.3 Claude Code
출처: <https://code.claude.com/docs/en/skills> · <https://code.claude.com/docs/en/memory> (확인 2026-12-09 KST; memory 페이지 `dateModified` 2026-12-08) ✅

| 주제 | 내용 |
|---|---|
| 표준 | "Claude Code skills follow the Agent Skills open standard", 호출 제어·서브에이전트 실행·동적 컨텍스트 주입 등은 Claude Code **확장** |
| 위치 | Enterprise(관리 설정 디렉터리) > Personal `~/.claude/skills/<name>/SKILL.md` > Project `.claude/skills/<name>/SKILL.md`(동일 이름이면 앞쪽 우선). 하위 디렉터리의 `.claude/skills` 는 해당 하위에서 파일을 읽을 때 로드. `--add-dir` 디렉터리도 지원 |
| 심볼릭 링크 | "`<name>` 항목은 다른 위치 디렉터리로의 symlink 일 수 있다 — 대상의 `SKILL.md` 를 읽고, 같은 대상을 가리키는 여러 위치가 있어도 한 번만 로드" |
| 커맨드 | `.claude/commands/*.md` 는 스킬로 통합되어 계속 동작. 스킬 이름이 곧 `/이름` 슬래시 커맨드. 자동 호출 방지는 `disable-model-invocation: true` |
| frontmatter(확장 포함) | `name`, `description`(권장), `when_to_use`, `argument-hint`, `disable-model-invocation`, `allowed-tools`, `paths`, `model`, `context`, `agent` 등. **`description`+`when_to_use` 는 목록에서 1,536자로 잘림** → 핵심 용도를 앞에 둘 것 |
| 갱신 | 스킬 디렉터리를 감시해 세션 중에도 반영(신규 최상위 스킬 디렉터리 생성은 재시작 필요할 수 있음 — 세부 미확인) |
| 지시 파일 | `CLAUDE.md`. `AGENTS.md` 는 **작업 디렉터리 위쪽에 `CLAUDE.md` 가 없을 때** 기본으로 읽음(설정 "Project instructions" 로 변경). `.agents/` 아래 파일은 읽지 않는다고 명시 |
| `.agents/skills` | 스킬 문서의 위치 표에 **없음** → 읽지 않는 것으로 간주(미확인) |

### 2.4 Codex CLI
출처: <https://developers.openai.com/codex/skills> · <https://developers.openai.com/codex/guides/agents-md> (확인 2026-12-09 KST) ✅

| 주제 | 내용 |
|---|---|
| 표준 | "Skills build on the open agent skills standard." `SKILL.md` 에 `name`·`description` 필수, 선택 `scripts/ references/ assets/ agents/openai.yaml` |
| 위치 | REPO: `$CWD/.agents/skills`, `$CWD/../.agents/skills`, `$REPO_ROOT/.agents/skills` · USER: `$HOME/.agents/skills` · ADMIN: `/etc/codex/skills` · SYSTEM: 번들. **심볼릭 링크된 스킬 폴더를 지원(링크 대상을 따라감)** |
| 호출 | 명시: `/skills` 또는 `$skill-name` 멘션 · 암묵: description 매칭. `agents/openai.yaml` 의 `policy.allow_implicit_invocation: false` 로 암묵 호출 끔 |
| 컨텍스트 예산 | 시작 시 목록은 컨텍스트 창의 약 2%(미상이면 8,000자) 이내, 넘치면 description 을 먼저 줄임 → **description 앞쪽에 핵심 트리거 배치**. `skills.max_context_tokens`(최대 10,000) |
| 동일 이름 | 병합하지 않음(둘 다 선택기에 표시될 수 있음) |
| 변경 감지 | 자동 감지, 안 보이면 재시작 |
| 설치 | `$skill-installer <name>`(큐레이션/다른 레포), 배포는 플러그인 권장 |
| AGENTS.md | `~/.codex/AGENTS.md`(또는 `AGENTS.override.md`) → 프로젝트 루트부터 현재 디렉터리까지 디렉터리마다 1개 결합, 기본 상한 `project_doc_max_bytes` 32 KiB, 대체 파일명 `project_doc_fallback_filenames` |
| 비대화형 | 문서에 `codex exec` 예시(`CODEX_HOME=$(pwd)/.codex codex exec "List active instruction sources"`) |

### 2.5 Gemini CLI
출처: <https://geminicli.com/docs/cli/skills/> (최종 수정 2026-04-30 표기) · <https://geminicli.com/docs/cli/gemini-md/> (2026-06-18) · <https://geminicli.com/docs/extensions/> (2026-02-17) (확인 2026-12-09 KST) ✅

| 주제 | 내용 |
|---|---|
| 표준 | "Based on the Agent Skills open standard" |
| 발견 계층(낮→높) | 내장 → 확장(extension) 번들 스킬 → 사용자 `~/.gemini/skills/` 또는 별칭 `~/.agents/skills/` → 워크스페이스 `.gemini/skills/` 또는 `.agents/skills/`. 같은 계층에서는 **`.agents/skills/` 가 `.gemini/skills/` 보다 우선**. 이름 충돌 시 높은 계층 사용 |
| 활성화 | 시작 시 name+description 만 시스템 프롬프트에 주입 → 모델이 `activate_skill` 호출 → **사용자 동의 프롬프트**(이름·목적·접근 디렉터리) → 본문과 폴더 구조 주입, 스킬 폴더가 허용 경로에 추가 |
| 관리 | `/skills list|link|disable|enable|reload`, 터미널 `gemini skills list|install|uninstall`; `install <git URL 또는 로컬 디렉터리> [--scope user|workspace] [--path <레포 내 하위경로>] [--consent]` |
| 컨텍스트 파일 | 기본 `GEMINI.md`(전역 `~/.gemini/GEMINI.md`, 워크스페이스·상위, JIT). `settings.json` 의 `context.fileName: ["AGENTS.md","GEMINI.md"]` 로 `AGENTS.md` 도 읽게 설정 가능. `@file.md` 임포트 문법 |
| 확장(extensions) | 프롬프트·MCP·커스텀 커맨드·테마·훅·서브에이전트·**에이전트 스킬**을 패키징. `gemini extensions install <GitHub URL>` |

### 2.6 Cursor
출처: <https://cursor.com/docs/context/skills> · <https://cursor.com/docs/context/rules> (확인 2026-12-09 KST) ✅ — **주의: 두 페이지 본문이 제품을 "Grok Build"로 표기하고 "Agents Window / Terminal UI" 두 표면을 구분한다.** 문서 내용을 그대로 기록하며, 이 표기가 Cursor 제품 문서의 실제 현황과 일치하는지는 미확인.

| 주제 | 내용 |
|---|---|
| 표준 | "Agent Skills is an open standard" |
| 위치(Agents Window) | 프로젝트 `.agents/skills/`, `.cursor/skills/` · 사용자 `~/.agents/skills/`, `~/.cursor/skills/`. 호환용으로 `.claude/skills/`, `.codex/skills/`, `~/.claude/skills/`, `~/.codex/skills/` 도 로드. 하위 디렉터리 중첩·모노레포 하위 `.cursor/skills` 지원(해당 디렉터리로 자동 범위 지정) |
| 위치(Terminal UI) | `./.grok/skills/`, 플러그인 스킬, `[skills] paths`, 사용자 `~/.grok/skills/`, `~/.agents/skills/` — **`~/.agents/skills/` 가 두 표면이 모두 읽는 유일한 디렉터리**라고 명시 |
| frontmatter | `name`(폴더명과 일치), `description`, `paths`(glob), `disable-model-invocation`, `icon`, `color`, `metadata` |
| 호출 | 에이전트 채팅에서 `/` + 스킬 이름. 모델이 컨텍스트로 자동 선택 |
| 설치 | 레포의 스킬은 단독 임포트가 아니라 **플러그인으로 패키징**(`.cursor-plugin/marketplace.json`)해 마켓플레이스로 설치 |
| 규칙 | `.cursor/rules/*.mdc`(frontmatter `description`·`globs`·`alwaysApply`), `AGENTS.md`(중첩 지원). Terminal UI 는 `.md` 규칙을 별도 규칙으로 읽음 |

### 2.7 공통분모 결론 (설계의 근거)

| 경로 | OpenCode | Claude Code | Codex | Gemini CLI | Cursor |
|---|---|---|---|---|---|
| `~/.agents/skills/` (사용자) | ✅ 호환 | ❌ 문서에 없음 | ✅ USER | ✅ user alias | ✅ |
| `.agents/skills/` (프로젝트) | ✅ 호환 | ❌ | ✅ REPO | ✅ workspace alias | ✅ |
| `~/.claude/skills/` | ✅ 호환 | ✅ Personal | ❌ | ❌ | ✅ 호환 |
| 전용 경로 | `~/.config/opencode/skills`, `.opencode/skills` | — | `/etc/codex/skills` | `~/.gemini/skills`, `.gemini/skills` | `~/.cursor/skills`, `.cursor/skills` |
| 지시 파일 | `AGENTS.md`(+`CLAUDE.md` 폴백) | `CLAUDE.md`(+`AGENTS.md` 조건부) | `AGENTS.md` | `GEMINI.md`(+설정 시 `AGENTS.md`) | `AGENTS.md`, `.cursor/rules` |

→ **정본은 `.agents/skills`, Claude Code 용만 `.claude/skills` 에 추가 링크**가 최소 경로 수로 5개 CLI 를 모두 덮는다. 중복 위험: Cursor·OpenCode 는 `.agents` 와 `.claude` 를 모두 읽으므로 같은 스킬이 두 번 보일 수 있다(OpenCode 는 "같은 ID 는 나중 소스가 대체"라고 문서화, Cursor 는 동작 미확인 → §10 테스트 항목).

---

## 3. 공통 포맷 설계

### 3.1 원칙
1. **표준 필드만**: `name`, `description`, `license`, `compatibility`, `metadata`(문자열 값만). CLI 확장 필드(`when_to_use`, `argument-hint`, `paths`, `context`, `agent`, `allowed-tools`, `disable-model-invocation`, OpenCode `metadata.opencode/autoinvoke`)는 **기본 SKILL.md 에 넣지 않는다.** (알 수 없는 필드를 무시하는지는 CLI 마다 다를 수 있어 미확인 — Claude 문서는 일부 필드를 "무시"한다고 서술하나 모든 CLI 의 엄격도는 확인 못 함)
2. **이름 = 디렉터리명**, 소문자 kebab: `ppt-html-make`, `ppt-html-templatize`. (OpenCode 는 ID 가 경로 기준, Claude/Cursor 는 폴더명이 곧 커맨드명)
3. **description 은 1024자 이내, 앞 300자에 핵심 트리거**(Codex 가 목록을 줄일 때 앞부분이 남도록, Claude 는 1,536자 상한). 한국어·영어 키워드를 함께 넣는다(발화가 한국어/영어 모두 가능).
4. **본문은 도구 이름에 중립**: "파일 읽기/쓰기/셸 실행"처럼 쓰고 특정 CLI 도구명(`Read`, `Bash`, `skill` 등)을 박지 않는다. 사용자 질문은 "사용자에게 묻는다"로만 쓰고, 비대화형 실행이면 기본값을 쓰도록 분기.
5. **경로는 스킬 루트 기준 상대경로**(`scripts/…`, `references/…`, `assets/…`). 스크립트 실행은 `node <스킬 루트>/scripts/ppt-html.mjs …` 형태로 쓰고, "스킬 루트"는 SKILL.md 가 있는 폴더라고 본문에 한 줄 정의. (OpenCode 는 스킬 기준 디렉터리를 로드 시 알려주고, Gemini 는 폴더 구조를 주입 — 그 외 CLI 의 경로 제공 방식은 미확인이므로 **모델이 SKILL.md 의 실제 경로를 알 수 없을 때 `find`/`Glob` 으로 `ppt-html-make/SKILL.md` 를 찾도록 본문에 폴백 문구**를 둔다.)
6. **SKILL.md ≤ 500줄 / 본문 ≤ 5,000토큰**, 세부는 `references/` 로 1단계 분리, 필요할 때만 읽게 한다.
7. **스크립트는 "선택적 가속기"**: 모든 스크립트 실패 시 모델이 수동으로 같은 결과를 낼 수 있는 폴백 절차를 `references/manual-fallback.md` 에 둔다.

### 3.2 SKILL.md frontmatter 초안

```yaml
---
name: ppt-html-make
description: >-
  Create an animation-rich HTML presentation (16:9 fixed 1920x1080, slide-by-slide, single self-contained
  .html) from a topic, manuscript, or document, using a pre-defined design template id (20 built in) with
  optional PDF/PPTX export. 발표자료·슬라이드·PPT 스타일 HTML 프레젠테이션을 애니메이션 중심으로 만들 때 사용
  (템플릿 id 지정 또는 용도별 추천, 단일 HTML 출력, 검증, PDF/PPTX 내보내기).
license: MIT
compatibility: Requires Node.js >= 18. Optional - Chrome/Chromium/Edge for render checks, PDF; npm network access for puppeteer-core / dom-to-pptx; internet for Korean web fonts (system-font fallback offline).
metadata:
  version: "0.1"
  repo: "corona89/my-ai-skill"
---
```
(실제 값은 구현 시 §13 의 D-01·D-09 결정을 반영. `license` 값은 레포 LICENSE 와 일치시킨다.)

### 3.3 CLI별 부가물(선택, 핵심 로직과 분리)
| CLI | 부가물 | 내용 | 없어도 되는 이유 |
|---|---|---|---|
| OpenCode | `.opencode/commands/ppt.md` | `/ppt <주제 또는 파일> [template=id]` → "ppt-html-make 스킬을 로드해 …" 지시 한 줄 래퍼 | 스킬이 자동 노출됨; `@ppt-html-make` 로도 직접 로드 |
| OpenCode | (선택) `.opencode/agents/ppt-designer.md` | `mode: subagent`, 쓰기 권한 제한, 검증 전용 리뷰어 | 서브에이전트 없이도 동작 |
| Claude Code | 없음 | 스킬 폴더가 곧 `/ppt-html-make` 커맨드 | — |
| Codex | `agents/openai.yaml`(선택) | `display_name`, `short_description`, `default_prompt`; 필요 시 `allow_implicit_invocation` | 없어도 `$ppt-html-make` 로 호출 |
| Gemini CLI | (선택) 확장 `gemini-extension.json` 패키지 | 배포 편의용(형식은 이번에 확인 못함 → 미확인) | `gemini skills install`/`/skills link` 로 충분 |
| Cursor | (선택) `.cursor-plugin/marketplace.json` 플러그인 | 팀 배포용 | `.agents/skills` 직접 배치로 충분 |
| 공통 | 프로젝트 `AGENTS.md` 4줄 스니펫 | "슬라이드/PPT/발표자료 HTML 요청 시 `ppt-html-make` 스킬 사용, 템플릿은 id 로…" | 스킬 미지원/구버전 CLI 용 안전망 |

AGENTS.md 스니펫(설치 스크립트가 `--agents-md` 옵션으로 추가, 기본은 출력만):
```md
## 발표자료(HTML 슬라이드)
- 슬라이드·PPT·발표자료 HTML 제작 요청은 `ppt-html-make` 스킬을 로드해 따른다(템플릿은 id 로 선택, 없으면 용도 추천).
- 기존 덱의 디자인을 템플릿으로 만들려면 `ppt-html-templatize` 스킬을 쓴다.
- 스킬이 안 보이면 `<설치경로>/ppt-html-make/SKILL.md` 를 직접 읽고 그대로 따른다.
```

---
## 4. 설치 방법

### 4.1 설치 대상 경로 결정

| 설치 목적 | 위치 | 읽는 CLI |
|---|---|---|
| **기본(사용자 전역)** | `~/.agents/skills/<name>` | OpenCode · Codex · Gemini CLI · Cursor |
| Claude Code 추가 | `~/.claude/skills/<name>` | Claude Code (OpenCode·Cursor 도 호환 경로로 읽음 → 중복 노출 가능, §10 T-07) |
| 프로젝트 전용 | `<프로젝트>/.agents/skills/<name>` + `<프로젝트>/.claude/skills/<name>` | 위와 동일(프로젝트 범위) |
| CLI 전용(필요 시) | OpenCode `~/.config/opencode/skills` · Gemini `~/.gemini/skills` · Cursor `~/.cursor/skills` · Codex `/etc/codex/skills`(관리자) | 해당 CLI |

설치 방식 3가지:
- **A. 링크(개발자·개인용 권장)**: 레포의 `ppt_html/skills/<name>` 을 가리키는 링크. `git pull` 만으로 갱신.
- **B. 복사(팀 배포·Windows 폴백)**: 설치 스크립트가 폴더를 복사하고 `metadata.version` 으로 갱신 여부 판단.
- **C. CLI 네이티브 설치기**: 공식 문서에 있는 방식(아래 4.4). 폴더만 복사하므로 스킬이 **자기완결형**이어야 한다(§9.1).

### 4.2 macOS / Linux (bash/zsh)

```bash
# 레포를 clone 한 경로를 지정 (예시)
REPO="$HOME/src/my-ai-skill/ppt_html/skills"

mkdir -p "$HOME/.agents/skills" "$HOME/.claude/skills"
for n in ppt-html-make ppt-html-templatize; do
  ln -sfn "$REPO/$n" "$HOME/.agents/skills/$n"     # OpenCode/Codex/Gemini/Cursor
  ln -sfn "$REPO/$n" "$HOME/.claude/skills/$n"     # Claude Code
done
ls -l "$HOME/.agents/skills" "$HOME/.claude/skills"   # 확인
```
- 두 링크 모두 레포 폴더를 직접 가리키게 한다(링크의 링크 대신). Claude Code 는 "링크 대상을 읽고 같은 대상이면 한 번만 로드"한다고 문서화(§2.3), Codex 는 링크 폴더를 따라간다고 문서화(§2.4).
- 제거: `rm "$HOME/.agents/skills/ppt-html-make"` — **링크 자체만 지운다**(`rm -r` 금지, 레포 원본 삭제 위험).
- 복사 설치: `cp -R "$REPO/ppt-html-make" "$HOME/.agents/skills/"`.

### 4.3 Windows (PowerShell) — Junction 기본

근거(✅ Microsoft Learn `New-Item`, 확인 2026-12-09 KST): `-ItemType` 에 `SymbolicLink` · `Junction` · `HardLink` 가 있고, **"Windows 에서 SymbolicLink 생성은 관리자 권한이 필요. 단 Windows 10(빌드 14972 이상)에서 개발자 모드를 켜면 권한 상승 불필요"**. Junction 은 같은 문서에서 별도 항목으로만 나오며 권한 요건은 문서에 적혀 있지 않음 → **"Junction 은 관리자 권한이 필요 없다"는 점은 일반 지식으로서 이번에 공식 문서로 확인하지 못했다(미확인)**. 설치 스크립트는 Junction 실패 시 복사로 자동 폴백한다.

```powershell
$Repo = Join-Path $HOME "src\my-ai-skill\ppt_html\skills"     # clone 경로 예시
$Bases = @("$HOME\.agents\skills", "$HOME\.claude\skills")
New-Item -ItemType Directory -Force -Path $Bases | Out-Null

foreach ($n in "ppt-html-make", "ppt-html-templatize") {
  foreach ($b in $Bases) {
    $p = Join-Path $b $n
    if (Test-Path $p) { cmd /c rmdir "`"$p`"" }                 # 기존 Junction/링크만 제거(내용 삭제 아님)
    try   { New-Item -ItemType Junction -Path $p -Target (Join-Path $Repo $n) -ErrorAction Stop | Out-Null }
    catch { Copy-Item -Recurse -Force (Join-Path $Repo $n) $p } # 폴백: 복사
  }
}
Get-ChildItem "$HOME\.agents\skills" | Format-Table Name, LinkType, Target
```
- `cmd /c mklink /J "<링크>" "<대상>"` 도 동일(Junction). 대상은 **로컬 볼륨의 절대경로**로 지정.
- 주의: `Test-Path` 가 실제 폴더(복사 설치분)에도 true → 스크립트는 `LinkType` 이 비어 있는 실제 폴더는 `--force` 없이는 지우지 않는다(위 스니펫은 문서용 단순화).
- Windows 에서 OpenCode 의 전역 설정 디렉터리(`~/.config/opencode` 에 해당하는 경로)는 **미확인**. 그래서 `~/.agents/skills`(= `%USERPROFILE%\.agents\skills`) 경로를 기본으로 삼는다. 각 CLI 가 Windows 에서 `~` 를 `%USERPROFILE%` 로 해석하는지는 CLI 별로 실측 필요(§10 T-02).
- Git Bash/WSL: WSL 안에서는 §4.2 의 bash 방식을 그대로 쓴다. 단 WSL 의 `~` 와 Windows 의 `%USERPROFILE%` 는 다른 디렉터리이며, CLI 를 어느 쪽에서 실행하는지에 맞춰 설치해야 한다.

### 4.4 CLI 네이티브 방식 (공식 문서에 있는 것만)
| CLI | 방식 | 근거/비고 |
|---|---|---|
| OpenCode | `opencode.jsonc` 에 `"skills": ["~/src/my-ai-skill/ppt_html/skills"]` 추가 — 링크/복사 없이 레포 폴더를 소스로 지정 | ✅ docs/skills "Sources". `~/`·절대경로·상대경로 지원, 배열은 합쳐짐. 가장 간단 |
| Claude Code | `~/.claude/skills` 링크 또는 `.claude/skills` 커밋. 플러그인 패키징(`.claude-plugin/plugin.json`)은 문서에 존재 | ✅ 링크 / 📝 플러그인(세부 미확인) |
| Codex CLI | `$skill-installer <레포/경로>` 로 다른 레포에서 설치(문서: "prompt the installer to download skills from other repositories") | 📝 비공개 레포 인증·하위경로 지정 방식은 미확인 |
| Gemini CLI | `gemini skills install <git URL|로컬 디렉터리> --scope user --path ppt_html/skills/ppt-html-make --consent` 또는 세션 중 `/skills link` | ✅ 문서 명령. **레포가 private 이므로 git 인증 필요(동작 미확인)** |
| Cursor | 레포 스킬은 단독 임포트가 아니라 플러그인(`.cursor-plugin/marketplace.json`)으로 | ✅ 문서 문장. 링크 방식(`~/.agents/skills`)이 더 간단 |

### 4.5 설치 스크립트 사양 (구현 대상, 이번엔 문서만)
- 파일: `ppt_html/install/install.sh`, `install.ps1` (+ `README.md`). 로직은 `ppt-html.mjs install` 에도 두지 않는다(Node 없이도 설치 가능해야 함).
- 옵션: `--target agents|claude|opencode|codex|gemini|cursor|all`(기본 `agents,claude`) · `--scope user|project` · `--mode link|copy`(기본: macOS/Linux=link, Windows=junction→실패 시 copy) · `--skills make,templatize|all` · `--dry-run` · `--uninstall` · `--force` · `--agents-md`(AGENTS.md 스니펫 추가).
- 안전 규칙: 대상에 **우리가 만든 링크/폴더(마커 파일 `.installed-by`)가 아니면 덮어쓰지 않음**; 제거 시 링크만 삭제; 복사본 삭제는 마커 확인 후; 어떤 경로에도 비밀값·네트워크 접근 없음.
- 설치 후 자가 진단 출력: 설치된 경로 목록, 각 CLI 의 확인 명령(§10.2)과 재시작 필요 여부 안내. "OpenCode 가 두 경로에서 같은 ID 를 읽을 수 있음(나중 소스가 대체)" 등 알려진 주의도 출력.

---

## 5. 스킬 ① `ppt-html-make` — 구조와 워크플로우

### 5.1 폴더 구조 (자기완결형)

```
ppt_html/skills/ppt-html-make/
├─ SKILL.md                    # ≤500줄. 단계·결정 규칙·명령 요약만
├─ references/                 # 필요할 때만 읽음 (SKILL.md 에서 1단계 참조)
│  ├─ workflow.md              # 단계별 상세, 질문 정책, 비대화형 기본값
│  ├─ layouts.md               # 레이아웃 7종 마크업 계약·슬롯·분량 한도
│  ├─ animation.md             # 역할 토큰·키프레임 20종·전환·모프·강도 프리셋·PPTX 층
│  ├─ templates.md             # (생성물) 템플릿 20종 카탈로그: id·용도·분위기·PPTX 위험
│  ├─ deck-json.md             # deck.json 스키마·예시
│  ├─ export.md                # PDF/PPTX 내보내기, 위험 요소 고지 문구
│  ├─ manual-fallback.md       # 스크립트를 못 쓸 때 수동 절차
│  └─ troubleshooting.md
├─ scripts/
│  ├─ ppt-html.mjs             # 단일 진입점: doctor | templates | build | validate | shots | export
│  └─ lib/                     # 순수 Node 모듈(인라인·검증·추천·CDP 보조)
├─ assets/
│  ├─ templates/               # 슬림 번들(생성물): _runtime/ · index.json · <id>/{theme.css,template.json,preview.html,NOTICE} (≈354 KB)
│  └─ examples/                # deck.sample.json / deck.sample.html
└─ agents/openai.yaml          # 선택(Codex UI 메타)
```
- `assets/templates/` 는 `ppt_html/templates/` 에서 **생성(번들)** 한 사본이다. 정본은 계속 `ppt_html/templates/`(미수정). 번들에는 각 템플릿의 `NOTICE` 를 반드시 포함한다(MIT 고지 동반 의무, §12.3).
- 갤러리 PNG(`contact-sheet.png`)는 선택 포함(템플릿 고르기 도움). 미리보기 PNG 20장은 번들에서 제외(용량).

### 5.2 워크플로우 (모델이 따르는 단계)

| 단계 | 모델의 일 | 스크립트 | 산출물 | 실패 시 |
|---|---|---|---|---|
| W0 환경 점검 | `doctor` 실행 결과로 가능한 기능 파악 | `ppt-html.mjs doctor` → JSON(`node`, `chrome`, `puppeteer-core`, `dom-to-pptx`, `network_fonts`) | 기능 플래그 | Node 없음 → `manual-fallback.md` |
| W1 입력 정리 | 주제/원고/문서를 읽어 목적·청중·분량 파악. **질문은 한 번에 묶어 ≤5개**: 청중·시간(분), 템플릿 id(없으면 추천 3개 제시), 모션 강도, PPTX 필요 여부, 사용할 이미지/로고 파일 | — | 요구사항 메모 | 비대화형: 기본값(10분→10~12장, `standard`, 추천 1순위) |
| W2 템플릿 결정 | 사용자가 id 를 줬으면 그대로. 아니면 추천 후보 3개 중 1개 제안 | `templates --list`, `--show <id>`, `--recommend "<요약>" [--pptx]` | 선택된 id + 이유 | 모르는 id → 가장 가까운 3개 제시 |
| W3 아웃라인 | 슬라이드별 **한 문장 메시지·레이아웃·핵심 수치** 작성, 사용자 확인 | — | outline(대화 또는 `outline.md`) | — |
| W4 `deck.json` 작성 | 슬라이드별 레이아웃·콘텐츠·애니메이션 지정(강도 프리셋 적용, 예외만 명시) | `build --check-spec`(스키마 검증) | `deck.json` | 스키마 오류 메시지대로 수정 |
| W5 단일 HTML 빌드 | — | `build deck.json -o out/deck.html` | `deck.html`(CSS·JS 인라인, 폰트는 CDN `<link>`) | — |
| W6 검증 | 결과 JSON 읽고 수정(최대 3회 루프) | `validate out/deck.html --level static|render` | `report.json`, `screens/*.png` | Chrome 없음 → 정적 검증만, "렌더 검증 생략" 명시 |
| W7 전달 | 파일 경로·조작 키(→ ← F M, `?export`, `?reduce`)·알려진 제한 안내 | `shots --contact-sheet`(선택) | 최종 안내문 | — |
| W8 내보내기(선택) | PPTX 위험 안내 후 진행 | `export --pdf` / `export --pptx` | `deck.pdf`, `deck.pptx` | 의존성 없음 → 설치 안내 후 건너뜀 |

규칙:
- **출력 위치**: 기본 `./ppt-out/<slug>/`. 기존 파일은 덮어쓰지 않고 `-2` 를 붙인다. 사용자 레포 안에서는 `docs/` 등 임의 위치를 건드리지 않는다.
- **지어내기 금지**: 원고에 없는 수치·고유명사·인용을 만들지 않는다. 데이터 슬라이드 수치가 없으면 "수치 필요"를 되묻거나 `예시` 배지를 붙인다(템플릿 미리보기 덱의 허구 회사 데이터는 *샘플*이며 실제 덱에 재사용 금지).
- **템플릿 id 는 `index.json` 에 있는 값만**. 다른 이름을 쓰면 `build` 가 실패한다.
- **이미지/로고**: 사용자가 준 파일만 `<img>` 로 쓰고 `assets/` 하위 상대경로 또는 data URI. 단일 HTML 옵션(`--embed-images`)은 data URI 로 인라인(용량 경고 >5 MB).
- **콘텐츠 한도(초기값, 실측 후 조정)**: 제목 ≤ 28자(최대 2줄), 불릿 ≤ 6개·각 ≤ 40자, KPI ≤ 4개, 본문 최소 글자 크기 28px(1920 기준, 런타임 `--fs-small`), 슬라이드당 입장 애니메이션 요소 ≤ 8개.
- **접근성**: `<html lang="ko">`, 슬라이드 `aria-label`, 색 대비 4.5:1 이상(본문), 모션만으로 정보 전달 금지(정지 모드에서 모든 정보가 보여야 함).

### 5.3 `deck.json` 초안 (v1)

```jsonc
{
  "schema": "ppt-html.deck/v1",
  "title": "2026년 4분기 경영 실적 보고",
  "lang": "ko",
  "template": "corporate-navy",         // index.json 의 id
  "intensity": "standard",              // calm | standard | max  (§6.5)
  "pptx": false,                        // true 면 L1(PPTX 호환) 모션만 허용 + 고위험 템플릿 경고
  "transition": null,                   // null=템플릿 기본(fade|slide|rise|zoom|wipe|none 로 덮어쓰기)
  "vars": { "--accent": "#0a7cff" },    // 선택: 브랜드 색 등 변수 덮어쓰기(theme.css 는 수정하지 않음)
  "slides": [
    { "layout": "cover",  "kicker": "QUARTERLY REPORT", "title": "2026년 4분기\n경영 실적 보고", "subtitle": "…", "meta": ["발표 ○○○", "2026-12-09"] },
    { "layout": "toc",    "title": "목차", "items": ["실적 요약", "사업별 성과", "2027 계획"] },
    { "layout": "content","title": "핵심 요약", "bullets": [{"strong":"매출","text":"전년 대비 +12%"}], "callout": {"tag":"포인트","text":"…"}, "steps": true },
    { "layout": "two-col","title": "비교", "cols": [{"h":"현재","bullets":["…"]},{"h":"목표","bullets":["…"]}] },
    { "layout": "data",   "title": "숫자로 보기", "kpis": [{"value":1284,"suffix":"억","label":"매출"}], "bars": [{"label":"1분기","v":72}] },
    { "layout": "quote",  "quote": "…", "cite": "—" },
    { "layout": "closing","title": "감사합니다", "subtitle": "문의: example@example.com" },
    { "layout": "custom", "html": "<section class=\"slide\" data-layout=\"content\">…</section>" }  // 탈출구: 계약을 지켜야 하며 validate 가 검사
  ],
  "slide_overrides": { "3": { "anim": { "title": "wipe-right" }, "morph": "hero" } }
}
```
- 7개 레이아웃 슬롯은 `templates/_runtime` 의 마크업 계약(`index.json.layouts[].markup`)을 그대로 따른다(예: data 레이아웃의 `.kpis > .kpi.card > .v[data-count][data-suffix] + .l`, `.bars[data-anim=chart] > .bar[style=--v:NN;--j:N]`).
- `custom` 은 계약을 어기기 쉬우므로 `validate` 가 `data-layout` 값·`data-anim` 값·텍스트 의사요소 금지 등을 검사한다.
- 모델이 HTML 을 직접 쓰는 방식(`build --slides slides.html`, 기존 `inline.py` 와 동일)도 지원하지만 **기본은 `deck.json`**(이유: 모델 출력의 마크업 오류율을 줄이고, 검증·내보내기 매핑이 결정적).

### 5.4 모델 ↔ 스크립트 역할 분담 (스킬 ①)
| 영역 | 모델 | 스크립트 |
|---|---|---|
| 구성·문안·수치 정리·톤 | ✅ | — |
| 템플릿 선택(사용자 id 우선, 추천 설명) | ✅ 판단 | 키워드 점수 후보 계산 |
| 레이아웃 배정·모션 강도 선택 | ✅ | 슬롯/한도 검사 |
| 마크업 생성·인라인·ID/이름 검증 | — | ✅ |
| 렌더 검증(콘솔 에러·오버플로·폰트·내비·reduced-motion) | 결과 해석·수정 | ✅ 실행 |
| 스크린샷 보기(시각 품질 판단) | ✅(비전 모델일 때) | 캡처·컨택트시트 |
| PDF/PPTX 변환 | 위험 요소 고지 | ✅ |

---

## 6. 애니메이션 사양 (기존 `_runtime/deck.js`·`deck.css`·템플릿 20종의 실제 어휘 기준)

### 6.1 어휘 요약
| 층위 | 어휘 | 비고 |
|---|---|---|
| **역할 토큰** `data-anim` | `kicker` `title` `body` `card` `chart` `quote` `deco` | 테마 변수 `--anim-<역할>` 로 해석 → 템플릿을 바꾸면 모션 성격이 바뀜. 기본값: kicker=`k-fade-right`, title=`k-fade-up`, body=`k-fade-up`, card=`k-zoom-in`, chart=`k-grow-y`, quote=`k-blur-in`, deco=`k-pop` |
| **명시 이름** `data-anim` | `fade` `fade-up` `fade-down` `fade-left` `fade-right` `zoom-in` `pop` `blur-in` `wipe-right` `wipe-up` `flip-up` `glitch` `stamp` `type` `grow-x` `grow-y` `drop` `skew-in` `pixel` `rise` (**20종**, 내부 키프레임 `k-<이름>`) | 알 수 없는 값은 조용히 `k-fade-up` 으로 처리됨 → **validate 가 오타를 잡아야 함** |
| 순서·타이밍 | `style="--i:N"`(요소 stagger 순번), 막대 `--j`, 변수 `--dur`(.8s) `--ease` `--stagger`(90ms) `--delay-base`(120ms) `--dist`(48px) | 막대 차트는 `.bar i` 가 `--j` 순으로 +400ms 지연 |
| 단계 공개 | `data-step`(→ 키마다 하나씩 `.shown`) | 슬라이드를 벗어나면 초기화 |
| 카운트업 | `data-count="1284" data-suffix="억"` (1.2s, easeOutCubic, 소수점 자릿수 유지) | reduced-motion 이면 즉시 최종값 |
| 슬라이드 전환 | 테마 변수 `--transition` = `fade` `slide` `rise` `zoom` `wipe` `none`, `--vt-dur`(.6s) | `document.startViewTransition` + `html[data-vt]`; 미지원 브라우저는 즉시 전환 |
| 모프 | `data-morph="hero"`(동일 값 요소끼리) | View Transition 이름 `m-<값>` 으로 위치·크기·모양 이어짐, 미지원 시 WAAPI FLIP(750ms) 폴백 |
| 배경 | `--bg-pattern` 등 `.slide::before` 레이어(점·격자·스캔라인·노이즈) | 정적(PPTX 에서는 손실 가능) |
| 내비 | `→ ␣ PgDn Enter` / `← PgUp Backspace` / `Home End` / `F` / `M`, 클릭(왼쪽 25% 뒤로), 스와이프, 해시(`#n`) | 테스트 훅 `window.__deck`(`go next prev index scale reduced slides`) |
| 모드 | `?export`(정지·세로 나열, `window.__deck.export`), `?reduce`(모션 줄이기), 인쇄 CSS `@page 1920px 1080px` | PDF/PPTX/스크린샷 용 |

### 6.2 두 층 구조: L1 "PPTX 호환" vs L2 "HTML 전용"
기준: `templates/_tools/build.py` 의 `PPTX_ANIM`(dom-to-pptx 2.1.3 클래스 매핑)과 `PPTX_LOSSY`(손실 표기). 키프레임 20종 전부 매핑은 존재하지만 **8종은 근사(손실)**.

| 층 | 키프레임 | PPTX 매핑(dom-to-pptx 클래스) | 용도 |
|---|---|---|---|
| **L1 호환 12종** | `fade`→fade-in · `fade-up/down/left/right`→fly-in to-up/down/left/right · `zoom-in`→zoom-in · `wipe-right`→wipe-in to-right · `wipe-up`→wipe-in to-up · `grow-x`→wipe-in to-right · `grow-y`→wipe-in to-up · `drop`→bounce-in · `rise`→fly-in to-up | 거의 1:1 | `pptx:true` 덱의 기본 어휘 |
| **L2 근사/HTML 전용 8종** | `blur-in`(블러 없이 페이드) · `glitch`(즉시 표시) · `type`(글자 단위 아님, 와이프) · `pop`(오버슈트 없는 확대) · `stamp`(회전 없는 확대) · `flip-up`(3D 대신 split) · `pixel`(체커보드 근사) · `skew-in`(기울기 없이 날아오기) | 근사 | 웹 감상용에서 "극대화" 담당 |
| L2 비-키프레임 | View Transitions 모프, `backdrop-filter`(유리), `mix-blend-mode`, 카운트업(JS), `data-step` 클릭 공개, `clip-path`, 복합 `text-shadow`/글로우, 배경 패턴 | PPTX 로 안 넘어가거나 손실(템플릿별 `template.json → pptx.risks`) | HTML 전용 연출 |

- 전환 매핑(`PPTX_TRANS`): fade→`slide-transition-fade`, slide→`push`, rise→`cover`, zoom→`zoom`, wipe→`wipe`, none→없음.
- 템플릿 20종의 정적 PPTX 위험(`index.json` 의 `pptx_risk` 집계: low 8 / mid 4 / high 8 — 로컬 확인)과 관찰 결과는 `templates/README.md` 및 각 `template.json` 에 기록되어 있고, **스킬은 `pptx:true` 이면 이 값을 읽어 고위험 템플릿 선택 시 경고**한다. (관찰은 LibreOffice 렌더 기준, PowerPoint 는 미확인)
- 스킬 규칙: `pptx:true` → 슬라이드 전체에서 L1 키프레임만 명시 지정 가능(역할 토큰의 해석값이 L2 이면 validate 가 경고하고 대체안 제시). `pptx:false` → L1·L2 모두 허용.

### 6.3 모프 사양
- 기본 모프 대상은 `.hero-shape[data-morph="hero"]`(cover → toc/quote/closing 에서 위치 클래스 `pos-cover|pos-toc|pos-quote|pos-closing` 로 이동). 추가 모프 요소는 같은 `data-morph` 값을 인접 슬라이드에 둔다.
- 요구: 같은 값이 **연속한 슬라이드 쌍**에만 존재해야 의미가 있음 → validate 가 "한쪽에만 있는 모프 이름"을 경고.
- PPTX: dom-to-pptx 가 Morph 전환을 생성하는지는 조사 문서(03)에 "Morph XML" 항목이 있으나 이번 기획에서 재확인하지 않았다 → **미확인**, 기본은 모프를 HTML 전용으로 취급.

### 6.4 접근성 · reduced-motion (필수 요구)
- `prefers-reduced-motion: reduce` 또는 `M` 키/`?reduce` → 모든 `data-anim` 이 0.15s 페이드로, 카운터는 즉시 최종값, 전환은 즉시(`none`), `data-step` 은 0.15s 페이드. **이미 `deck.css` 에 구현되어 있음**(스킬은 깨지 않도록 `custom` 슬라이드의 인라인 `animation` 스타일 금지).
- 정지(export)·인쇄 모드에서는 `[data-anim] {animation:none}`, `data-step` 전부 표시 → 정보는 모션 없이 전부 보여야 한다.
- **깜빡임 안전**: 화면 전체/큰 영역이 초당 3회를 넘게 점멸하지 않아야 한다(WCAG 2.3.1 "Three Flashes" 기준). 현재 `k-glitch` 가 이를 만족하는지는 **미확인** → 구현 단계에서 키프레임 분석 테스트(§10.4)로 확인하고, 불합격이면 `max` 강도에서도 제외.
- 키보드만으로 모든 조작 가능(이미 지원), `#status` 라이브 영역으로 슬라이드 위치 안내(이미 지원).

### 6.5 "극대화" 정의 — 강도 프리셋 (스킬 ① 의 `intensity`)
> "애니메이션 극대화"를 숫자로 정의하되 **불쾌/과다 방지 상한**을 함께 둔다. 수치는 초기 가설이며 구현 후 템플릿별 실측(§10.4)으로 조정.

| 항목 | `calm` | `standard`(기본) | `max` |
|---|---|---|---|
| 역할 토큰 해석 | 템플릿 기본 | 템플릿 기본 | 템플릿 기본 + `deco` 도형·`chart` 강조 활성 |
| `--dur` 배율 / `--stagger` | ×0.8 / 60ms | ×1.0 / 템플릿 기본 | ×1.15 / 110~130ms |
| 카운트업 | 켬 | 켬 | 켬 |
| 단계 공개(`data-step`) | 끔 | 불릿 ≥4개 슬라이드 | 불릿 ≥3개 슬라이드 |
| 모프 | 끔 | cover↔closing 의 hero | hero + 인접 슬라이드 공통 요소(제목 배지·KPI 숫자 등) |
| 슬라이드 전환 | 템플릿 기본 | 템플릿 기본 | 섹션(toc 항목)별로 `slide`/`rise`/`zoom` 번갈아(최대 3종 순환) |
| L2 효과 | 금지 | 템플릿 기본 범위 | 허용(`pptx:false` 일 때만) |
| 슬라이드당 총 입장 시간 상한 | 2.0s | 3.0s | 3.5s |
| 한 화면 동시 모션 요소 | ≤6 | ≤8 | ≤12 |

검증기는 "총 입장 시간 = 마지막 요소의 `delay + duration`" 을 계산해 상한 초과 시 경고한다.

---

## 7. 보조 스크립트 · 런타임 의존성

### 7.1 스크립트 범위 (스킬 ①) — 단일 진입점 `scripts/ppt-html.mjs`
| 서브커맨드 | 역할 | 필수 의존성 |
|---|---|---|
| `doctor` | Node 버전, Chrome/Edge 경로(`CHROME_PATH` → OS 표준 경로 순 탐색), `puppeteer-core`/`dom-to-pptx` 설치 여부, 폰트 CDN 도달 여부(타임아웃 3s) 를 JSON 으로 출력 | Node |
| `templates --list|--show <id>|--recommend "<텍스트>" [--pptx]` | 인덱스 병합(§9.2)·카탈로그 출력·용도 키워드 점수 | Node |
| `build <deck.json> -o <out.html> [--slides x.html] [--embed-images]` | `deck.json` → 슬라이드 HTML 생성(이스케이프·`data-page`·`aria-label`), 런타임·테마 CSS 인라인, 폰트 `<link>` 유지. 기존 `inline.py` 의 Node 포팅 | Node |
| `validate <deck.html> [--level static|render]` | **static**: 레이아웃 7종 계약, `data-anim` 오타, 모프 짝, 텍스트 의사요소, 외부 스크립트 금지, 대비율, 글자 수 한도, 모션 시간 상한. **render**: 콘솔/페이지 에러, 실패 요청(폰트 CDN 포함), 1920×1080 오버플로, 폰트 로드, 내비 0→N, reduced-motion 즉시 전환, 슬라이드별 스크린샷 | static=Node / render=Chrome+`puppeteer-core` |
| `shots <deck.html> [--contact-sheet]` | `?export` 모드 슬라이드별 PNG + 컨택트 시트(브라우저 canvas 로 합성) | Chrome |
| `export <deck.html> --pdf|--pptx` | PDF: Chrome 인쇄(`@page 1920px 1080px`). PPTX: `dom-to-pptx@2.1.3` 로 `?export` 페이지 변환 + 애니메이션/전환 클래스 매핑(`_tools/export_pptx.js` 포팅) | PDF=Chrome / PPTX=Chrome+`dom-to-pptx` |

종료 코드: 0 성공 · 1 검증 실패(보고서 참조) · 2 의존성 없음(기능 건너뜀, 사유 출력) · 3 입력 오류. **의존성 없음은 실패가 아니라 "건너뜀"** 으로 처리하고 최종 보고에 명시하도록 SKILL.md 에 지시.

### 7.2 Node vs Python 결정 (추천)
| 기준 | Node.js | Python |
|---|---|---|
| 이미 레포에 있는 도구 | `render.js`, `export_pptx.js`(Chrome/dom-to-pptx) | `build.py`, `inline.py`, `compose.py`(PIL), `analyze_pptx.py` |
| 브라우저 제어/ dom-to-pptx | 네이티브(`puppeteer-core`, `dom-to-pptx` 는 npm) | Playwright 등 별도 필요 |
| 사용자 환경 가정 | OpenCode(npm/bun 배포)·Codex·Gemini 는 보통 Node 환경(**설치 방식은 다양, 미확인**) | macOS/Linux 기본 탑재, Windows 는 보통 없음 |
| 제로 의존 가능성 | ✅ 내장 모듈(fs, path, zlib, child_process)만으로 build/validate-static | PIL 등 외부 패키지 필요(이미지 합성) |
| 이미지 비교 | 브라우저 canvas 로 가능(디코더 불필요) | PIL 가 편함 |

**결정(추천): 스킬 런타임은 Node ≥ 18 단일 언어, 기본 npm 의존성 0개.** Python 은 레포 개발 도구(`templates/_tools/`, 컨택트 시트/LibreOffice 분석)로만 유지하고 스킬 문서에서는 요구하지 않는다. Node 18 을 하한으로 잡는 이유: `fetch`·`fs/promises`·ESM 이 안정. (Node 22+ 는 전역 `WebSocket` 이 있어 puppeteer 없이 CDP 직접 접속도 가능하나, 이번 조사에서 재확인하지 않음 → 미확인이며 기본 경로로 삼지 않는다.)

### 7.3 의존성이 없을 때의 동작 (단계적 저하)
| 환경 | 가능한 것 | 불가/제한 | 스킬의 행동 |
|---|---|---|---|
| Node 없음 | 모델이 `manual-fallback.md` 절차로 HTML 을 직접 작성(번들 `_runtime/deck.css|js` + `theme.css` 를 파일 복사 명령(`cp`/`Copy-Item`)으로 같은 폴더에 두고 `<link>`/`<script src>` 참조 → **단일 파일이 아닌 3~4파일 폴더**) | 단일 HTML 인라인, 정적 검증기 | 사용자에게 "Node 18+ 설치 시 단일 파일/검증 가능" 안내 |
| Node 있음, Chrome 없음 | build, 정적 검증 | 렌더 검증·스크린샷·PDF·PPTX | "렌더 검증 생략(미검증)" 을 결과에 표기 |
| Node + Chrome, npm 네트워크 없음 | build, 정적 검증, **Chrome CLI 단독**(`--headless --screenshot`, `--print-to-pdf`)으로 첫 슬라이드 캡처·PDF | 슬라이드별 내비 테스트, PPTX | 가능한 범위만 수행, 나머지 건너뜀 |
| Node + Chrome + npm | 전부 | — | `puppeteer-core`·`dom-to-pptx@2.1.3` 를 **사용자 캐시 디렉터리**(`~/.cache/ppt-html/` 또는 `%LOCALAPPDATA%\ppt-html\`)에 지연 설치(스킬 폴더·레포를 더럽히지 않음). 설치 전 사용자에게 알림 |
- 지연 설치도 "외부 전송"이 아니다(npm 레지스트리 다운로드). 단 오프라인이면 건너뛴다. 의존성 버전은 핀(`dom-to-pptx@2.1.3`, `puppeteer-core` 의 구체 버전은 구현 시 결정).
- 브라우저 탐색 순서: `CHROME_PATH` → macOS `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, Windows `Program Files\Google\Chrome\Application\chrome.exe` 및 Edge(`msedge.exe`), Linux `google-chrome`/`chromium` — **Edge·Chromium 에서의 동작은 미확인**(테스트 T-05).

### 7.4 인터넷이 없을 때의 폰트 폴백
- 현재 템플릿은 폰트를 CDN `<link>`(jsDelivr, Google Fonts)로 불러오며 OFL-1.1 이다. `theme.css`/`deck.css` 의 스택에는 시스템 한글 폰트로 **Windows 의 `"Malgun Gothic"` 만** 들어 있다(로컬 확인: `--font-display`/`--font-body`). macOS(`"Apple SD Gothic Neo"`), Linux(`"Noto Sans CJK KR"`) 폴백은 없어 일반 `sans-serif` 에 맡겨진다(대부분 OS 가 한글 글리프를 폴백하지만 모양·굵기가 달라 레이아웃 오버플로 위험).
- 스킬 v1 계획:
  1. 번들 빌드 시 **모든 폰트 스택 끝에 OS별 시스템 한글 폰트를 표준 접미사로 추가**: 산세리프 `…, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", "Noto Sans KR", sans-serif`, 세리프 `…, "AppleMyungjo", "Batang", "Noto Serif CJK KR", serif`, 고정폭 `…, ui-monospace, "D2Coding", monospace`. (템플릿 변수 `--font-*` 의 접미사 규칙으로 정의, 정본 `theme.css` 는 수정하지 않고 번들 단계에서 적용)
  2. `font-display: swap`(CDN CSS 가 이미 제공하는 경우가 많음, 미확인) — 폰트 로드 실패 시에도 텍스트는 즉시 보이게.
  3. `validate --level render --offline` 옵션: CDN 요청을 차단한 상태에서 오버플로 검사 → **폴백 폰트에서도 1920×1080 안에 들어오는지** 확인. 오프라인 검증을 통과해야 "오프라인 안전"으로 표기.
  4. (v1.1, 선택) `--embed-fonts`: 번들 woff2 서브셋을 base64 로 인라인. **OFL 은 폰트를 재배포할 때 저작권·라이선스 문구 동반과 단독 판매 금지 등 조건**이 있고, 서브셋 제작은 `fonttools`(Python) 가 필요해 개발 도구 영역. 용량(한글 서브셋 수백 KB~수 MB)도 커지므로 기본 끔 → 미정 D-06.

---
## 8. 스킬 ② `ppt-html-templatize` — 역방향 템플릿화

### 8.1 목적 · 입력 · 출력
- **목적**: 이미 만들어진 HTML 슬라이드 덱에서 **디자인 토큰**(색·폰트·크기·간격·모양·배경 패턴·애니메이션 성격)을 추출해, 기존 `templates/` 규격의 **새 템플릿**을 만든다. 결과는 스킬 ① 이 `template: <id>` 로 바로 쓴다.
- **입력(v1 지원)**
  | 종류 | 예 | 처리 |
  |---|---|---|
  | 우리 런타임 덱 | `templates/*/preview.html`, 스킬 ① 산출물 | 어댑터 `ours`: CSS 변수를 직접 읽음(가장 정확) |
  | reveal.js 출력 | `.reveal .slides > section` | 어댑터 `reveal`: `Reveal` API 로 슬라이드 이동 |
  | Marp HTML 출력 | `<section>` 들을 SVG/foreignObject 로 감싼 형태 | 어댑터 `marp` (구조 세부는 구현 시 확인 — 미확인) |
  | Slidev 빌드(SPA) | `slidev build` 결과 폴더/URL | 어댑터 `slidev`: 해시 라우트로 페이지 이동 (구조 세부 미확인) |
  | 임의 단일 HTML | `section`/`.slide`/큰 고정 크기 `div` | 어댑터 `generic`: 휴리스틱 + 모델에게 슬라이드 선택자 확인 |
  | `.pptx` 파일 | — | **v1 미지원**(미정 D-13) |
- **출력(항상 같은 규격)**: `<id>/theme.css` · `template.json` · `preview.html` · `preview.png` · (필요 시) `NOTICE` · `provenance.json`(비공개 메타, §8.9) · `compare.png`/`report.md`(검증 결과) + **저장소 루트의 `index.json` 에 항목 등록**. 저장 위치는 D-12(기본: `./.ppt-html/templates/` 프로젝트 로컬).
- 대상은 **16:9 고정 캔버스** 템플릿이다. 원본이 4:3 등이면 경고하고 중앙 16:9 영역 기준으로 측정(또는 중단).

### 8.2 파이프라인

| 단계 | 내용 | 주체 | 산출 |
|---|---|---|---|
| T0 출처·허가 확인 | 소유/허락/라이선스/용도 질문, 처리 모드(자체·차용·참고) 결정 | 모델(질문) + 스크립트(라이선스 힌트 탐지) | `provenance`(초안) |
| T1 감지 | 어댑터 선택(시그니처: `window.Reveal`, `#stage .slide[data-layout]`, Marp/Slidev 마커, 그 외 generic) | 스크립트 | `adapter` |
| T2 정규화 렌더 | 뷰포트 1920×1080, `prefers-color-scheme: light` 고정(다크 별도 옵션), 슬라이드 순회·애니메이션 종료 대기·스크린샷(최대 12장 층화 표본: 첫·끝·레이아웃 후보별) | 스크립트(Chrome) | `src-shots/*.png` |
| T3 측정 | 페이지 내 스크립트로 computed style/박스/폰트/애니메이션 수집(§8.3) | 스크립트 | `extract.json` |
| T4 군집화·초안 | 색 군집·역할 배정·크기 스케일·간격 모드값·레이아웃 분류 점수·모션 후보 | 스크립트 | `tokens.json`, `layout-map.json`, `motion.json` |
| T5 해석·편집 | id/이름/용도/분위기, 기존 템플릿과 **용도 중복 점검**, 레이아웃 7종 대응 확정, OFL 폰트 대체, 모션 프리셋 확정, 위험 플래그 검토 | **모델** | `template-spec.json` |
| T6 생성 | spec → `theme.css`, `template.json`(PPTX 위험 정적 분석 포함), `preview.html`(한국어 샘플 콘텐츠 7장), 대응 **parity 프리뷰**(원본 텍스트로 채운 비교용), `preview.png`, `NOTICE`, 인덱스 등록 | 스크립트 | 템플릿 폴더 |
| T7 검증·보정 | 원본 vs 생성 스크린샷 비교(§8.8), 렌더 검증, 최대 3회 보정 | 스크립트 측정 + 모델 수정 | `report.md`, `compare.png` |
| T8 보고 | 점수·한계·고지·사용법(`ppt-html-make` 에서 `template: <id>`) | 모델 | 최종 메시지 |

### 8.3 추출 방식 비교와 선택

| 방식 | 얻는 것 | 장점 | 단점 | 채택 |
|---|---|---|---|---|
| **정적 CSS 파싱**(스타일시트/`<style>` 텍스트 분석) | 변수명, `@font-face`, `@keyframes` 본문, `@import`, 라이선스 주석 | 브라우저 불필요, 작성자 의도(변수명) 보존 | 캐스케이드·상속·specificity·`var()`/`calc()`·미디어쿼리 해석을 직접 구현해야 함, 인라인·JS 주입 스타일 누락, 번들/minified CSS 잡음, 교차 출처 CSS | **보조** (폰트 소스·키프레임·변수명·라이선스 주석) |
| **헤드리스 브라우저 computed style** (+ `getBoundingClientRect`, `document.fonts`, `getAnimations()`) | 해석이 끝난 최종 값, JS 렌더 반영, 슬라이드 상태별 측정, 실제 박스 크기 | 프레임워크 무관, 정확 | Chrome 필요, 활성 슬라이드/프래그먼트 상태 의존, 요소 역할 추정 필요 | **1차(주 방식)** |
| **화면 픽셀 군집화**(스크린샷 → 색 분포) | 실제 보이는 색 비율(그라디언트·이미지·블렌드 반영) | 렌더 결과 그대로 | 폰트·간격 못 구함, 이미지 색 오염, 안티앨리어싱 노이즈 | **교차 검증** (배경·그라디언트 보정, 팔레트 확인) |
| **멀티모달 모델의 시각 판단** | 분위기·레이아웃 분류·용도 | 의미 해석 | 수치 부정확, 비전 미지원 모델 가능 | **해석 단계 보조**(비전 없으면 수치만으로 진행) |

**색 군집화 방법**: (a) k-means(RGB) — 군집 수 사전 지정 필요, 작은 면적의 강조색 소실 · (b) median-cut — 빠르나 면적 지배 · (c) **정확 색 가중 히스토그램 → 지각 균등 색공간(OKLab 또는 CIELAB)에서 ΔE 임계 이하끼리 응집 병합** — 결정적(난수 없음), 군집 수 불필요, 소수 강조색 보존. → **(c) 채택**. 초기 임계(가설): OKLab ΔE ≈ 0.04(CIELAB ΔE76 약 6~8에 해당하는 수준, 구현 시 튜닝). 가중치 = 면적 × 역할 계수(배경 3, 텍스트 2, 도형/테두리 1). 이미지(`<img>`, `url()` 배경) 영역은 **제외**하고 평균색만 참고값으로 기록.

**역할 배정 규칙(초안)**: 슬라이드 배경 최대 면적 군집 → `--bg`/`--slide-bg`; 카드/패널 배경 → `--surface`(,`--surface-2`); 본문 텍스트 최대 가중 → `--text`; 보조 텍스트(작은 크기·낮은 대비) → `--text-2`; 채도 높고 빈도 상위인 비중립색 → `--accent`(다음 `--accent-2/3`); `--accent` 위 글자색 → `--accent-ink`; 테두리 색 → `--border`. 결정 후 **WCAG 대비 4.5:1** 검사, 미달 시 명도를 최소 이동으로 보정하고 보정 사실을 `report.md` 에 기록. 차트 색 `--chart-1~4` 는 `--accent*` 에서 파생(원본에 차트가 있으면 그 색).

### 8.4 측정 항목 → 테마 변수 매핑 (스킬 ② 의 핵심 계약)

기준 변수 목록은 `_runtime/deck.css` 의 `:root`(로컬 확인). 원본 스테이지 폭 `W_src` 와 1920 의 비(`k = 1920 / W_src`; reveal 기본 폭이 960 이면 ×2 — 실제 값은 `Reveal.getConfig()` 로 읽음, 구현 시 확인)로 모든 px 값을 환산.

| 변수 그룹 | 변수 | 측정 방법 |
|---|---|---|
| 색 | `--bg --bg-2 --surface --surface-2 --text --text-2 --accent --accent-2 --accent-3 --accent-ink --border --chart-1~4 --slide-bg` | computed `background-color`/`color`/`border-color` 가중 집계 + 픽셀 군집 교차검증 |
| 폰트 | `--font-display --font-body --font-mono` `--fw-display --fw-title --fw-body --fw-strong` `--ls-display --ls-kicker --lh-body` `--title-transform --kicker-transform` | h1~h3/본문/코드 요소의 computed `font-family`(실제 로드된 면은 `document.fonts` 로 확인)·weight·letter-spacing·line-height·text-transform. **폰트 이름은 OFL 대체 매핑표로 변환**(§8.9-4) |
| 크기 | `--fs-hero --fs-h1 --fs-h2 --fs-h3 --fs-body --fs-small --fs-kicker --fs-kpi --fs-quote` | 텍스트 요소 크기 분포를 순위 매겨 역할(표지 제목=hero, 슬라이드 제목=h2, 본문=body, 큰 숫자=kpi, 인용=quote …)에 배정 후 ×k |
| 간격·모양 | `--pad-x --pad-y --gap --radius --radius-sm --border-w --shadow` `--card-bg --card-border --card-shadow --card-blur --card-pad` `--rule` | 콘텐츠 박스의 슬라이드 가장자리 여백(최빈값), 형제 블록 간 수직 간격 중앙값, 배경이 다른 박스의 `border-radius`·`padding`·`box-shadow`(오프셋/블러/색 파싱, 하드/소프트 분류)·`backdrop-filter` 유무 |
| 배경 패턴 | `--bg-pattern --bg-pattern-size --bg-pattern-opacity --bg-pattern-blend` | `background-image` 에 gradient 가 있으면 구문 분석(`repeating-*` → 패턴), `url()` 이미지는 **복사하지 않고** 평균색 단색 + 보고 |
| 히어로 도형 | `--hero-bg --hero-radius --hero-border --hero-shadow` | 표지에서 가장 큰 비텍스트 도형(있으면) 측정, 없으면 `--accent` 기본값 |
| 레이아웃 옵션 | `--cover-align --cover-text-align --cover-justify` | 표지 텍스트 블록의 정렬/위치 |
| 모션 | `--dur --ease --stagger --delay-base --dist` `--anim-kicker|title|body|card|chart|quote|deco` `--transition --vt-dur` | §8.6 |

### 8.5 레이아웃 7종 대응
스킬 ② 는 레이아웃 **구조**(마크업 계약)를 새로 만들지 않는다. 7종은 고정이고, 템플릿은 변수와 *레이아웃 범위로 한정된 추가 CSS*(`.slide[data-layout="…"] …`)로만 달라진다(현행 `themes.py` 의 `extra css` 방식과 동일). 따라서 "대응"은 **원본 슬라이드를 7종 중 하나로 분류하고, 그 슬라이드의 관찰값을 해당 레이아웃의 변수/추가 CSS 로 환산**하는 일이다.

| 레이아웃 | 분류 특징량(스크립트가 점수화) | 환산 대상 |
|---|---|---|
| cover | 첫 슬라이드, 가장 큰 제목, 텍스트 블록 수 ≤3, 큰 도형/이미지 | `--fs-hero`, `--cover-*`, `--hero-*`, 표지 배경 |
| toc | 번호/불릿이 있는 짧은 항목 4~8개, 제목 1 | 번호 스타일(`.toc .num`), 구분선 |
| content | 제목 + 불릿 목록 + (선택) 박스 | 불릿 마커, 콜아웃 스타일 |
| two-col | 동일 크기 박스/열 2개, 좌우 균형 | `.cols` 비율·카드 스타일 |
| data | 큰 숫자·표·차트 요소, 숫자 비율 높음 | `--fs-kpi`, 막대 색, 카드 |
| quote | 단일 문단 + 큰 따옴표/인용 출처, 큰 글자 | `--fs-quote`, 따옴표 모양·정렬 |
| closing | 마지막 슬라이드, 짧은 문구 | 표지와 대칭 처리 여부 |

- 분류는 점수표(스크립트) → **모델이 표본 스크린샷을 보고 확정**. 대응 슬라이드가 없는 레이아웃은 **추정하지 않고 변수 기본값 유지** + `report.md` 에 "미관측" 표기.
- 추가 CSS 는 **허용 목록 방식**: 선택자는 `.slide[data-layout="…"]` 하위 + 런타임 구조 클래스(`.title .kicker .bullets .card .kpi .bar .toc .quote …`)만, 속성은 색·크기·간격·테두리·그림자·배경만. 스크립트/URL/`@import`/`expression` 등은 금지하고 생성기가 검사.

### 8.6 애니메이션 프리셋 추출
| 소스 | 읽는 방법 | 비고 |
|---|---|---|
| CSS animation/transition, WAAPI | 슬라이드 활성화 직후 `document.getAnimations()`(이름·duration·delay·easing·대상 요소) + `CSSKeyframesRule` 로 첫/끝 프레임 속성(opacity, translate, scale, rotate, blur, clip-path) | 교차 출처 CSS 는 접근 불가할 수 있음 → 정적 파싱 보조 |
| reveal.js | 프래그먼트 클래스(`fade-up` 등)·`data-transition`·`Reveal.getConfig().transition`·auto-animate 사용 여부 | 세부 클래스 목록은 구현 시 reveal 문서로 재확인(미확인) |
| Slidev | `v-click`, `v-motion`, 프론트매터 `transition` | 어댑터 구현 시 문서 확인(미확인) |
| Marp | 전환 지원 여부/방식 | 미확인(구현 시 확인, 지원 안 하면 `fade` 기본) |
| JS 구동(GSAP 등) | `getAnimations()` 에 안 잡힘 → **프레임 샘플링 옵션**(`--sample-motion`: 0/150/300/600ms 캡처, 요소 bbox·opacity 변화 비교) | 비용·불확실성 큼, 기본 끔. 실패 시 모델에게 질문 또는 기본 프리셋 |

**결정표(초안)**: 첫→끝 프레임 차이로 20종 중 최근접 선택 — opacity 0→1 단독 → `fade` · +Y 이동 → `fade-up`/`rise` · ±X 이동 → `fade-left/right` · scale<1→1 → `zoom-in`(오버슈트면 `pop`) · clip-path/width 증가 → `wipe-*`/`grow-*` · blur → `blur-in` · 회전+scale → `stamp` · 계단식 타이밍(`steps()`) → `type` · 불연속 점멸 → `glitch` · 바운스 이징 → `drop`. 방향 정의(예: `fade-left` 가 왼쪽에서 오는지 오른쪽으로 가는지)는 `deck.css` 키프레임을 기준으로 구현 시 단위 테스트로 고정한다.
타이밍: 중앙값 duration → `--dur`, easing → `--ease`, 형제 요소 delay 차의 중앙값 → `--stagger`, 이동거리 → `--dist`. 역할 배정: h1/h2 → `title`, 본문 → `body`, 카드/패널 → `card`, 차트 → `chart`, 인용 → `quote`, 장식 도형 → `deco`, 머리말 → `kicker`.
전환: 슬라이드 전환의 중간 프레임을 샘플링(또는 프레임워크 설정)해 translateX → `slide`, opacity → `fade`, scale → `zoom`, clip → `wipe`, translateY → `rise`, 모호하면 `fade`. **신뢰도가 낮은 항목은 `motion.json` 에 `confidence: low` 로 남기고 모델이 사용자에게 묻거나 기본값(`fade-up`)을 쓴다.**

### 8.7 모델 ↔ 스크립트 역할 분담 (스킬 ②)
| 영역 | 스크립트(결정적) | 모델(판단) |
|---|---|---|
| 렌더·스크린샷·측정 | ✅ | — |
| 색 군집·역할 후보·대비 보정 | ✅(규칙) | 규칙 결과 검토, 예외 지정 |
| 크기·간격 통계 | ✅ | 이상치 설명(예: 장식용 큰 글자) |
| 레이아웃 분류 | 점수 계산 | ✅ 최종 확정(스크린샷 보고) |
| 모션 추정 | 첫/끝 프레임 차이·타이밍 | ✅ 낮은 신뢰도 항목 판단·질문 |
| 이름·용도·분위기·중복 점검 | — | ✅ (기존 `index.json` 과 비교) |
| 폰트 대체 | 매핑표 제공 | ✅ 선택(한글 가독성·굵기 유사성) |
| 라이선스 분류·고지 문구 | 힌트 탐지(주석·메타) | ✅ 사용자 확인 후 결정 |
| 파일 생성·인덱스 등록·스키마 검증 | ✅ | — |
| 비교 지표 계산 | ✅ | 결과 해석·보정 방향 결정 |

### 8.8 검증: 원본 vs 생성 템플릿 스크린샷 비교
1. **콘텐츠 동일(parity) 비교 덱**을 만든다: 원본에서 추출한 *텍스트 문자열*(제목·본문·수치)로 7 레이아웃 슬롯을 채운 `parity.html`(임시, 산출물에 포함하지 않음 — 타인 문구 보존 방지). 슬라이드 대응 쌍(원본 슬라이드 ↔ 생성 슬라이드)을 만든다.
2. 같은 조건(1920×1080, 정지 모드/애니메이션 종료 후, 폰트 로드 대기)에서 캡처하고 **브라우저 canvas** 로 비교(디코더 불필요).
3. 지표(모두 **초기 가설**, 라운드트립 실험 후 확정):

   | 지표 | 정의 | 초기 합격선 |
   |---|---|---|
   | M1 팔레트 | 양쪽 상위 5 군집을 ΔE 최근접으로 짝지은 평균 ΔE (배경 단독 포함) | 평균 ≤ 8, 배경 ≤ 4 |
   | M2 구조 | 64×36 다운샘플 휘도맵 평균 절대차 + 에지맵 상관 | 절대차 ≤ 0.12, 상관 ≥ 0.6 |
   | M3 텍스트 배치 | 텍스트 박스 집합 IoU(폰트 대체 감안) | ≥ 0.5 |
   | M4 타이포 스케일 | 제목/본문/KPI 크기 비율 오차 | ±15% |
   | M5 모션 | 최근접 프리셋 동일 계열 여부, duration 오차 | 동일 계열, ±30% |
   | M6 접근성 | 본문 대비 | ≥ 4.5:1 |

   통과: M1·M6 필수 + (M2 또는 M3) + 대응 쌍의 70% 이상 통과. 미달이면 **지표별 보정 힌트**(예: M4 낮음 → `--fs-*` 재보정, M3 낮음 → `--pad-*`/`--gap`)를 모델에 제공하고 최대 3회 재생성. 3회 후에도 미달이면 `template.json.status = "draft"` 로 표시해 사용자에게 보고.
4. 산출: `compare.png`(좌 원본 · 중 생성 · 우 차이 히트맵, 쌍별) + `report.md`(지표·보정 내역·미관측 레이아웃·낮은 신뢰도 항목·라이선스 고지).
5. 생성 템플릿 자체 검증은 기존 파이프라인과 동일: 콘솔/페이지 에러 0, 폰트 CDN 실패 기록, 오버플로 0, 내비·reduced-motion, 정적 PPTX 위험 분석(`detect_risks` 규칙 포팅), `index.json` 스키마 통과.
6. Chrome 이 없으면 T2~T3 자체가 불가하므로 **정적 CSS 파싱 저신뢰 모드**(변수·폰트·키프레임만)로 `draft` 초안만 만들고 검증은 "생략" 표기(추천, 미정 D-17).

### 8.9 라이선스 · 저작권 주의 (타인 덱을 복제할 때)
> 법률 자문이 아니다. 불확실하면 사용자에게 선택을 요청하고 보수적(참고 모드)으로 처리한다.

1. **값만 추출하고 표현은 복사하지 않는다.** 색·크기·간격·모션 파라미터 같은 수치만 쓴다. 원본 CSS/HTML/JS 텍스트, 슬라이드 문구, 이미지, SVG·아이콘, 로고, 워터마크, **폰트 파일**은 가져오지 않는다. 스크립트 출력(`tokens.json` 등)에 원본 CSS 텍스트를 담지 않고, `@keyframes` 본문은 분석 후 폐기한다. (검증 테스트: 산출물과 원본 소스 사이에 20자 이상 연속 일치하는 CSS/문구가 없어야 함.)
2. **출처 분류에 따른 처리**
   | 분류 | 판단 근거 | 처리 |
   |---|---|---|
   | 자체/허락 | 사용자가 소유 또는 사용 허락을 확인(attestation) | 자유 생성. 고지 선택 |
   | 허용 라이선스 확인됨 | 원본 저장소/주석에서 MIT·Apache-2.0·CC0·BSD 등 확인 | `origin.kind="차용"`, **NOTICE**(저작권 행 + 라이선스 + 원문 URL + 차용 범위 + MIT 허가 문구) + `template.json.origin.sources[]` — 현행 템플릿 11종과 같은 규칙 |
   | 불분명/제한적/상용 | 라이선스 표기 없음, "all rights reserved", 비공개 자료 | `origin.kind="참고"` 모드: 코드·자산 비복사(어차피 비복사), 사용자 확인 문구 기록, 브랜드 식별 요소 제거, 특정 회사 CI 를 그대로 복제하는 요청은 거부 또는 경고(처리 수준은 미정 D-14) |
3. **브랜드·상표·로고 제외.** 모든 슬라이드의 같은 위치에 반복되는 이미지/SVG/텍스트(로고·푸터·워터마크)는 자동 탐지해 제외하고 보고한다. 템플릿 `id/name/use/mood` 에 원본의 브랜드 토큰(제목·푸터·도메인·generator 메타에서 추출)이 포함되면 **생성기가 실패**한다(현행 정책 "특정 회사를 연상시키는 이름·로고 금지"와 동일). 사람 이름·연락처·URL 도 제외.
4. **폰트**: 원본 폰트 이름은 `provenance` 에만 기록하고 템플릿의 `fonts` 는 **OFL 등 오픈 라이선스 폰트로 대체**(`registry` 의 25종 + 사용자가 추가한 OFL 폰트). 라이선스 불명 폰트는 쓰지 않는다. 폰트 파일 자체는 복사/재배포하지 않고 CDN 링크만(번들 임베드는 D-06).
5. **고지 형식**: 기존 규격과 동일하게 폴더의 `NOTICE` 와 `template.json.license/origin`. (사용자 지침: 출처 고지는 라이선스 요건 충족 범위면 충분 → 허용 라이선스가 요구하는 문구만 넣고, 자체/참고에는 선택.)
6. **비공개 메타(`provenance.json`)**: 원본의 **경로·URL·제목은 기록하지 않고** 해시(SHA-256), 수집일(KST), 어댑터, 분류, 사용자 확인 여부만 기록한다. 레포를 공개로 전환해도 비공개 덱 정보가 새지 않도록 기본값을 안전하게. (외부 공개 URL 은 사용자 동의 시 기록 가능)
7. **외부 URL 입력**: 사용자가 직접 지정한 URL 만 내려받고, 링크를 따라 크롤링하지 않는다. 사이트 이용약관·robots 확인은 사용자 책임이라고 안내한다. 업로드/전송은 하지 않는다(로컬 처리).
8. **확인 문구(스킬이 요구)**: "이 덱은 본인 소유이거나 사용 허락을 받았거나, 라이선스가 ○○(확인함)입니까? 아니면 '참고' 모드로 진행합니다."

### 8.10 스킬 ① 과의 연결
- **같은 규격**: 산출 템플릿은 `ppt-html-make` 이 그대로 읽는다(검색 순서 §9.2). 별도 변환 불필요.
- **공유 계약·코드**: `index.json` 스키마, 테마 변수 목록(§8.4), 레이아웃 마크업 계약, 렌더·검증 모듈은 `ppt_html/skills/_shared/` 에 두고 **번들 단계에서 두 스킬 폴더로 복사**(자기완결성 유지).
- **체인**: ① 의 W1 에서 사용자가 "이 덱 스타일로" 라며 참조 덱을 주면 ② 를 먼저 수행해 새 id 를 얻고 W2 로 복귀. ② 의 마지막 메시지는 "다음: `ppt-html-make` 에서 `template: <id>`" 안내. 두 스킬 모두 "스킬 `<이름>` 을 로드한다"는 CLI 중립 문구로 서로를 참조(직접 호출 API 가 CLI 마다 달라 문서 지시로 연결).
- **레포 기여 모드**: `--out ppt_html/templates` 로 정본 폴더에 직접 생성하면 `_tools` 의 gallery/readme 재생성(Python)이 필요하다는 안내만 출력한다(스킬이 Python 을 실행하지 않음).

### 8.11 폴더 구조 · 의존성
```
ppt_html/skills/ppt-html-templatize/
├─ SKILL.md
├─ references/  workflow.md · extraction.md(측정·군집·결정표) · layout-mapping.md · motion-mapping.md
│                verification.md · licensing.md(정책·확인 문구·NOTICE 서식) · adapters.md · manual-fallback.md
├─ scripts/     templatize.mjs (detect | extract | propose | generate | verify | register)
│               adapters/{ours,reveal,marp,slidev,generic}.mjs · lib/
└─ assets/      content-packs/(한국어 샘플 문안 팩) · schema/(template.json·index.json·template-spec.json) · notice-templates/
              (+ 스킬 ① 의 런타임/테마 슬림 번들 사본: 생성기가 preview.html 을 만들려면 필요)
```
- 의존성: Node ≥ 18, **Chrome 필수(핵심 측정이 브라우저 기반)**, `puppeteer-core` 지연 설치. Python·LibreOffice 불필요(PPTX 입력을 지원하게 되는 v1.1 에서만 선택 의존).

### 8.12 한계 · 위험
- 캔버스/WebGL 기반 덱, 이미지로만 이루어진 슬라이드, iframe·Shadow DOM(open 만 접근 가능), 슬라이드가 DOM 에 없는 가상화 덱 → 측정 불가/저신뢰 → 모델이 보고하고 `draft`.
- 다크/라이트 이중 테마 덱은 `prefers-color-scheme` 에 따라 결과가 달라짐 → 기본 light, 요청 시 dark 별도 템플릿(+`-dark`).
- 폰트 대체로 줄바꿈·크기 달라짐 → M3 합격선을 완화한 이유.
- 프레임워크(reveal 등)의 슬라이드 이동 API/DOM 구조는 버전별로 달라질 수 있음 → 어댑터별 버전 표기와 골든 샘플 고정.
- 비 16:9 덱은 크롭/레터박스가 필요해 정확도 저하.

### 8.13 `.pptx` 파일 입력 (미정 항목 D-13)
- `.pptx` 는 OOXML(zip)이다. 후보 정보원: `ppt/theme/theme1.xml`(색 스킴·폰트 스킴), 슬라이드 마스터/레이아웃(위치·정렬), 슬라이드의 직접 서식(실제 색·크기), `p:transition`/`p:timing`(전환·입장 효과).
- 어려운 점: 테마 XML 에 정의만 되고 슬라이드가 직접 색을 지정해 **테마와 실제 모습이 다른 경우**가 흔함 → 렌더 기반 검증 필요. 렌더는 LibreOffice(`soffice` → PDF → `pdftoppm`) 경로가 있으나 **PowerPoint 와 다를 수 있음**(이번 템플릿 PPTX 관찰에서 LibreOffice 한계를 확인). 의존성(soffice, poppler) 증가.
- 선택지: **(A) v1 미지원 + 안내**(PPT 를 PDF/HTML 로 내보낸 뒤 사용) · **(B) v1.1 실험적**: zip 해제 + 테마 팔레트/폰트 읽기 + 렌더 스크린샷 군집(= 픽셀 경로) + 전환/입장 효과를 우리 `PPTX_ANIM`/`PPTX_TRANS` 표의 **역방향**으로 매핑, 결과는 항상 `draft` · **(C) 완전 지원**(마스터/도형 해석) — 비용 큼.
- **추천: v1 은 (A), v1.1 에서 (B).** 이유: v1 의 핵심은 HTML 덱 추출의 정확도 확보이고, PPTX 는 의존성과 신뢰도 문제로 별도 검증 코퍼스가 필요.

---

## 9. 레포 구성 · 번들 · 템플릿 해석

### 9.1 저장 위치 제안 (기존 파일은 이동/수정하지 않음)
```
ppt_html/
├─ SKILL_SPEC.md                    # 이 문서
├─ templates/                       # (기존·정본·미수정) 템플릿 20종 + _runtime + _tools + index.json
├─ skills/
│  ├─ _shared/                      # 공용 Node 모듈·스키마·번들 규칙(스킬 폴더 아님: SKILL.md 없음)
│  ├─ ppt-html-make/                # §5.1
│  └─ ppt-html-templatize/          # §8.11
├─ install/                         # install.sh · install.ps1 · README.md
├─ tools/                           # bundle.mjs(정본→스킬 번들 생성) · check-sync.mjs(번들 동기화 검사)
└─ tests/                           # cases/ · golden/ · transcripts/ · run-smoke.mjs · corpus/(허가된 외부 덱 + LICENSES.md)
```
- **자기완결 번들**: 네이티브 설치기(Gemini `--path`, Codex 설치기, OpenCode HTTP 카탈로그 등)는 스킬 폴더만 가져가므로, `tools/bundle.mjs` 가 `templates/` 의 슬림 사본(`_runtime`, `index.json`, 각 `theme.css`·`template.json`·`preview.html`·**`NOTICE`**)을 `skills/*/assets/templates/` 로 복사한다. PNG·`_reports`·`_tools` 제외(약 354 KB, 로컬 측정). 번들 시 폰트 스택 접미사 규칙(§7.4)도 적용. **번들 결과는 커밋**하고 `check-sync` 가 정본과 어긋나면 실패(미정 D-03: 대안은 정본을 스킬 안으로 이동).
- 링크 설치(개발자)에서는 같은 폴더이므로 번들이 곧 정본의 사본임을 유지하기 위해 `check-sync` 를 pre-commit/CI 에 둔다.

### 9.2 템플릿 해석 순서 (`templates --list` 가 병합)
1. `--templates-dir <경로>` 또는 환경변수 `PPT_HTML_TEMPLATES`
2. 프로젝트 `./.ppt-html/templates/` (스킬 ② 기본 저장 위치, 팀과 커밋 공유 가능)
3. 사용자 `~/.ppt-html/templates/` (Windows `%USERPROFILE%\.ppt-html\templates`)
4. 스킬 번들 `assets/templates/`
- 각 위치의 `index.json` 을 id 기준으로 병합(앞 순위 우선, 중복 id 는 경고). 스키마 버전이 다르면 필드 최소 집합으로 읽음.

### 9.3 `index.json` v0.2 제안(문서만, 현행 파일은 미수정)
- 추가: `keywords[]`(추천 점수용), `upstream_licenses[]`(현 `licenses` 의 의미를 명확히 한 이름), `notice_required:boolean`(차용=true), `status`("final|draft"), `origin_method`("handwritten|extracted"). 호환: 소비자는 모르는 필드를 무시.
- 이유: §12.1 의 표기 혼동 제거, 스킬 ① 추천 정확도, 스킬 ② 산출물 구분.

---

## 10. 품질 기준 · 테스트 계획

### 10.1 검증 층위
| 층 | 대상 | 방법 | 자동화 |
|---|---|---|---|
| L0 구조 | 두 스킬 폴더 | `skills-ref validate`(agentskills.io 참조 도구), `SKILL.md` ≤500줄, 본문 ≤5,000토큰 추정, `description` ≤1024자·앞 300자에 트리거, 이름=폴더명, 표준 frontmatter 필드만, 상대 링크 실재, `references/` 1단계 깊이 | ✅ 스크립트 |
| L1 스크립트 | `ppt-html.mjs`, `templatize.mjs` | Node 18/20/22 × macOS/Windows/Linux 단위·스냅샷 테스트, 종료 코드 규약 | ✅ |
| L2 덱 e2e | 골든 프롬프트 → `deck.json` → HTML → 검증 | 고정 입력 10종(주제만/원고/긴 문서/템플릿 지정/PPTX 요구/영문/수치 포함/수치 없음/이미지 포함/오프라인) | 반자동(모델 출력은 비결정 → 구조 검증 중심) |
| L3 CLI 실동작 | 5개 CLI | §10.2 절차, 전사(transcript) 보관 | 수동 + 스모크 스크립트 |

### 10.2 CLI 별 실동작 확인 방법
공통 합격 기준(P1~P6): **P1** 스킬 목록에 보인다 · **P2** 자연어 요청("분기 실적 보고 발표자료를 HTML 슬라이드로 만들어줘")에 자동 선택된다 · **P3** 본문을 로드한 뒤 `doctor` 를 성공적으로 실행(경로 해석 OK) · **P4** `deck.html` 생성 + 정적 검증 통과 · **P5**(Chrome 있을 때) 렌더 검증 통과 · **P6** 산출물이 브라우저에서 열리고 내비·`?export`·`?reduce` 동작.

| CLI | 발견 확인(문서에 있는 방법) | 명시 호출 | 비대화형 실행 |
|---|---|---|---|
| OpenCode | 새 세션에서 모델이 `skill` 도구로 `ppt-html-make` 을 로드하는지 관찰, 프롬프트에 `@ppt-html-make` | `@ppt-html-make` / 커맨드 래퍼 `/ppt` | 명령 형태 **미확인** |
| Claude Code | `/skills` 메뉴(문서 언급), `.claude/skills` 감시로 세션 중 반영 | `/ppt-html-make` | **미확인** |
| Codex CLI | `/skills` 또는 `$` 멘션 | `$ppt-html-make` | ✅ `codex exec "<프롬프트>"` (문서 예시 존재) |
| Gemini CLI | `/skills list`, `gemini skills list` | 자연어 → `activate_skill` 동의 프롬프트(`--consent` 는 설치 시) | **미확인** |
| Cursor | 에이전트 채팅에서 `/` 입력 후 스킬명 검색 | `/ppt-html-make` | **미확인** |

기록 방식: `tests/transcripts/<cli>-<버전>-<OS>-<날짜>.md` 에 CLI 버전, 설치 방식, 프롬프트, P1~P6 결과, 이상 현상. **CLI 버전은 항상 기록**(문서가 빠르게 바뀜 — 예: OpenCode 문서가 V2 문법 서술).

### 10.3 테스트 케이스 (우선순위 H/M/L)
| ID | 내용 | 우선 |
|---|---|---|
| T-01 | macOS·Linux 링크 설치 후 5개 CLI 모두에서 발견(P1) | H |
| T-02 | Windows Junction 설치 후 CLI 별 발견(Junction 추적 여부, `~` 해석) — 실패 시 복사 폴백 동작 | H |
| T-03 | 복사 설치(링크 불가 환경)와 `metadata.version` 기반 갱신 | M |
| T-04 | 프로젝트 범위 설치(`.agents/skills`, `.claude/skills`) | M |
| T-05 | Chrome 없음 / Edge / Chromium: `doctor` 보고와 단계적 저하 | H |
| T-06 | 오프라인(네트워크 차단): 생성·`--offline` 렌더·폰트 폴백에서 오버플로 없음 | H |
| T-07 | `~/.agents/skills` 와 `~/.claude/skills` 동시 존재 시 중복 노출·로드 동작(OpenCode, Cursor) | M |
| T-08 | 비대화형 기본값(질문 불가) 동작 | M |
| T-09 | 한국어/영어 트리거, 모호한 요청("PPT 만들어줘" — 본 스킬이 맞는지) | M |
| T-10 | 템플릿 id 오타/미지정/PPTX 요구+고위험 템플릿 → 경고와 대안 제시 | H |
| T-11 | reduced-motion·정지 모드·인쇄(PDF) 일치 | H |
| T-12 | 대용량 원고(30장 이상) 분할·성능 | L |
| T-13 | Node 18 vs 22, 공백·한글 포함 경로(`C:\Users\홍길동\…`) | H |
| T-14 | 링크 대상 레포 이동/삭제 후 깨진 링크 진단 메시지 | L |
| T-15 | Gemini `gemini skills install --path` 로 폴더만 복사한 설치가 자기완결적으로 동작(번들 검증) | H |
| T-16 | Codex `$skill-installer` 로 비공개 레포 설치 가능 여부 | L |

### 10.4 스킬 ① 정량 품질 기준 (초기 합격선)
| 항목 | 기준 |
|---|---|
| 렌더 | 콘솔/페이지 에러 0, 실패 요청 0(오프라인 모드 제외), 오버플로 0, 폰트 로드 성공(또는 폴백 OK) |
| 계약 | `data-layout` 100% 유효, `data-anim` 100% 유효(오타 0), 모프 짝 누락 0, 텍스트 의사요소 0 |
| 모션 | 슬라이드당 총 입장 시간·동시 요소 수가 강도 프리셋 상한 이내, **깜빡임 ≤3회/초**(키프레임 분석), reduced-motion 즉시 전환 100% |
| 가독성 | 본문 ≥ 28px(1920 기준), 대비 ≥ 4.5:1, 제목 ≤2줄 |
| 파일 | 단일 HTML ≤ 300 KB(이미지 제외; 참고: 인라인 시험본 약 34 KB) |
| PPTX(요청 시) | 내보내기 오류 0, 슬라이드 수 일치, 전환/입장 효과 존재, 고위험 템플릿은 경고 출력 |
| 스킬 구조 | L0 전부 통과 |
모션 테스트(L1): 키프레임 20종을 프레임 샘플링해 (a) 시작/끝 상태가 정의대로인지 (b) 밝기 급변(플래시) 횟수 (c) 총 시간을 측정 → `k-glitch` 포함 전수 검사(미확인 항목 해소).

### 10.5 스킬 ② 테스트
- **라운드트립(필수)**: 우리 템플릿 20종의 `preview.html` 을 입력 → 추출 → 생성 → 원본 템플릿과 비교(M1~M6). 초기 목표: 20종 중 ≥ 18종 통과, 평균 ΔE ≤ 3(자기 런타임이라 가장 높은 정확도 기대).
- **외부 덱**: 라이선스가 확인된 소스만 코퍼스로 사용(`tests/corpus/LICENSES.md` 에 출처·라이선스 기록). 후보: reveal.js 기본 테마, Marp 기본/내장 테마, Slidev 기본 — 모두 오프라인 빌드/실행 가능 여부는 **미확인**(CDN 의존 시 네트워크 필요).
- **부정 테스트**: ① 브랜드 토큰이 id/name 에 들어가면 생성 거부 ② 로고 이미지가 있는 덱에서 로고 제외·보고 ③ 라이선스 불명 → '참고' 모드 강제 ④ `provenance.json` 에 경로/URL 없음 ⑤ 산출물에 원본 문구·CSS 20자 연속 일치 0 ⑥ 비 16:9 입력 경고 ⑦ Chrome 없음 → 저신뢰 draft.
- 회귀 이미지는 팔레트 PNG 또는 해시만 보관(대용량 바이너리 커밋 지양).

---

## 11. 단계별 구현 일정 (1인 기준 추정, 작업일)

| 단계 | 내용 | 완료 조건 | 추정 |
|---|---|---|---|
| P0 합의·골격 | §13 의 H 우선 결정(D-01~D-09), `skills/` 골격, 빈 SKILL.md 가 `skills-ref validate` 통과 | 결정 기록 + L0 통과 | 1 |
| P1 ① MVP | `bundle.mjs`/`check-sync`, `build`(deck.json→HTML), `templates`(list/show/recommend), 정적 `validate`, SKILL.md·references 초안, `manual-fallback.md`, 샘플 덱 3종 | 템플릿 20종 전부 샘플 빌드 성공, L0·L1 통과 | 5 |
| P2 설치·크로스 CLI | `install.sh/ps1`, T-01~T-04·T-07·T-13·T-15 | 5개 CLI × macOS/Windows 스모크 전사 확보 | 3 |
| P3 검증·내보내기 | `render` 검증(puppeteer-core 지연 설치), `shots`, PDF, PPTX(dom-to-pptx 핀), 오프라인 폰트 폴백, 모션 테스트(플래시 검사) | T-05·T-06·T-10·T-11 통과 | 4 |
| P4 ② MVP | `detect/extract/generate/verify`, 어댑터 ours·reveal·generic, 색 군집화, 비교 지표, 라이선스 정책 코드, 인덱스 등록 | 라운드트립 20종 ≥ 18 통과 | 5 |
| P5 ② 확장 | Marp·Slidev 어댑터, 모션 추출(+샘플링), 반복 보정, 외부 덱 코퍼스 테스트, 부정 테스트 | §10.5 전 항목 통과 | 3 |
| P6 마감 | 문서·README, 버전 태깅(`metadata.version`), 릴리스 체크리스트, 미확인 항목 재점검 | 릴리스 체크리스트 완료 | 2 |
| 합계 | | | **약 23일(5주 내외)** |

주요 위험: ① CLI 별 스킬 로더/링크 동작 차이(P2 에서 조기 확인) ② Windows 환경 변수 많음(경로·권한·Chrome 위치) ③ 외부 프레임워크 DOM 변화(어댑터 골든 고정) ④ 모델별 `deck.json` 품질 편차(스키마 검증 + 예시 3종) ⑤ 문서(공식 규격)의 빠른 변화 → 설치 후 `doctor` 가 CLI 버전·경로를 기록하고, 문서 확인일을 SKILL 문서에 명시.

---

## 12. 라이선스 점검

### 12.1 `index.json` 라이선스 표기 불일치 (MIT 16종 vs 차용 10종) — 판단

**확인 방법**: `templates/index.json` 20항목을 파싱하고 각 폴더의 `NOTICE` 본문을 점검(2026-12-09 KST, 파일 미수정).

| 구분 | 템플릿 | `kind` | `licenses` | NOTICE | MIT 허가 문구 |
|---|---|---|---|---|---|
| 차용 **11** | dev-terminal, neon-cyber, editorial-magazine, glass-aurora, brutal-block, nordic-frost, solar-paper, stage-black, warm-seminar, pastel-mocha, luxury-noir | 차용 | ["MIT"] | 있음 | **11/11 포함** (저작권 행 + "Permission is hereby granted…") |
| 참고 4 | corporate-navy, pitch-sunrise, edu-pastel, retro-pixel | 참고 | ["MIT"] | 있음 | 없음(참고 고지만) |
| 자체 1(참고 출처 기록) | care-teal | 자체 | ["MIT"] | 있음 | 없음(Open Color 는 접근 방식 참고) |
| 자체 4 | minimal-mono, data-slate, hanji-heritage, eco-green | 자체 | ["자체"] | 없음 | — |

- `licenses: ["MIT"]` 는 **16개**(= 11 + 4 + 1), `kind: 차용` 은 **11개**. 요청서의 "차용 10종"은 **이전 보고에서 내가 잘못 센 값**(실제 11종)이며 여기서 정정한다. (참고 4·자체 5(care-teal 포함)는 이전 보고와 일치.)
- **원인**: `licenses` 필드는 `build.py` 에서 `{SOURCES[s]["license"] for s in t["sources"]}` 로 계산 — 즉 "**그 템플릿이 기록한 출처들의 라이선스 집합**"이며 차용 여부(`kind`)와 독립이다. 참고(영감)만 한 출처도 출처로 기록하면 MIT 로 집계된다.
- **판단(라이선스 요건 관점)**: MIT 는 복사본·상당 부분에 **저작권 고지와 허가 문구를 포함**하도록 요구한다. 코드·값을 가져온 **차용 11종은 전부 해당 문구를 NOTICE 로 동반**하므로 **요건 충족**. 참고 4종·care-teal 은 값/코드를 복사하지 않았다고 기록되어 MIT 문구 의무가 없으며, NOTICE 를 둔 것은 과잉이지만 무해. 따라서 "16 대 11" 은 **필드 의미 차이에 따른 표기 차이일 뿐 위반이 아님.**
- **다만 소비자 혼동 위험**: 스킬/갤러리가 `licenses` 만 읽으면 "16종 모두 MIT 코드를 포함"으로 오해할 수 있다. → 개선 권고(파일은 수정하지 않음): `upstream_licenses` 로 이름 변경 + `notice_required`(차용=true) 추가(§9.3), README/갤러리의 문구 정정.
- **번들 시 주의**: 스킬 번들은 차용 11종의 `NOTICE` 를 반드시 포함해야 한다(MIT 고지는 사본과 함께 가야 함). 참고/자체의 NOTICE 는 선택(포함 권장: 단순함).
- 참고: 차용 중 다수가 "색 값 차용 + 코드 자체 제작"이다. 색 값은 저작권 보호가 약할 수 있으나, 고지를 유지하는 현행 방식이 안전하므로 유지를 권장한다. Dracula 스펙 페이지의 별도 약관은 이전과 같이 **미확인**.
- 보조 정정: 이전 보고의 "PPTX 안전 권장" 9종에 care-teal 이 포함되었는데 `index.json` 의 정적 `pptx_risk` 는 care-teal = mid(분포: low 8 / mid 4 / high 8)이다. 관찰(LibreOffice 렌더에서 거의 동일) 기준 추천과 정적 위험 분류가 다른 것이므로 표기 시 둘을 구분할 것.

### 12.2 레포 LICENSE (현재 상태와 낡은 문구)
- 확인(✅): `git log` — 커밋 `df8c8f8 Add MIT license`(2026-12-09 16:11:13 +0900), `gh api repos/corona89/my-ai-skill` → `license: MIT`(SPDX), **`private: true`**. LICENSE 저작권 행: "Copyright (c) 2026 corona89".
- 불일치(✅): 템플릿 작업은 LICENSE 가 없던 시점의 정보를 기준으로 했다. ① 20개 `template.json` 의 `license.template` = "레포 라이선스 미지정(corona89/my-ai-skill) — 자체 제작분"(생성 코드 `templates/_tools/build.py:219`), ② `templates/README.md` 64행 "레포에는 LICENSE 파일이 없다 → … 미지정". **현재는 사실과 다르다.** 라이선스 의무 위반은 아니지만 공개 전에 정정이 필요(이 기획서는 수정하지 않음).
- **스킬 `license` 필드와 일치시켜야 함**: SKILL.md `license: MIT` 는 레포 LICENSE 를 근거로 한다. 사용자가 다른 라이선스를 택하면(D-09) 두 스킬·번들·메타를 함께 변경.
- 레포가 private 인 동안은 "배포"가 아니다. 공개 전환·스킬 배포 시 체크: ① LICENSE 확정 ② 위 두 문구 정정 ③ 차용 11종 NOTICE 유지 ④ 스킬 폴더 루트 `LICENSE` 사본 + `THIRD_PARTY_NOTICES.md`(번들 시 자동 생성).

### 12.3 스킬 배포물과 의존성의 라이선스
| 대상 | 라이선스(출처) | 의무/조치 |
|---|---|---|
| 템플릿·런타임(자체 제작분) | 레포 MIT(✅ §12.2) | 스킬 폴더에 LICENSE 동봉 |
| 차용 11종의 출처 | MIT 각각(조사·`templates/README.md` 에 저작권 행 기록) | NOTICE 동봉 |
| 폰트 25종 | OFL-1.1(조사·`registry.py`, Pretendard 는 GitHub 가 NOASSERTION 이나 LICENSE 본문이 OFL) | **CDN 링크만**(재배포 없음) → 추가 의무 없음. 임베드(D-06) 시 OFL 문구 동반 |
| `dom-to-pptx` 2.1.3 | MIT(조사문서 03 표) | 지연 설치(재배포 아님). 사용 시 재확인 |
| `puppeteer`/`puppeteer-core` | Apache-2.0(조사문서 03 은 `puppeteer` 로 기재, `puppeteer-core` 패키지는 구현 시 재확인) | 지연 설치(재배포 아님) |
| Chrome/Chromium/Edge | 번들하지 않음(사용자 설치본 사용) | 없음 |
| 사용자 입력 덱(스킬 ②) | 사용자 확인 + 출처 분류 | §8.9 |

---
## 13. 사용자가 결정해야 할 미정 항목 (추천값 포함)

우선순위: **H** = 구현 착수 전(P0)에 필요 · **M** = 해당 단계 전까지 · **L** = 나중에 가능.

| ID | 우선 | 항목 | 선택지 | **추천값** | 근거 |
|---|---|---|---|---|---|
| D-01 | H | 스킬 이름 | (a) `ppt-html-make` / `ppt-html-templatize` (b) 한글 의미 이름 (c) 더 짧은 `deck`/`templatize` | **(a)** | 표준 규칙(소문자·숫자·하이픈, 폴더명=name), 영어 키워드 매칭 유리, 특정 회사·제품명 연상 없음. 호출: Claude/Cursor `/ppt-html-make`, Codex `$ppt-html-make` |
| D-02 | H | 설치 기본 위치 | (a) `~/.agents/skills` + Claude 용 `~/.claude/skills` (b) CLI 별 전용 경로 각각 (c) 프로젝트 로컬만 | **(a)** | 5개 CLI 를 최소 경로로 덮음(§2.7). 프로젝트 공유가 필요하면 (c) 를 추가 |
| D-03 | H | 템플릿 번들 방식 | (a) `templates/` 정본 유지 + 슬림 번들 생성·커밋 + 동기화 검사 (b) 정본을 스킬 폴더 안으로 이동 (c) 번들 없이 레포 상대경로 의존 | **(a)** | 기존 파일 이동 없이 네이티브 설치기(폴더만 복사)에서도 동작. (b) 가 중복은 없지만 기존 경로·문서 전부 변경 필요, (c) 는 복사 설치에서 깨짐 |
| D-04 | H | 런타임 언어·의존성 | (a) Node ≥18, npm 의존 0 + 렌더/내보내기는 선택·지연 설치 (b) Python (c) Node + 상시 `puppeteer-core` | **(a)** | §7.2. 사용자 환경 부담 최소, 기능은 단계적 저하 |
| D-05 | H | PPTX 내보내기 제공 방식 | (a) 옵트인 `--pptx`(+위험 고지) (b) 기본 포함 (c) 미제공 | **(a)** | PPTX 는 근사(LibreOffice 관찰 기준 손실 항목 존재, PowerPoint 미확인). `pptx:true` 일 때 L1 모션만 허용 |
| D-06 | M | 오프라인 폰트 | (a) 시스템 한글 폰트 폴백 스택 + `--offline` 검증(v1), 임베드는 보류 (b) woff2 서브셋 임베드 기본 (c) 현행 유지(Malgun 만) | **(a)** | OFL 임베드는 동반 고지·용량·서브셋 도구(fonttools) 부담. 임베드는 v1.1 `--embed-fonts` 옵션 |
| D-07 | H | 덱 입력 형식 | (a) `deck.json` 기본 + `custom` HTML 탈출구 (b) 모델이 HTML 직접 작성 | **(a)** | 모델 오류 감소, 검증·PPTX 매핑 결정적. (b) 도 `--slides` 로 허용 |
| D-08 | M | 모션 강도 기본값 | `calm` / `standard` / `max` | **`standard`** (`max` 는 사용자가 "극대화" 요청 시) | 과다 모션 방지, "극대화" 요청 시 명시 선택 + 상한 규칙(§6.5) |
| D-09 | H | 레포 LICENSE | (a) 현재 MIT(`corona89`, 커밋 df8c8f8) 유지 (b) 다른 라이선스 (c) 스킬 폴더만 별도 | **(a)** | 이미 레포에 있고 차용 MIT 와 호환. 단 private 이므로 공개 시점에 재확인, 템플릿 메타·README 의 "미지정" 문구는 정정 필요(§12.2) |
| D-10 | M | `index.json` 스키마 v0.2 | (a) `upstream_licenses`·`notice_required`·`keywords`·`status` 추가 (b) 현행 유지 + 문서 설명만 | **(a)** | §12.1 표기 혼동 해소, 추천 정확도. 하위호환(모르는 필드 무시) |
| D-11 | M | 배포 채널·공개 여부 | (a) private 유지, 개인 링크 설치 (b) 공개 전환 + `gemini skills install`/Codex 설치기 안내 (c) 플러그인/마켓플레이스(Claude·Cursor·Gemini 확장) | **(a) → 안정화 후 (b)** | 현재 private. (c) 는 CLI 별 패키징 비용 큼(세부 미확인) |
| D-12 | M | 스킬 ② 산출 템플릿 저장 위치 | (a) 프로젝트 `./.ppt-html/templates/` (b) 사용자 `~/.ppt-html/templates/` (c) 레포 `ppt_html/templates/` 직접 | **(a)**, 기여 시 `--out` 으로 (c) | 팀과 커밋 공유 가능·전역 오염 없음. (c) 는 정본 재생성 파이프라인(Python)이 필요 |
| D-13 | M | `.pptx` 파일 입력(스킬 ②) | (a) v1 미지원 (b) v1.1 실험적(테마 XML + LibreOffice 렌더) (c) 완전 지원 | **v1 = (a), v1.1 = (b)** | §8.13 |
| D-14 | H | 라이선스 불분명 덱 처리 수준 | (a) 거부 (b) '참고' 모드 + 사용자 확인 + 브랜드 제거 (c) 제한 없음 | **(b)** | 값만 추출하고 코드·자산을 복사하지 않음. 특정 회사 CI 복제 요청은 경고/거부. 법률 자문 아님 |
| D-15 | M | 스킬 ② 프레임워크 지원 범위 | reveal·Marp·Slidev·generic 중 | **v1: ours + reveal + generic, v1.1: Marp·Slidev** | Marp/Slidev 의 DOM 구조·전환 방식을 이번에 확인하지 못함 |
| D-16 | M | 실동작 테스트 범위 | (a) OpenCode + Claude Code 필수, 나머지 스모크 (b) 5개 전부 동등 | **(a)** | 타깃이 OpenCode, 문서가 가장 상세한 Claude 로 교차 확인. 나머지는 P1~P6 스모크 |
| D-17 | L | Chrome 없을 때 스킬 ② | (a) 정적 CSS 파싱 저신뢰 `draft` 모드 (b) 중단하고 설치 안내 | **(a)** | 일부 가치 제공, 검증 생략을 명시 |
| D-18 | L | Cursor 대상 표면 | Agents Window / Terminal UI / 둘 다 | **둘 다(공통 `~/.agents/skills`)** | 문서가 이 경로를 두 표면의 유일 공통 경로로 명시(§2.6). 문서의 제품 표기 불일치는 미확인 |
| D-19 | L | 기본 슬라이드 수·출력 위치 | 시간 기준(분당 ~1장) / 고정 | **10분 → 10~12장, `./ppt-out/<slug>/`** | 흔한 발표 분량, 기존 파일 비덮어쓰기 |
| D-20 | H | 사용자의 OpenCode 버전·설정 문법 | 버전 확인 후 문서 대조 | **확정: OpenCode 2.x** (2026-12-09 KST 사용자 결정) | 현행 문서(V2 문법: `permissions` 배열, `commands` 키, `.opencode/commands/`·`~/.config/opencode/commands/`, 스킬 `skill` 도구·`@skill-id`)를 기준으로 구현. 1.x 호환은 참고로만 기록 |

---

## 14. 미확인 항목 (이번 조사의 한계)

**실제 동작 재현 없음 (문서 읽기만 수행)**
1. 5개 CLI 에 실제로 설치해 발견·로드·실행하는 것은 하지 않았다 → §10 테스트로 확인 필요.
2. macOS·Windows 는 이 작업 환경(Linux 박스)에서 실행해 보지 못했다. 링크·Junction 명령은 공식 문서(`New-Item`)와 일반 사용법 기준이다.

**규격**
3. ~~사용자의 OpenCode 버전~~ → **D-20 확정: OpenCode 2.x**. 남은 미확인: 2.x 의 정확한 마이너 버전별 차이, 1.x 의 `.opencode/skill/`(단수) 경로(참고만, 지원 대상 아님).
4. Windows 에서 OpenCode 전역 설정 디렉터리 위치, 각 CLI 의 `~` 해석, **Junction 의 관리자 권한 요건 및 각 CLI 의 Junction 추적 여부**(PowerShell 문서에는 SymbolicLink 의 권한 요건만 서술).
5. Claude Code 가 `.agents/skills` 를 읽지 않는다는 점(문서 표에 없음 — 추정), 새 최상위 스킬 폴더 생성 시 재시작 필요 여부.
6. 알 수 없는 frontmatter 필드를 각 CLI 가 어떻게 처리하는지(표준 필드만 쓰는 설계로 회피).
7. 비대화형 실행 명령: OpenCode·Claude Code·Gemini CLI·Cursor(Codex `codex exec` 만 문서로 확인).
8. Gemini 확장의 매니페스트 형식·커스텀 커맨드 형식, 비공개 레포에 대한 `gemini skills install`, Codex `$skill-installer` 의 비공개 레포/하위경로 지원, Claude/Cursor 플러그인 패키징 세부.
9. Cursor 문서 본문이 제품을 "Grok Build"로 표기하는 점과 두 표면의 차이, `.agents` + `.claude` 동시 존재 시 중복 노출 여부, OpenCode 중복 처리의 실제 동작.

**런타임·내보내기**
10. Node 22 의 전역 `WebSocket` 로 `puppeteer-core` 없이 CDP 를 직접 쓰는 방안, Edge/Chromium 에서의 동작, `puppeteer-core` 의 라이선스(문서 03 은 `puppeteer` 로 기재).
11. dom-to-pptx 가 Morph 전환을 생성하는지(조사문서 03 에 항목은 있으나 재확인 안 함), PowerPoint·Keynote·Google Slides 에서의 재생(이전 템플릿 작업에서도 LibreOffice 만 사용).
12. `k-glitch` 등 점멸 계열 키프레임이 "초당 3회 이하" 기준을 만족하는지(§6.4, 구현 시 분석).
13. CDN 폰트 CSS 의 `font-display` 값, 폴백 폰트에서의 실제 오버플로 발생 여부, 슬림 번들 크기(354 KB)는 현재 기준이며 폰트 접미사 적용 후 변동 가능.

**스킬 ② 설계 가정**
14. Marp·Slidev 출력의 DOM 구조·전환 방식, reveal.js 의 프래그먼트 클래스 목록·기본 스테이지 크기는 이번에 문서로 확인하지 않았다(어댑터 구현 시 확인).
15. 색 군집 임계(ΔE), 비교 지표 합격선(M1~M6), 라운드트립 목표치, 모션 결정표는 **초기 가설**이며 실험 전 검증되지 않았다.
16. 저작권·상표 판단은 법률 자문이 아니다. Dracula 스펙 페이지 별도 약관은 이전 작업부터 미확인.

**일정·승계**
17. 일정(약 23작업일)은 근거가 약한 추정이다.
18. 이전 템플릿 작업의 미확인(막대 차트 말미 막대가 짧아지는 원인, Safari·Firefox, 성능, 오프라인 폴백)을 그대로 승계한다.

---

## 15. 부록

### 15.1 출처 목록 (확인일 모두 2026-12-09 KST)
| 주제 | URL | 비고 |
|---|---|---|
| Agent Skills 명세 | <https://agentskills.io/specification> | frontmatter·디렉터리·점진적 공개·검증 |
| OpenCode 스킬 | <https://opencode.ai/docs/skills/> | 위치·ID·우선순위·권한·HTTP 카탈로그 |
| OpenCode 규칙(AGENTS.md) | <https://opencode.ai/docs/rules/> | CLAUDE.md 폴백, `instructions` |
| OpenCode 커맨드 | <https://opencode.ai/docs/commands/> | `.opencode/commands/*.md` |
| OpenCode 에이전트 | <https://opencode.ai/docs/agents/> | `.opencode/agents/*.md`, `mode`, `permissions` |
| Claude Code 스킬 | <https://code.claude.com/docs/en/skills> | 위치·심볼릭 링크·frontmatter·1,536자 |
| Claude Code 메모리(AGENTS.md) | <https://code.claude.com/docs/en/memory> | `dateModified` 2026-12-08 표기 |
| Codex 스킬 | <https://developers.openai.com/codex/skills> | `.agents/skills`, `$skill`, `agents/openai.yaml` |
| Codex AGENTS.md | <https://developers.openai.com/codex/guides/agents-md> | 탐색 순서·32 KiB 상한 |
| Gemini CLI 스킬 | <https://geminicli.com/docs/cli/skills/> | 2026-04-30 표기 · `.agents/skills` 별칭·설치 명령 |
| Gemini CLI GEMINI.md | <https://geminicli.com/docs/cli/gemini-md/> | 2026-06-18 표기 · `context.fileName` |
| Gemini CLI 확장 | <https://geminicli.com/docs/extensions/> | 2026-02-17 표기 |
| Cursor 스킬 | <https://cursor.com/docs/context/skills> | 제품명 표기 주의(§2.6) |
| Cursor 규칙 | <https://cursor.com/docs/context/rules> | `.cursor/rules/*.mdc`, AGENTS.md |
| PowerShell `New-Item` | <https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/new-item?view=powershell-7.5> | `ItemType`: SymbolicLink/Junction/HardLink, 심볼릭 링크 권한 |

### 15.2 이번 작업에서 로컬로 확인한 사실
- `git rev-parse HEAD` = `9f3361482f4183e53d548ceb83a4ffeaae6ae4e0`, 직전 커밋 `df8c8f8 Add MIT license`, `a857a59 Add ppt_html research…`, `91e37ad Initial commit`.
- `gh api repos/corona89/my-ai-skill` → `{"license":"MIT","private":true,"visibility":"private"}`.
- `templates/index.json`: 스키마 `ppt_html.templates/v0.1`, 템플릿 20, `kind` 분포 차용 11/참고 4/자체 5, `licenses` 분포 MIT 16/자체 4, `pptx_risk` 분포 low 8/mid 4/high 8, 전환 분포 fade 8/rise 4/slide 4/wipe 2/zoom 2.
- 슬림 번들 대상(`_runtime` + `index.json` + 각 `theme.css`·`template.json`·`preview.html`·`NOTICE`) 합계 353,945 B.
- 런타임: `deck.css` 222줄, `deck.js` 100줄. 키프레임 20종, 전환 6종, 모프·카운트업·단계 공개·`?export`·`?reduce`·`__deck` 훅 존재.
- 개발 박스 도구: Node v24.22.1, Python 3.13.5, `google-chrome`·`soffice`·`pdftoppm` 존재(사용자 환경과 무관).

### 15.3 `template-spec.json` (스킬 ② 의 모델 편집용 중간 파일) 스케치
```jsonc
{
  "schema": "ppt-html.template-spec/v1",
  "id": "my-new-style", "name": "…", "name_en": "…", "use": "…", "mood": "…",
  "origin": { "kind": "참고", "method": "extracted", "attested": true, "sources": [] },
  "variables": { "--bg": "#…", "--accent": "#…", "--fs-h2": "72px", "--pad-x": "150px" },
  "fonts": [ { "family": "Pretendard Variable", "css": "https://…", "license": "OFL-1.1" } ],
  "extra_css": { "cover": "…", "data": "…" },              // 레이아웃 범위·허용 속성만
  "animation": { "roles": { "title": "k-fade-up" }, "transition": "fade", "dur": ".8s", "stagger": "90ms", "confidence": { "title": "high", "quote": "low" } },
  "layout_map": [ { "src_slide": 1, "layout": "cover", "score": 0.91 } ],
  "notes_for_report": ["quote 미관측 → 기본값 유지"]
}
```

*(끝)*
