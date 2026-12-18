# A 인수인계 노트

> A의 Claude만 이 파일을 고친다. B의 Claude는 세션을 시작할 때 읽는다.
> 오래된 항목은 지우지 말고 "완료"로 옮긴다. 최신 항목이 맨 위.

## 지금 상태
- 진행 중: 브랜치 feat/촬영-준비-점검(feat/분석-시험-환경 위에 쌓음). 촬영 준비 점검 함수(src/analysis/spatial/setup.ts) 완료, 시험 74개 통과. 감독 확인 후 push, PR #3 병합 후 PR 예정
- 브랜치 feat/분석-시험-환경(PR #3): 시험 환경 설치(typescript 7.1.2, vitest 5.1.2)와 각도 계산 함수(src/analysis/spatial/angles.ts) 완료, PR #3 검토 반영으로 trunkTilt가 한쪽 어깨-엉덩이 선만으로도 계산되게 고침, 시험 39개 통과. CI Node는 사람이 chore/ci-node-22로 고치는 중
- 브랜치 feat/품질-검사: 품질 검사 함수(quality.ts) 완료, push 완료, PR #3 병합 후 PR 예정
- 다음 할 일: 실제 촬영으로 fixtures 만들기, trunkTilt가 null인 프레임을 PoseFrame에 어떻게 채울지 정하기, 품질 검사 브랜치와 합친 뒤 몸통 기울기 기준 상수(SETUP_MAX_TRUNK_TILT, MAX_TRUNK_TILT) 하나로 합치기

## B에게 알림 (B가 알아야 할 변경)
- 2026-12-18 · src/analysis/spatial/setup.ts 추가(브랜치 feat/촬영-준비-점검). `checkSetup({ landmarks, motion, side, brightness })`가 contract의 SetupCheck를 돌려준다. 이슈 코드만 돌려주고 안내 문구·음성은 만들지 않는다. 음성 안내(B 영역)에서 이슈 코드를 쓸 수 있다. 밝기는 화면 평균 밝기(0–255) 숫자 하나만 받는다. angles.ts의 `usablePoint`·`Point`를 export했다
- 2026-12-18 · `trunkTilt`가 바뀜(PR #3): 4점이 다 보이면 중점 선, 아니면 한쪽 어깨-엉덩이 선(`side` 옵션 쪽 먼저)으로 계산한다. 옆모습에서 반대쪽이 가려져도 값이 나온다. 어깨·엉덩이가 서로 다른 쪽만 보이면 null. 어느 선을 썼는지는 `trunkTiltDetail`로 알 수 있다
- 2026-12-18 · 커밋·push·PR 규칙 변경(속도 우선): 시험 통과 단위마다 커밋하고 기능 브랜치(feat/...)까지는 Claude가 바로 push, 기능 완료 시 PR. main 병합만 사람이 한다. CLAUDE.md "커밋·push·PR 규칙", .claude/settings.json, docs/prompts/B.md 참고. B의 PC에서도 git pull 후 Claude를 다시 시작해야 적용된다
- 2026-12-18 · herdr(hc) 자동화: 감독 rehab-<a|b>-sup, 작업자 rehab-<a|b>-worker, 지시함 확인기 rehab-<a|b>-inbox. B는 `.\tools\herdr\start-team.ps1 -Role B -GitHubUser <B 아이디>`로 시작 (tools/herdr/README.md)
<!-- 예: 2026-12-22 · PoseFrame.angle이 null인 프레임이 회차 중간에 나올 수 있음. fixtures/flexion-03.json 참고 -->
- 2026-12-18 · src/analysis/spatial/angles.ts 추가. `shoulderFlexion`·`shoulderAbduction`·`motionAngle`·`trunkTilt`는 점이 없거나 visibility가 기준(초기값 0.5)보다 낮으면 null을 돌려준다. contract의 `PoseFrame.trunkTilt`는 number라서 null일 때 어떻게 채울지는 품질 검사 함수에서 정한다(그 프레임은 angle=null, quality='bad'로 둘 예정). B는 이 함수를 직접 부르지 않고 PoseFrame만 받으면 된다
- 2026-12-18 · CI의 Node 20에서는 vitest 5가 지원되지 않는다. main 반영 전 CI 설정을 바꿔야 할 수 있다 (제안서 7-1장)
- 2026-12-18 · 루트에 package.json·tsconfig.json·vitest.config.ts를 두는 제안을 올림. main에 들어가면 CI가 B의 PR에도 `tsc --noEmit`(strict)와 `vitest run`을 돌린다. docs/proposals/2026-12-18-분석-시험-환경.md 7장 참고

## B에게 요청 (B가 해 줘야 할 것)
<!-- 예: 2026-12-22 · 유지 판정에서 null 프레임 0.3초까지는 끊지 않고 이어 주면 좋겠음 -->
- 2026-12-18 · docs/proposals/2026-12-18-분석-시험-환경.md 6장 질문에 답해 주기. 최소한 1(루트 파일 공동 주인), 5(tsconfig 설정 유지), 7(npm + Node 20)은 설치 전에 필요

## 새로 추가한 fixtures
<!-- 파일 이름 · 동작 · 자세 · 촬영 방향 · 특이사항 -->

## 결정과 이유
<!-- 예: 2026-12-28 · 앉은 자세로 확정. 선 자세보다 몸통 기울기 실패가 적었음(팀원 3명 시험) -->
- 2026-12-18 · 촬영 준비 점검 기준(setup.ts). **아래 임계값은 모두 실측 전 임시값**이며 근거 없이 잡았다. fixtures·실촬영으로 조정한다
  - out_of_frame: 측정 쪽 어깨·팔꿈치·엉덩이가 visibility 0.5 이상이고 화면 가장자리에서 `EDGE_MARGIN` 0.02 이상 떨어져 있어야 한다. 팔을 머리 위로 들 여유로 어깨 위쪽에 위팔(어깨-팔꿈치) 길이 × `OVERHEAD_HEADROOM_RATIO` 1.0 + 여백이 남아 있어야 한다. 위팔 길이는 화면 비율(aspectRatio)을 반영해 잰다. 벌림에서 팔이 옆으로 나갈 가로 여유는 아직 보지 않는다
  - wrong_direction: 양 어깨 가로 거리 / 측정 쪽 몸통 길이(어깨-엉덩이) 비율이 `SIDE_VIEW_MAX_RATIO` 0.25 이하면 옆모습, `FRONT_VIEW_MIN_RATIO` 0.5 이상이면 정면, 그 사이는 애매함(어느 동작이든 wrong_direction). 반대쪽 어깨가 안 보이면 옆모습으로 본다. 굽힘은 옆모습, 벌림은 정면을 기대한다. 측정 쪽 점이 안 보여 out_of_frame이면 방향은 판단하지 않는다
  - too_dark: 화면 평균 밝기(0–255) < `MIN_BRIGHTNESS` 50. 숫자가 아니면 too_dark. 밝기 계산 방식은 측정 화면을 만들 때 정한다
  - trunk_tilt: `trunkTilt`(측정 쪽 우선) > 10°(CLAUDE.md 초기값). 몸통 기울기를 계산할 수 없으면 trunk_tilt는 내지 않는다(그 경우 대개 out_of_frame)
- 2026-12-18 · 어깨 각도는 어깨를 꼭짓점으로 한 엉덩이-팔꿈치 사이 각도(0–180°)로 계산하고, 굽힘·벌림이 같은 식을 쓴다(기획서 13장 "계산식이 같고 촬영 방향만 다르다"). 몸통이 기울어도 엉덩이-어깨 선을 기준으로 잰다
- 2026-12-18 · 정규화 좌표는 가로·세로 단위가 달라 `aspectRatio`(width/height) 옵션으로 x를 보정한다. 측정 화면에서는 반드시 실제 영상 비율을 넘겨야 한다
- 2026-12-18 · visibility 기준 초기값 0.5. 실측 전 임시값이며 fixtures로 조정한다
- 2026-12-18 · 몸통 기울기는 4점이 다 보이면 중점 선, 아니면 한쪽 선(측정 쪽 우선). 옆모습 굽힘 촬영에서는 반대쪽 어깨·엉덩이가 몸에 가려지므로 4점을 요구하면 대부분 null이 되기 때문이다. 왼쪽 어깨와 오른쪽 엉덩이처럼 서로 다른 쪽 점은 잇지 않는다(정면에서는 대각선이 되어 몸통 선이 아님)

## 완료
