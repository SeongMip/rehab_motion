# 가정 재활 동작 분석 앱 — 팀 저장소

이 폴더를 그대로 GitHub 저장소의 시작 상태로 올린다. 팀 기획서는 docs/plan/기획서.html로 넣는다.

## 처음 한 번 (저장소 만든 사람)
1. GitHub에 저장소(SeongMip/rehab_motion)를 만들고 이 폴더 내용을 올린다. 상대를 Collaborator로 초대
2. .github/CODEOWNERS의 <B_GITHUB_ID>를 B 팀원의 실제 아이디로 바꾼다 (A는 @SeongMip으로 채워져 있음)
3. Settings → Branches(또는 Rules)에서 main 보호: PR 필수, 리뷰 1명 승인 필수, ci 통과 필수, 직접 push 금지
   - 공개 저장소라 무료 플랜에서도 쓸 수 있다
4. src/analysis/contract.ts는 1주차에 둘이 합의해 고친 뒤 커밋
5. Duet 지시함 만들기: `.\tools\github\setup-github.ps1` (라벨 inbox-A·inbox-B와 고정 이슈 2개)

## 각자 처음 한 번
1. 저장소를 clone
2. 자기 개인 설정 복사 (커밋되지 않음)
   - A: `cp docs/local-settings/A.settings.local.json .claude/settings.local.json`
   - B: `cp docs/local-settings/B.settings.local.json .claude/settings.local.json`
3. GitHub CLI 설치 후 `gh auth login` (Claude가 상대 PR과 이슈를 읽을 수 있게)
4. .env는 각자 받아서 만들고 커밋하지 않는다

## 매 세션
- Claude Code는 저장소 루트에서 시작한다 (차단 규칙이 루트 기준)
- docs/prompts/A.md 또는 B.md 본문을 붙여 넣고 [이번 작업]만 바꾼다
- Claude가 상대 노트와 PR을 먼저 요약해 준다 → 작업 → 내 노트 업데이트 → PR

## 두 Claude가 내용을 주고받는 통로
| 통로 | 쓰는 때 |
|---|---|
| docs/handoff/A.md, B.md | 매 세션 상태, 상대에게 알림·요청, 결정 기록. 자기 노트만 고친다 |
| docs/proposals/ | contract.ts처럼 잠긴 파일이나 상대 영역을 바꿔야 할 때 |
| src/analysis/fixtures/ | A가 찍은 프레임 값. B가 카메라 없이 시험할 때 |
| PR 본문과 리뷰 | 상대 영향, 리뷰 의견. CODEOWNERS가 상대를 리뷰어로 자동 지정 |
| ci (GitHub Actions) | 한쪽 변경이 상대 시험을 깨면 PR에서 바로 드러남 |

## 자동화 (선택)
- herdr에서 감독 Claude가 작업자 Claude를 돌리는 설정: tools/herdr/README.md
- Claude Duet을 총괄 감독으로 쓰기 (GitHub 지시함 이슈로 herdr 감독에게 일 넘기기): docs/duet/duet-setup.md

## 잠긴 파일을 바꿀 때
1. Claude가 docs/proposals/에 제안서를 쓰고 멈춘다
2. 둘이 합의한다
3. 사람이 직접 고쳐서 PR로 올린다 (둘 다 승인)

## 한계
설정의 금지 규칙은 Claude의 파일 수정 도구를 막지만, Claude가 실행한 스크립트가 파일을 직접 고치는 경우까지 완전히 막지는 못한다. 마지막 안전장치는 상대의 PR 리뷰다.
