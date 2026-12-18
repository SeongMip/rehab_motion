<#
  rehab_motion herdr(hc) 자동화 시작 스크립트 (Windows PowerShell)

  구조 (hc 터미널, herdr 앱의 Agents 목록에 보임):
    rehab-<a|b>-sup     감독 Claude. 코드를 고치지 않고, 작업자를 띄워 지시·확인·보고한다
    rehab-<a|b>-worker  작업자 Claude. 감독이 'hc run'으로 띄우며, 감독의 자식이라 상태가 감독에게 자동 전달된다
    rehab-<a|b>-inbox   GitHub 확인기. Duet 지시, 내 PR 검사 실패·변경 요청, 상대 PR, main 갱신을 감독에게 넘긴다

  사용 (herdr 앱에서 rehab_motion Space의 터미널, 저장소 루트):
    .\tools\herdr\start-team.ps1 -Role A
    .\tools\herdr\start-team.ps1 -Role B -GitHubUser <B의 GitHub 아이디>

  필요: hc(herdr 앱), claude, git, 저장소 루트의 .claude\settings.local.json
#>
param(
  [ValidateSet('A', 'B')][string]$Role = 'A',
  [string]$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path,
  [string]$GitHubUser = '',
  [int]$PollMinutes = 10,
  [switch]$NoInbox
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$r = $Role.ToLower()
$Sup = "rehab-$r-sup"
$Worker = "rehab-$r-worker"
$Inbox = "rehab-$r-inbox"
if (-not $GitHubUser -and $Role -eq 'A') { $GitHubUser = 'SeongMip' }

foreach ($c in 'hc', 'claude', 'git') {
  if (-not (Get-Command $c -ErrorAction SilentlyContinue)) { throw "$c 명령을 찾을 수 없습니다." }
}
if (-not (Test-Path (Join-Path $Repo 'CLAUDE.md'))) { throw "저장소 루트를 찾지 못했습니다: $Repo" }
if (-not (Test-Path (Join-Path $Repo '.claude\settings.local.json'))) {
  throw "개인 설정이 없습니다: copy docs\local-settings\$Role.settings.local.json .claude\settings.local.json"
}
New-Item -ItemType Directory -Force -Path (Join-Path $Repo '.herdr-state'), (Join-Path $Repo '.agent-local') | Out-Null

function Test-Live([string]$name) {
  $j = (& hc ls --json 2>$null | Out-String)
  return $j -match ('"' + [regex]::Escape($name) + '"')
}

# ---- 감독 ----
if (Test-Live $Sup) {
  Write-Host "$Sup 가 이미 실행 중입니다."
} else {
  # 막는 규칙이 허용보다 우선한다. 감독은 파일 수정, 작업자 화면에 키 보내기(승인 대행),
  # 강제 입력, push·커밋·병합을 할 수 없다.
  $deny = @('Edit', 'Write', 'NotebookEdit',
            'Bash(hc keys*)', 'Bash(hc send * --force*)', 'Bash(hc attach*)', 'Bash(hc file write*)', 'Bash(hc file edit*)',
            'Bash(git push*)', 'Bash(git commit*)', 'Bash(git reset*)', 'Bash(git checkout*)',
            'Bash(gh pr merge*)', 'Bash(gh issue close*)', 'Bash(gh issue edit*)')
  $allow = @('Bash(hc run *)', 'Bash(hc send *)', 'Bash(hc wait*)', 'Bash(hc read*)', 'Bash(hc ls*)', 'Bash(hc get*)',
             'Bash(hc label*)', 'Bash(hc --skill*)', 'Bash(hc interrupt*)',
             'Bash(git pull*)', 'Bash(git fetch*)', 'Bash(git status*)', 'Bash(git log*)', 'Bash(git diff*)', 'Bash(git show*)',
             'Bash(gh pr list*)', 'Bash(gh pr view*)', 'Bash(gh pr checks*)', 'Bash(gh issue view*)',
             'Bash(curl -s https://api.github.com/repos/SeongMip/rehab_motion/*)', 'Bash(npm test*)')
  $argv = @('run', '--bg', '--keep', '--no-parent', '--name', $Sup, '--cwd', $Repo,
            '--label', 'project=rehab_motion', '--label', "role=supervisor-$r", '--',
            'claude', '--disallowedTools') + $deny + @('--allowedTools') + $allow
  & hc @argv | Out-Null
  if ($LASTEXITCODE -ne 0) { throw '감독 터미널을 만들지 못했습니다.' }
  Write-Host "$Sup 를 띄웠습니다. 처음이면 Claude의 폴더 신뢰 확인이 뜹니다: herdr Agents 목록에서 $Sup 를 열어 직접 승인해 주세요."
  & hc wait $Sup --timeout 120 | Out-Null
  $msg = "docs/prompts/supervisor.md를 읽고 그 지시대로 팀원 $Role 의 감독을 시작해. 너의 이름은 $Sup, 작업자 이름은 $Worker 이다. 저장소: $Repo"
  & hc send $Sup $msg | Out-Null
  if ($LASTEXITCODE -ne 0) { Write-Warning "첫 지시를 보내지 못했습니다(신뢰 확인 대기 중일 수 있음). 승인한 뒤 다시 실행하면 이어서 보냅니다." }
}

# ---- Duet 지시함 확인기 ----
if (-not $NoInbox) {
  if (-not $GitHubUser) { Write-Warning '-GitHubUser 가 없어 Duet 지시함 확인기를 띄우지 않습니다.' }
  elseif (Test-Live $Inbox) { Write-Host "$Inbox 가 이미 실행 중입니다." }
  else {
    $p = Join-Path $Repo 'tools\herdr\inbox-poll.ps1'
    & hc run --bg --keep --no-parent --name $Inbox --cwd $Repo --label project=rehab_motion --label "role=inbox-$r" -- `
      powershell -NoProfile -ExecutionPolicy Bypass -File $p -Role $Role -Sup $Sup -GitHubUser $GitHubUser -PollMinutes $PollMinutes | Out-Null
    Write-Host "$Inbox 를 띄웠습니다 ($PollMinutes 분 간격)."
  }
}
& hc ls --label project=rehab_motion --table
