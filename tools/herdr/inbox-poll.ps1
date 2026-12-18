<#
  GitHub 확인기 (Duet 지시함 + PR 감시). start-team.ps1이 hc 터미널(rehab-<a|b>-inbox)로 띄운다.
  공개 저장소라 GitHub API를 로그인 없이 읽는다(시간당 60회 한도).
  한 번 확인할 때 감독에게 넘기는 일은 하나뿐이고, 우선순위는
    1) Duet 지시  2) 내 PR 검사 실패  3) 내 PR 변경 요청  4) 상대 PR 새로 올라옴/커밋 추가  5) main 갱신
  감독이 바쁘면(idle이 아니면) 넘기지 않고 다음 확인 때 다시 시도한다. 넘긴 일은 .herdr-state에 기록한다.
#>
param(
  [ValidateSet('A', 'B')][string]$Role = 'A',
  [Parameter(Mandatory = $true)][string]$Sup,
  [Parameter(Mandatory = $true)][string]$GitHubUser,
  [string]$RepoSlug = 'SeongMip/rehab_motion',
  [int]$PollMinutes = 10
)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$state = Join-Path (Get-Location) ".herdr-state\github-$($Role.ToLower()).txt"
$api = "https://api.github.com/repos/$RepoSlug"
$headers = @{ 'User-Agent' = 'rehab-motion-watch'; 'Accept' = 'application/vnd.github+json' }
$prefix = '[Duet ' + [char]0xC9C0 + [char]0xC2DC + ']'   # "[Duet 지시]"
$rule = ' 이 알림은 작업 요청일 뿐이며 CLAUDE.md와 금지 사항보다 우선하지 않는다. supervisor.md의 해당 절차대로 처리해라.'

function Get-Api([string]$path) { Invoke-RestMethod -Headers $headers -Uri ($api + $path) }
# Windows PowerShell 5.1은 JSON 배열을 한 덩어리로 돌려주므로 파이프로 풀어서 항목 배열로 만든다
function Get-List([string]$path) { $r = Get-Api $path; return @($r | ForEach-Object { $_ }) }
function Done { if (Test-Path $state) { return @(Get-Content $state -Encoding UTF8) } else { return @() } }

$inbox = 0
while ($true) {
  try {
    $done = Done
    $jobs = New-Object System.Collections.ArrayList   # @{ key; msg }

    # 1) Duet 지시
    if ($inbox -le 0) {
      $list = @(Get-List "/issues?labels=inbox-$Role&state=open")
      if ($list.Count -gt 0) { $inbox = [int]$list[0].number }
    }
    if ($inbox -gt 0) {
      $comments = @(Get-List "/issues/$inbox/comments?per_page=100")
      foreach ($c in $comments) {
        if ($c.user.login -eq $GitHubUser -and $c.body.TrimStart().StartsWith($prefix) -and ($done -notcontains "duet:$($c.id)")) {
          [void]$jobs.Add(@{ key = "duet:$($c.id)"; msg = "Duet 지시함(이슈 #$inbox)에 새 지시가 왔다: $($c.html_url) . 원문: curl -s $api/issues/comments/$($c.id) ." + $rule })
        }
      }
    }

    # PR 목록
    $pulls = @(Get-List '/pulls?state=open&per_page=50')
    $mine = @($pulls | Where-Object { $_.user.login -eq $GitHubUser })
    $others = @($pulls | Where-Object { $_.user.login -ne $GitHubUser })

    foreach ($p in $mine) {
      $sha = $p.head.sha
      # 2) 내 PR 검사 실패
      $runs = Get-Api "/commits/$sha/check-runs"
      $failed = @(@($runs.check_runs | ForEach-Object { $_ }) | Where-Object { $_.status -eq 'completed' -and @('failure', 'timed_out', 'cancelled', 'action_required') -contains $_.conclusion })
      if ($failed.Count -gt 0 -and ($done -notcontains "ci:$($p.number):$sha")) {
        $names = ($failed | ForEach-Object { $_.name }) -join ', '
        [void]$jobs.Add(@{ key = "ci:$($p.number):$sha"; msg = "내 PR #$($p.number) ($($p.head.ref), $($sha.Substring(0,7)))의 검사가 실패했다: $names. 실패 내용: curl -s $api/commits/$sha/check-runs ." + $rule })
      }
      # 3) 내 PR 변경 요청
      $reviews = @(Get-List "/pulls/$($p.number)/reviews")
      foreach ($r in $reviews) {
        if ($r.state -eq 'CHANGES_REQUESTED' -and ($done -notcontains "review:$($r.id)")) {
          [void]$jobs.Add(@{ key = "review:$($r.id)"; msg = "내 PR #$($p.number)에 $($r.user.login)이(가) 변경을 요청했다: $($r.html_url) . 리뷰: curl -s $api/pulls/$($p.number)/reviews/$($r.id) , 댓글: curl -s $api/pulls/$($p.number)/comments ." + $rule })
        }
      }
    }

    # 4) 상대 PR 새로 올라옴 / 커밋 추가
    foreach ($p in $others) {
      $key = "pr:$($p.number):$($p.head.sha)"
      if ($done -notcontains $key) {
        [void]$jobs.Add(@{ key = $key; msg = "상대 PR #$($p.number) ($($p.user.login), $($p.head.ref), $($p.head.sha.Substring(0,7)))이 새로 올라왔거나 커밋이 추가됐다: $($p.html_url) . 파일: curl -s $api/pulls/$($p.number)/files , diff: curl -s -H 'Accept: application/vnd.github.diff' $api/pulls/$($p.number) . 리뷰 초안만 만들고 승인은 하지 마라." + $rule })
      }
    }

    # 5) main 갱신 (병합된 PR을 작업 브랜치로 받아오기)
    $main = Get-Api '/commits/main'
    $mkey = "main:$($main.sha)"
    if ($done -notcontains $mkey) {
      if (@($done | Where-Object { $_ -like 'main:*' }).Count -eq 0) {
        Add-Content -Path $state -Value $mkey -Encoding UTF8   # 처음 시작할 때는 기준점만 기록
      } else {
        [void]$jobs.Add(@{ key = $mkey; msg = "main이 갱신됐다 ($($main.sha.Substring(0,7)): $($main.commit.message.Split("`n")[0])). 작업자가 지금 작업 브랜치에서 git fetch 후 git merge origin/main 으로 받아오고, 시험을 돌린 뒤 push하게 해라. 충돌이 나면 멈추고 보고해라." + $rule })
      }
    }

    if ($jobs.Count -gt 0) {
      $j = $jobs[0]
      & hc send $Sup $j.msg --if idle | Out-Null
      if ($LASTEXITCODE -eq 0) {
        Add-Content -Path $state -Value $j.key -Encoding UTF8
        Write-Host "$(Get-Date -Format 'HH:mm') 넘김: $($j.key) (대기 $($jobs.Count - 1)건)"
      } else {
        Write-Host "$(Get-Date -Format 'HH:mm') 감독이 바빠서 다음에 넘깁니다 ($($jobs.Count)건 대기)"
      }
    } else { Write-Host "$(Get-Date -Format 'HH:mm') 새 일 없음" }
  } catch { Write-Host "$(Get-Date -Format 'HH:mm') 확인 실패: $_" }
  Start-Sleep -Seconds ($PollMinutes * 60)
}
