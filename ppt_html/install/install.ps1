<#
.SYNOPSIS
  ppt-html 스킬 설치 (Windows PowerShell 5.1 / PowerShell 7+). 기획서 §4.3, D-02.
.DESCRIPTION
  정본 1벌 = %USERPROFILE%\.agents\skills\<name> (OpenCode 2.x · Codex · Gemini CLI · Cursor),
  Claude Code 용 %USERPROFILE%\.claude\skills\<name> 추가. 기본은 Junction(관리자 권한 불필요로 알려짐) → 실패하면 복사로 폴백.
  macOS/Linux 의 pwsh 에서는 심볼릭 링크 → 실패 시 복사. 비밀값·네트워크 접근 없음.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\ppt_html\install\install.ps1
  .\install.ps1 -Target agents,claude,opencode -Mode copy
  .\install.ps1 -Uninstall
#>
[CmdletBinding()]
param(
  [string[]]$Target = @('agents', 'claude'),          # agents | claude | opencode | codex | gemini | cursor | all
  [ValidateSet('user', 'project')][string]$Scope = 'user',
  [ValidateSet('auto', 'junction', 'symlink', 'copy')][string]$Mode = 'auto',
  [string[]]$Skills = @('all'),                       # make | templatize | all
  [string]$ProjectDir = (Get-Location).Path,
  [switch]$NoOpenCodeCommand,
  [switch]$OpenCodeAgent,
  [switch]$AgentsMd,
  [switch]$DryRun,
  [switch]$Uninstall,
  [switch]$Force
)
$ErrorActionPreference = 'Stop'
$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
$SkillsSrc = (Resolve-Path (Join-Path $Here '..\skills')).Path
$HomeDir = if ($env:PPT_HTML_INSTALL_HOME) { $env:PPT_HTML_INSTALL_HOME } else { $HOME }
$OnWindows = ($PSVersionTable.PSVersion.Major -le 5) -or $IsWindows
$Target = @($Target | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$Skills = @($Skills | ForEach-Object { $_ -split ',' } | Where-Object { $_ })

function Do-It([string]$What, [scriptblock]$Action) { if ($DryRun) { Write-Host "[dry-run] $What" } else { & $Action } }
function Note([string]$m) { Write-Host "  $m" }
function Get-LinkInfo([string]$p) {
  $i = Get-Item -LiteralPath $p -Force -ErrorAction SilentlyContinue
  if (-not $i) { return $null }
  $t = $i.Target; if ($t -is [array]) { $t = $t[0] }
  [pscustomobject]@{ Item = $i; IsLink = [bool]$i.LinkType; LinkType = $i.LinkType; Target = $t }
}
function Same-Path([string]$a, [string]$b) {
  if (-not $a -or -not $b) { return $false }
  try { $ra = [IO.Path]::GetFullPath($a).TrimEnd('\', '/'); $rb = [IO.Path]::GetFullPath($b).TrimEnd('\', '/') } catch { return $false }
  if ($OnWindows) { return $ra -ieq $rb } else { return $ra -ceq $rb }
}
function Remove-Link([string]$p) { Do-It "링크 제거 $p" { [IO.Directory]::Delete($p, $false) } }   # 링크만 삭제(대상 내용은 그대로)
function Is-OursDir([string]$p) { $m = Join-Path $p '.installed-by'; (Test-Path -LiteralPath $m) -and ((Get-Content -LiteralPath $m -Raw) -match 'ppt-html') }
function Backup([string]$p) { $b = "$p.bak-" + (Get-Date -Format 'yyyyMMdd-HHmmss'); Note "기존 항목을 백업으로 이동: $b"; Do-It "move $p $b" { Move-Item -LiteralPath $p -Destination $b } }

# 스킬 목록
$names = @()
foreach ($w in $Skills) {
  switch ($w) {
    'all' { $names += Get-ChildItem -LiteralPath $SkillsSrc -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'SKILL.md') } | ForEach-Object { $_.Name } }
    { $_ -in 'make', 'ppt-html-make' } { $names += 'ppt-html-make' }
    { $_ -in 'templatize', 'ppt-html-templatize' } { $names += 'ppt-html-templatize' }
    default { throw "알 수 없는 스킬: $w" }
  }
}
$names = @($names | Select-Object -Unique)
if (-not $names.Count) { Write-Host '설치할 스킬이 없습니다'; exit 3 }

$root = if ($Scope -eq 'user') { $HomeDir } else { $ProjectDir }
if ($Target -contains 'all') { $Target = @('agents', 'claude', 'opencode', 'codex', 'gemini', 'cursor') }
$bases = @()
foreach ($t in $Target) {
  $b = switch ($t) {
    { $_ -in 'agents', 'codex' } { Join-Path $root '.agents\skills' }
    'claude' { Join-Path $root '.claude\skills' }
    'opencode' { if ($Scope -eq 'user') { Join-Path $root '.config\opencode\skills' } else { Join-Path $root '.opencode\skills' } }
    'gemini' { Join-Path $root '.gemini\skills' }
    'cursor' { Join-Path $root '.cursor\skills' }
    default { throw "알 수 없는 대상: $t" }
  }
  if ($OnWindows -eq $false) { $b = $b -replace '\\', '/' }
  if ($bases -notcontains $b) { $bases += $b }
}
# OpenCode 2.x: 전역 설정 디렉터리는 ~/.config/opencode (Windows 에서도 %USERPROFILE%\.config\opencode — 실기기 확인 필요)
$OcDir = if ($Scope -eq 'user') { Join-Path $HomeDir '.config\opencode' } else { Join-Path $ProjectDir '.opencode' }
if ($OnWindows -eq $false) { $OcDir = $OcDir -replace '\\', '/' }

function Install-One([string]$src, [string]$dst) {
  $li = Get-LinkInfo $dst
  if ($li) {
    if ($li.IsLink) {
      if ((Same-Path $li.Target $src) -and $Mode -ne 'copy') { Note "이미 설치됨($($li.LinkType)): $dst"; return }
      if ((Same-Path $li.Target $src) -or $Force -or -not (Test-Path -LiteralPath $dst)) { Remove-Link $dst }
      else { Write-Warning "다른 곳을 가리키는 링크가 있어 건너뜀: $dst -> $($li.Target) (-Force 로 교체)"; return }
    } elseif ($li.Item.PSIsContainer) {
      if (Is-OursDir $dst) { Do-It "기존 복사본 갱신 $dst" { Remove-Item -LiteralPath $dst -Recurse -Force } }
      elseif ($Force) { Backup $dst }
      else { Write-Warning "우리가 만들지 않은 폴더가 있어 건너뜀: $dst (-Force 면 .bak 으로 옮기고 설치)"; return }
    } else { Write-Warning "같은 이름의 파일이 있어 건너뜀: $dst"; return }
  }
  $parent = Split-Path -Parent $dst
  Do-It "mkdir $parent" { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
  $kind = if ($Mode -eq 'auto') { if ($OnWindows) { 'junction' } else { 'symlink' } } else { $Mode }
  if ($kind -ne 'copy') {
    $itemType = if ($kind -eq 'junction') { 'Junction' } else { 'SymbolicLink' }
    try {
      Do-It "New-Item -ItemType $itemType $dst -> $src" {
        New-Item -ItemType $itemType -Path $dst -Target $src -ErrorAction Stop | Out-Null
        # 일부 환경(비 Windows 의 Junction 등)은 오류 없이 아무것도 만들지 않으므로 결과를 확인한다
        if (-not (Test-Path -LiteralPath (Join-Path $dst 'SKILL.md'))) { throw "$itemType 이 만들어지지 않았거나 대상을 읽을 수 없음" }
      }
      Note "$itemType : $dst -> $src"; return
    } catch {
      Note "$itemType 생성 실패($($_.Exception.Message.Split([Environment]::NewLine)[0])) -> 복사로 폴백"
      if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Recurse -Force -ErrorAction SilentlyContinue }
    }
  }
  Do-It "Copy-Item $src $dst" {
    Copy-Item -LiteralPath $src -Destination $dst -Recurse -Force
    $ver = (Select-String -LiteralPath (Join-Path $src 'SKILL.md') -Pattern '^\s+version:\s*"([^"]+)"' | Select-Object -First 1).Matches.Groups[1].Value
    "ppt-html installer`nskill=$(Split-Path -Leaf $src)`nversion=$ver`nsource=$src`ninstalled=$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')" | Set-Content -LiteralPath (Join-Path $dst '.installed-by') -Encoding UTF8
  }
  Note "복사: $dst"
}
function Uninstall-One([string]$src, [string]$dst) {
  $li = Get-LinkInfo $dst; if (-not $li) { return }
  if ($li.IsLink -and ((Same-Path $li.Target $src) -or -not (Test-Path -LiteralPath $dst))) { Remove-Link $dst; Note "링크 제거: $dst" }
  elseif (-not $li.IsLink -and $li.Item.PSIsContainer -and (Is-OursDir $dst)) { Do-It "복사본 제거 $dst" { Remove-Item -LiteralPath $dst -Recurse -Force }; Note "복사본 제거: $dst" }
  else { Write-Warning "우리가 설치한 것이 아니라 그대로 둠: $dst" }
}
function File-Ours([string]$p) { (Test-Path -LiteralPath $p) -and ((Get-Content -LiteralPath $p -Raw) -match 'installed-by: ppt-html-make') }
function Place-File([string]$src, [string]$dst) {
  if ($Uninstall) { if (File-Ours $dst) { Do-It "remove $dst" { Remove-Item -LiteralPath $dst -Force }; Note "제거: $dst" }; return }
  if ((Test-Path -LiteralPath $dst) -and -not (File-Ours $dst)) { if ($Force) { Backup $dst } else { Write-Warning "다른 파일이 있어 건너뜀: $dst"; return } }
  Do-It "copy $src $dst" { New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null; Copy-Item -LiteralPath $src -Destination $dst -Force }
  Note "OpenCode 2.x 파일: $dst"
}

Write-Host ("ppt-html 스킬 " + $(if ($Uninstall) { '제거' } else { '설치' }) + " — scope=$Scope mode=$Mode skills=$($names -join ',')")
foreach ($b in $bases) {
  Write-Host "• $b"
  foreach ($n in $names) {
    $src = Join-Path $SkillsSrc $n
    if (-not (Test-Path (Join-Path $src 'SKILL.md'))) { Note "레포에 아직 없음: $n (건너뜀)"; continue }
    $dst = Join-Path $b $n
    if ($Uninstall) { Uninstall-One $src $dst } else { Install-One $src $dst }
  }
}
if (-not $NoOpenCodeCommand) { Write-Host '• OpenCode 2.x 커맨드 /ppt'; Place-File (Join-Path $Here 'opencode/commands/ppt.md') (Join-Path $OcDir 'commands/ppt.md')
  if ($names -contains 'ppt-html-templatize') { Write-Host '• OpenCode 2.x 커맨드 /ppt-template'; Place-File (Join-Path $Here 'opencode/commands/ppt-template.md') (Join-Path $OcDir 'commands/ppt-template.md') } }
if ($OpenCodeAgent) { Write-Host '• OpenCode 2.x 서브에이전트 ppt-reviewer'; Place-File (Join-Path $Here 'opencode/agents/ppt-reviewer.md') (Join-Path $OcDir 'agents/ppt-reviewer.md') }

if (-not $Uninstall) {
  if ($AgentsMd) {
    $f = Join-Path $ProjectDir 'AGENTS.md'
    if ((Test-Path $f) -and ((Get-Content $f -Raw) -match 'ppt-html-make')) { Note "AGENTS.md 에 이미 스니펫 있음: $f" }
    else { Write-Host "• AGENTS.md 스니펫 추가: $f"; Do-It "append $f" { Add-Content -LiteralPath $f -Value ("`n" + (Get-Content (Join-Path $Here 'AGENTS.snippet.md') -Raw)) -Encoding UTF8 } }
  }
  Write-Host @"

확인 방법(재시작이 필요할 수 있음):
  - OpenCode 2.x : 새 세션에서 "@ppt-html-make" 또는 "/ppt 분기 실적 보고"
  - Claude Code  : /ppt-html-make
  - Codex CLI    : `$ppt-html-make  · Gemini CLI: /skills list · Cursor: /ppt-html-make
  - 스크립트     : node "$SkillsSrc\ppt-html-make\scripts\ppt-html.mjs" doctor
  - 템플릿 추출  : OpenCode "@ppt-html-templatize" / "/ppt-template <덱.html>" · Claude Code /ppt-html-templatize
설치 결과 보기 : Get-ChildItem "$HomeDir\.agents\skills" | Format-Table Name, LinkType, Target
"@
}
