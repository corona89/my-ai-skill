#!/usr/bin/env bash
# ppt-html 스킬 설치 (macOS / Linux / WSL / Git Bash). 기획서 §4, D-02.
# 정본 1벌 = ~/.agents/skills/<name> (OpenCode 2.x · Codex · Gemini CLI · Cursor), Claude Code 용 ~/.claude/skills/<name> 링크 추가.
# 링크는 레포의 ppt_html/skills/<name> 을 직접 가리킨다(링크의 링크 아님). 비밀값·네트워크 접근 없음.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILLS_SRC="$(cd "$HERE/../skills" && pwd)"
TARGETS="agents,claude"; SCOPE="user"; MODE="link"; SKILLS="all"; DRY=0; UNINSTALL=0; FORCE=0; AGENTS_MD=0
OC_CMD=1; OC_AGENT=0; PROJECT_DIR="$PWD"; HOME_DIR="${HOME}"

usage() { cat <<'U'
사용: install.sh [옵션]
  --target LIST     agents,claude(기본) | opencode | codex | gemini | cursor | all  (쉼표로 여러 개)
  --scope S         user(기본, 홈 디렉터리) | project(--project-dir, 기본 현재 폴더)
  --mode M          link(기본) | copy
  --skills LIST     make,templatize | all(기본, 레포에 있는 스킬만)
  --project-dir D   project 범위 설치 위치
  --no-opencode-command   OpenCode 2.x /ppt 커맨드(commands/ppt.md)를 설치하지 않음
  --opencode-agent  OpenCode 2.x 리뷰 서브에이전트(agents/ppt-reviewer.md)도 설치
  --agents-md       AGENTS.md 스니펫을 (project-dir)/AGENTS.md 에 추가(기본은 출력만)
  --dry-run         실제로 바꾸지 않고 할 일만 출력
  --uninstall       우리가 만든 링크/복사본/커맨드만 제거
  --force           남이 만든 같은 이름 폴더를 <이름>.bak-<시각> 으로 옮기고 설치(삭제하지 않음)
U
}
while [ $# -gt 0 ]; do
  case "$1" in
    --target) TARGETS="$2"; shift 2;; --target=*) TARGETS="${1#*=}"; shift;;
    --scope) SCOPE="$2"; shift 2;; --scope=*) SCOPE="${1#*=}"; shift;;
    --mode) MODE="$2"; shift 2;; --mode=*) MODE="${1#*=}"; shift;;
    --skills) SKILLS="$2"; shift 2;; --skills=*) SKILLS="${1#*=}"; shift;;
    --project-dir) PROJECT_DIR="$2"; shift 2;; --project-dir=*) PROJECT_DIR="${1#*=}"; shift;;
    --no-opencode-command) OC_CMD=0; shift;; --opencode-agent) OC_AGENT=1; shift;;
    --agents-md) AGENTS_MD=1; shift;; --dry-run) DRY=1; shift;; --uninstall) UNINSTALL=1; shift;; --force) FORCE=1; shift;;
    -h|--help) usage; exit 0;;
    *) echo "알 수 없는 옵션: $1" >&2; usage; exit 3;;
  esac
done
case "$SCOPE" in user|project) ;; *) echo "--scope 는 user|project" >&2; exit 3;; esac
case "$MODE" in link|copy) ;; *) echo "--mode 는 link|copy" >&2; exit 3;; esac

run() { if [ $DRY -eq 1 ]; then echo "[dry-run] $*"; else "$@"; fi; }
note() { echo "  $*"; }
realp() { (cd "$1" 2>/dev/null && pwd -P) || echo ""; }

