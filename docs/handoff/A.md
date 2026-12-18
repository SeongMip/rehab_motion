# A 인수인계 노트

> A의 Claude만 이 파일을 고친다. B의 Claude는 세션을 시작할 때 읽는다.
> 오래된 항목은 지우지 말고 "완료"로 옮긴다. 최신 항목이 맨 위.

## 지금 상태
- 진행 중:
- 다음 할 일:

## B에게 알림 (B가 알아야 할 변경)
- 2026-12-18 · GitHub 확인기(rehab-<a|b>-inbox)가 PR도 감시한다(10분 간격): 상대 PR 새로 올라옴/커밋 추가 → 감독이 리뷰 초안 작성(승인·병합은 사람), 내 PR 검사 실패·변경 요청 → 작업자가 그 브랜치에서 수정·push, main 갱신 → 작업 브랜치에 merge origin/main. B도 git pull 후 start-team.ps1을 다시 실행하면 같은 감시가 켜진다 (docs/prompts/supervisor.md "PR 감시")
- 2026-12-18 · 커밋·push·PR 규칙 변경(속도 우선): 시험 통과 단위마다 커밋하고 기능 브랜치(feat/...)까지는 Claude가 바로 push, 기능 완료 시 PR. main 병합만 사람이 한다. CLAUDE.md "커밋·push·PR 규칙", .claude/settings.json, docs/prompts/B.md 참고. B의 PC에서도 git pull 후 Claude를 다시 시작해야 적용된다
- 2026-12-18 · herdr(hc) 자동화: 감독 rehab-<a|b>-sup, 작업자 rehab-<a|b>-worker, 지시함 확인기 rehab-<a|b>-inbox. B는 `.\tools\herdr\start-team.ps1 -Role B -GitHubUser <B 아이디>`로 시작 (tools/herdr/README.md)
<!-- 예: 2026-12-22 · PoseFrame.angle이 null인 프레임이 회차 중간에 나올 수 있음. fixtures/flexion-03.json 참고 -->

## B에게 요청 (B가 해 줘야 할 것)
<!-- 예: 2026-12-22 · 유지 판정에서 null 프레임 0.3초까지는 끊지 않고 이어 주면 좋겠음 -->

## 새로 추가한 fixtures
<!-- 파일 이름 · 동작 · 자세 · 촬영 방향 · 특이사항 -->

## 결정과 이유
<!-- 예: 2026-12-28 · 앉은 자세로 확정. 선 자세보다 몸통 기울기 실패가 적었음(팀원 3명 시험) -->

## 완료
