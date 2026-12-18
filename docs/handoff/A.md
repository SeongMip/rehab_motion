# A 인수인계 노트

> A의 Claude만 이 파일을 고친다. B의 Claude는 세션을 시작할 때 읽는다.
> 오래된 항목은 지우지 말고 "완료"로 옮긴다. 최신 항목이 맨 위.

## 지금 상태
- 진행 중: 분석 시험 환경(TypeScript + Vitest) 제안서 작성 완료, B 확인 대기 (브랜치 feat/분석-시험-환경)
- 다음 할 일: B 답변과 사람의 설치 승인 후 package.json·tsconfig.json·vitest.config.ts 작성, `npm test`·`npm run typecheck` 통과 확인

## B에게 알림 (B가 알아야 할 변경)
<!-- 예: 2026-12-22 · PoseFrame.angle이 null인 프레임이 회차 중간에 나올 수 있음. fixtures/flexion-03.json 참고 -->
- 2026-12-18 · 루트에 package.json·tsconfig.json·vitest.config.ts를 두는 제안을 올림. main에 들어가면 CI가 B의 PR에도 `tsc --noEmit`(strict)와 `vitest run`을 돌린다. docs/proposals/2026-12-18-분석-시험-환경.md 7장 참고

## B에게 요청 (B가 해 줘야 할 것)
<!-- 예: 2026-12-22 · 유지 판정에서 null 프레임 0.3초까지는 끊지 않고 이어 주면 좋겠음 -->
- 2026-12-18 · docs/proposals/2026-12-18-분석-시험-환경.md 6장 질문에 답해 주기. 최소한 1(루트 파일 공동 주인), 5(tsconfig 설정 유지), 7(npm + Node 20)은 설치 전에 필요

## 새로 추가한 fixtures
<!-- 파일 이름 · 동작 · 자세 · 촬영 방향 · 특이사항 -->

## 결정과 이유
<!-- 예: 2026-12-28 · 앉은 자세로 확정. 선 자세보다 몸통 기울기 실패가 적었음(팀원 3명 시험) -->

## 완료
