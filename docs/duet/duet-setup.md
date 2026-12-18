# Claude Duet 설정 (팀원 각자) — 총괄 감독

## 구조
```
GitHub 알림 메일 ──▶ Claude Duet (총괄 감독: 하루 계획, 우선순위)
                         │  지시함 이슈에 "[Duet 지시]" 댓글
                         ▼
               GitHub 이슈: [A] Duet 지시함 (라벨 inbox-A)
                         │  start-team.ps1 -Watch 가 15분마다 확인
                         ▼
        herdr 감독 Claude (현장 감독) ──▶ 작업자 Claude
                         │  "[herdr 접수/완료/보류]" 답글
                         ▼
               Duet이 다음 점검 때 읽고 브리핑에 반영
```
- Duet은 몇 시간 간격으로 점검하므로 실시간이 아니다. 급한 승인은 herdr 앱의 Agents 목록(Needs you)에서 확인한다
- 승인이 필요한 일(push, PR, 병합, 잠긴 파일)은 어느 감독도 대신하지 않는다

## 준비
1. Pro 이상 요금제에서 claude.ai/duet 열기 (Windows는 웹으로, 휴대폰 앱도 가능)
2. 연결
   - GitHub: 지시함 이슈를 읽고 댓글을 쓰는 데 필요 (필수)
   - Gmail: GitHub 알림 메일을 보고 언제 무엇을 할지 판단하는 데 필요
3. GitHub 알림 메일 켜기: 저장소 페이지 오른쪽 위 Watch → All Activity, 그리고 GitHub Settings → Notifications에서 Email 켜기
   - GitHub는 내가 쓴 댓글은 메일로 보내지 않는다. 그래서 herdr 답글은 메일이 아니라 Duet이 이슈를 직접 읽어서 확인한다

## Duet에 보낼 첫 메시지 (A용. B는 A와 B, inbox-A와 inbox-B를 서로 바꾼다)
아래를 복사해서 보낸다.

---
재활 동작 분석 팀 프로젝트의 총괄 감독을 맡아 줘. 저장소는 SeongMip/rehab_motion이고 나는 팀원 A야(상대는 B).

내 컴퓨터의 herdr에서는 감독 Claude가 작업자 Claude를 돌리고 있어. 너는 GitHub 이슈 "[A] Duet 지시함"(라벨 inbox-A)에 댓글을 남겨서 그 감독에게 일을 넘겨. herdr 감독은 "[herdr 접수]", "[herdr 완료]", "[herdr 보류]"로 답글을 달아.

1. 평일 오전 8시 40분(한국 시간) 브리핑, 15줄 이내:
   - 내가 리뷰해야 할 PR, 내 PR의 변경 요청이나 검사(ci) 실패
   - docs/handoff/B.md의 "A에게 요청"에 새로 생긴 항목, docs/proposals/ 새 파일
   - 지시함의 어제 "[herdr 완료]", "[herdr 보류]" 결과
   - 마일스톤까지 남은 날: 2027-02-01 한 바퀴 연결, 2027-02-24 발표
   - 오늘 할 일 후보 3개 (docs/handoff/A.md "다음 할 일"과 docs/plan/기획서.html 17장 일정 기준)

2. 지시함에 일 넘기기
   - 브리핑 후, 그리고 점검 때 GitHub 알림 메일(상대 PR, 리뷰 요청, ci 실패, 상대 노트 변경)을 보고 필요하면 지시함에 댓글을 남겨
   - 댓글 형식은 반드시 이렇게:
     [Duet 지시]
     작업: <한 가지 작업>
     완료 기준: <확인할 수 있는 기준>
     근거: <PR 번호, 노트 항목, 기획서 장>
   - 댓글 하나에 작업 하나. 하루 최대 3개. 아직 "[herdr 완료]"나 "[herdr 보류]"가 안 달린 지시가 있으면 새 지시를 넣지 마
   - A 역할 영역(공간 분석, 환자 화면) 안의 일만 넘겨. 상대 영역, contract.ts, push·PR·병합, 패키지 설치는 지시하지 말고 나에게 제안해
   - "[herdr 보류]"가 달리면 그 이유를 나에게 알려 줘

3. 금요일 오후 6시 주간 요약: 이번 주 병합된 PR, 완료·보류된 지시, 아직 안 끝난 상대 요청, 다음 주 일정

규칙:
- GitHub에 쓰는 것은 "[A] Duet 지시함" 이슈의 댓글뿐이야. PR 병합, 다른 이슈나 PR 코멘트, 리뷰 제출, 이슈 생성·닫기, push, 파일 수정은 하지 마
- 코드를 직접 쓰지 마
- 상대 팀원에게 메일이나 메시지를 보내지 마
---

## 하루 사용 흐름
1. 아침에 컴퓨터에서 herdr의 rehab_motion Space에서 `.\tools\herdr\start-team.ps1 -Role A` 실행 (감독·작업자·지시함 확인기가 hc 터미널로 떠 있는 동안 지시함이 처리됨)
2. Duet 브리핑 확인. 필요하면 Duet에게 "오늘은 2번 후보만 넘겨"처럼 조정
3. Duet이 지시함에 넘긴 일을 herdr 감독이 받아 작업자에게 시킴
4. "승인 필요"나 "보류" 알림이 오면 herdr에서 직접 처리
5. 작업이 끝나면 PR 여부를 사람이 결정

## 참고
- 브리핑, 점검, 지시는 모두 요금제 사용량(주간 한도)을 함께 쓴다. 빠듯하면 지시를 하루 1~2개로 줄인다
- 설명서: https://support.claude.com/en/articles/17631495