# 스킬 목록
names=()
IFS=',' read -r -a want <<< "$SKILLS"
for w in "${want[@]}"; do
  case "$w" in
    all) for d in "$SKILLS_SRC"/*/; do n="$(basename "$d")"; [ -f "$d/SKILL.md" ] && names+=("$n"); done;;
    make|ppt-html-make) names+=("ppt-html-make");; templatize|ppt-html-templatize) names+=("ppt-html-templatize");;
    *) echo "알 수 없는 스킬: $w" >&2; exit 3;;
  esac
done

# 대상 기본 디렉터리
base_of() {
  local t="$1" root
  if [ "$SCOPE" = "user" ]; then root="$HOME_DIR"; else root="$PROJECT_DIR"; fi
  case "$t" in
    agents|codex) echo "$root/.agents/skills";;
    claude) echo "$root/.claude/skills";;
    opencode) if [ "$SCOPE" = "user" ]; then echo "$root/.config/opencode/skills"; else echo "$root/.opencode/skills"; fi;;
    gemini) echo "$root/.gemini/skills";;
    cursor) echo "$root/.cursor/skills";;
    *) echo "알 수 없는 대상: $t" >&2; exit 3;;
  esac
}
[ "$TARGETS" = "all" ] && TARGETS="agents,claude,opencode,codex,gemini,cursor"
IFS=',' read -r -a tlist <<< "$TARGETS"
bases=()
for t in "${tlist[@]}"; do b="$(base_of "$t")"; dup=0; for x in "${bases[@]:-}"; do [ "$x" = "$b" ] && dup=1; done; [ $dup -eq 0 ] && bases+=("$b"); done
if [ "$SCOPE" = "user" ]; then OC_DIR="$HOME_DIR/.config/opencode"; else OC_DIR="$PROJECT_DIR/.opencode"; fi

is_ours_dir() { [ -f "$1/.installed-by" ] && grep -q "ppt-html" "$1/.installed-by"; }
is_our_link() { [ -L "$1" ] && [ "$(realp "$1")" = "$(realp "$2")" ]; }
backup() { local p="$1" b; b="$p.bak-$(date +%Y%m%d-%H%M%S)"; note "기존 항목을 백업으로 이동: $b"; run mv "$p" "$b"; }

install_one() {
  local src="$1" dst="$2" n; n="$(basename "$src")"
  if [ -L "$dst" ]; then
    if is_our_link "$dst" "$src" && [ "$MODE" = "link" ]; then note "이미 설치됨(링크): $dst"; return; fi
    if is_our_link "$dst" "$src" || [ $FORCE -eq 1 ] || [ ! -e "$dst" ]; then run rm "$dst"   # 링크 자체만 제거
    else echo "  ! 다른 곳을 가리키는 링크가 있어 건너뜀: $dst → $(readlink "$dst") (--force 로 교체)"; return; fi
  elif [ -d "$dst" ]; then
    if is_ours_dir "$dst"; then run rm -rf "$dst"
    elif [ $FORCE -eq 1 ]; then backup "$dst"
    else echo "  ! 우리가 만들지 않은 폴더가 있어 건너뜀: $dst (--force 면 .bak 으로 옮기고 설치)"; return; fi
  elif [ -e "$dst" ]; then echo "  ! 같은 이름의 파일이 있어 건너뜀: $dst"; return; fi
  run mkdir -p "$(dirname "$dst")"
  if [ "$MODE" = "link" ]; then run ln -s "$src" "$dst"; note "링크: $dst → $src"
  else
    run cp -R "$src" "$dst"
    local ver; ver="$(grep -m1 -E '^\s+version:' "$src/SKILL.md" | sed -E 's/.*"([^"]+)".*/\1/' || true)"
    if [ $DRY -eq 0 ]; then printf 'ppt-html installer\nskill=%s\nversion=%s\nsource=%s\ninstalled=%s\n' "$n" "${ver:-?}" "$src" "$(date '+%Y-%m-%d %H:%M:%S %z')" > "$dst/.installed-by"; fi
    note "복사: $dst (버전 ${ver:-?})"
  fi
}
uninstall_one() {
  local src="$1" dst="$2"
  if is_our_link "$dst" "$src"; then run rm "$dst"; note "링크 제거: $dst"
  elif [ -L "$dst" ] && [ ! -e "$dst" ]; then run rm "$dst"; note "깨진 링크 제거: $dst"
  elif [ -d "$dst" ] && [ ! -L "$dst" ] && is_ours_dir "$dst"; then run rm -rf "$dst"; note "복사본 제거: $dst"
  elif [ -e "$dst" ]; then echo "  ! 우리가 설치한 것이 아니라 그대로 둠: $dst"; fi
}
file_ours() { [ -f "$1" ] && grep -q "installed-by: ppt-html-make" "$1"; }
place_file() {   # OpenCode 커맨드/에이전트 파일(복사 + 마커)
  local src="$1" dst="$2"
  if [ $UNINSTALL -eq 1 ]; then if file_ours "$dst"; then run rm "$dst"; note "제거: $dst"; fi; return; fi
  if [ -e "$dst" ] && ! file_ours "$dst"; then
    if [ $FORCE -eq 1 ]; then backup "$dst"; else echo "  ! 다른 $(basename "$dst") 가 있어 건너뜀: $dst"; return; fi
  fi
  run mkdir -p "$(dirname "$dst")"; run cp "$src" "$dst"; note "OpenCode 2.x 파일: $dst"
}

