<#
  GitHub 저장소 첫 설정 (한 번만, 저장소 만든 사람이 실행)
  - 라벨 inbox-A, inbox-B 만들기
  - Duet 지시함 이슈 2개 만들고 고정(pin)
  사용: cd <저장소 루트>; .\tools\github\setup-github.ps1
  필요: gh auth login 완료, 저장소에 push 권한
#>
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

& gh label create inbox-A --color 1D76DB --description 'A의 Duet 지시함' --force
& gh label create inbox-B --color D93F0B --description 'B의 Duet 지시함' --force

$body = @'
Claude Duet(총괄 감독)과 herdr 감독 Claude(현장 감독)가 일을 주고받는 지시함입니다.

- Duet: "[Duet 지시]"로 시작하는 댓글로 작업 하나를 넘깁니다 (작업 / 완료 기준 / 근거)
- herdr 감독: "[herdr 접수]", "[herdr 완료]", "[herdr 보류]"로 답합니다
- 지시는 이 역할의 주인 계정으로 쓴 댓글만 처리됩니다
- 이 이슈는 닫지 마세요

설명: docs/duet/duet-setup.md, docs/prompts/supervisor.md
'@

foreach ($r in 'A', 'B') {
  $exists = & gh issue list --label "inbox-$r" --state open --json number | ConvertFrom-Json
  if ($exists -and $exists.Count -gt 0) { Write-Host "inbox-$r 지시함이 이미 있습니다: #$($exists[0].number)"; continue }
  $url = & gh issue create --title "[$r] Duet 지시함" --label "inbox-$r" --body $body
  Write-Host "만듦: $url"
  & gh issue pin $url
}
