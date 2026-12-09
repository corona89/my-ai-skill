#!/usr/bin/env bash
# OpenCode 2.x 스킬 인식 점검(LLM 호출 없음): 임시 HOME 에 설치 → 로컬 서버(opencode serve) API 로 skill/command/agent 목록 조회 → 서버 종료.
# 사용: OPENCODE_BIN=/path/to/opencode bash ppt_html/tools/cli-skill-probe.sh [link|copy]
# 준비(무료): npm install --prefix <dir> @opencode/cli   → <dir>/node_modules/.bin/opencode
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"; MODE="${1:-link}"
OC="${OPENCODE_BIN:-$(command -v opencode || true)}"; [ -x "$OC" ] || { echo "opencode 실행 파일 없음(OPENCODE_BIN 지정)"; exit 2; }
H="$(mktemp -d)"; P=$(( 47000 + RANDOM % 1000 )); PROJ="$(mktemp -d)"
export OPENCODE_PASSWORD="probe-$RANDOM$RANDOM"   # 이 로컬 서버 전용 임시값(출력하지 않음)
HOME="$H" bash "$HERE/install/install.sh" --mode "$MODE" --opencode-agent >/dev/null
echo "opencode $("$OC" --version 2>&1 | tail -1) · 설치 mode=$MODE · HOME=<임시>"
( cd "$PROJ" && HOME="$H" "$OC" serve --hostname 127.0.0.1 --port "$P" >/dev/null 2>&1 & echo $! > "$H/.serve.pid" )
cleanup() { kill "$(cat "$H/.serve.pid")" 2>/dev/null || true; sleep 1; pkill -f -- "--port $P" 2>/dev/null || true; }
trap cleanup EXIT
q() { for i in $(seq 1 15); do out="$(cd "$PROJ" && HOME="$H" "$OC" api --server "http://127.0.0.1:$P" GET "$1" 2>/dev/null || true)"
  if node -e 'const j=JSON.parse(process.argv[1]);process.exit((j.data||[]).length>2?0:1)' "$out" 2>/dev/null; then echo "$out"; return; fi; sleep 1; done; echo '{"data":[]}'; }
node -e '
const [sk, cmd, ag, home] = process.argv.slice(1).map((v, i) => i < 3 ? JSON.parse(v).data : v);
const ids = sk.map(s => s.id); const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
console.log("skills  :", sk.map(s => `${s.id} ← ${String(s.path).replace(home, "~")}`).join("\n          "));
console.log("중복 ID :", dup.length ? dup.join(", ") : "없음 (T-07: ~/.agents 와 ~/.claude 에 같은 스킬이 있어도 한 번만 노출)");
console.log("commands:", cmd.map(c => c.name || c.id).join(", "));
console.log("agents  :", ag.map(a => `${a.id || a.name}(${a.mode})`).join(", "));
const ok = ["ppt-html-make", "ppt-html-templatize"].every(i => ids.includes(i)); console.log(ok ? "결과: OK" : "결과: 스킬 미인식"); process.exit(ok ? 0 : 1);
' "$(q /api/skill)" "$(q /api/command)" "$(q /api/agent)" "$H"