echo "ppt-html 스킬 $( [ $UNINSTALL -eq 1 ] && echo 제거 || echo 설치 ) — scope=$SCOPE mode=$MODE skills=${names[*]:-없음}"
[ ${#names[@]} -eq 0 ] && { echo "설치할 스킬이 없습니다"; exit 3; }
for b in "${bases[@]}"; do
  echo "• $b"
  for n in "${names[@]}"; do
    [ -f "$SKILLS_SRC/$n/SKILL.md" ] || { note "레포에 아직 없음: $n (건너뜀)"; continue; }
    if [ $UNINSTALL -eq 1 ]; then uninstall_one "$SKILLS_SRC/$n" "$b/$n"; else install_one "$SKILLS_SRC/$n" "$b/$n"; fi
  done
done
if [ $OC_CMD -eq 1 ]; then echo "• OpenCode 2.x 커맨드 /ppt"; place_file "$HERE/opencode/commands/ppt.md" "$OC_DIR/commands/ppt.md"
  case " ${names[*]} " in *" ppt-html-templatize "*) echo "• OpenCode 2.x 커맨드 /ppt-template"; place_file "$HERE/opencode/commands/ppt-template.md" "$OC_DIR/commands/ppt-template.md";; esac; fi
if [ $OC_AGENT -eq 1 ]; then echo "• OpenCode 2.x 서브에이전트 ppt-reviewer"; place_file "$HERE/opencode/agents/ppt-reviewer.md" "$OC_DIR/agents/ppt-reviewer.md"; fi

if [ $UNINSTALL -eq 0 ]; then
  if [ $AGENTS_MD -eq 1 ]; then
    f="$PROJECT_DIR/AGENTS.md"
    if [ -f "$f" ] && grep -q "ppt-html-make" "$f"; then note "AGENTS.md 에 이미 스니펫 있음: $f"
    else echo "• AGENTS.md 스니펫 추가: $f"; if [ $DRY -eq 0 ]; then { [ -f "$f" ] && echo; cat "$HERE/AGENTS.snippet.md"; } >> "$f"; fi; fi
  fi
  cat <<EOM

확인 방법(재시작이 필요할 수 있음):
  - OpenCode 2.x : 새 세션에서 "@ppt-html-make" 또는 "/ppt 분기 실적 보고" (ID 는 폴더명 ppt-html-make)
  - Claude Code  : /ppt-html-make  (또는 /skills 목록)
  - Codex CLI    : \$ppt-html-make   · Gemini CLI: /skills list · Cursor: 채팅에서 /ppt-html-make
  - 스크립트     : node "$SKILLS_SRC/ppt-html-make/scripts/ppt-html.mjs" doctor
  - 템플릿 추출  : OpenCode "@ppt-html-templatize" 또는 "/ppt-template <덱.html>" · Claude Code /ppt-html-templatize
                   node "$SKILLS_SRC/ppt-html-templatize/scripts/templatize.mjs" doctor
주의: OpenCode·Cursor 는 ~/.agents/skills 와 ~/.claude/skills 를 모두 읽습니다. 링크 설치면 둘 다 같은 폴더라 내용 차이는 없고,
      OpenCode 는 같은 ID 를 나중 소스(.agents)로 대체합니다. AGENTS.md 스니펫은 $HERE/AGENTS.snippet.md (--agents-md 로 추가).
EOM
fi
