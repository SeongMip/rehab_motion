# herdr(hc) 자동화 설정 (Windows, herdr 앱)

herdr 앱의 명령은 `hc`(herdr-core)다. 감독이 작업자를 자기 자식 터미널로 띄우면, 작업자의 턴 종료·막힘·종료가 감독에게 자동으로 전달된다.

## 구조
```
herdr Space: rehab_motion  (저장소 루트: C:\Users\user\source\rehab_motion)
├─ rehab-a-sup     감독 Claude   docs/prompts/supervisor.md  지시·확인·보고, 파일 수정 불가
│   └─ rehab-a-worker  작업자 Claude  docs/prompts/A.md       코드 작성 (감독이 띄움)
└─ rehab-a-inbox   GitHub 확인기 (10분마다: Duet 지시, 내 PR 검사 실패·변경 요청, 상대 PR, main 갱신 → 감독에게 하나씩 전달)
```
- 터미널은 모두 `--keep`이라 앱이 재시작되거나 연결이 끊겨도 되살아난다
- 로컬 상태는 `.herdr-state/`(지시함 처리 기록), `.agent-local/`(감독·작업자 메모)에 두고 커밋하지 않는다
- 작업자가 권한 확인을 기다리면 감독은 대신 답하지 않고 사람에게 알린다. 승인은 사람이 herdr에서 그 터미널을 열어 한다
- Duet이 넘긴 일은 내 역할 폴더 안이면 사람 승인 없이 시작하고, 그 밖이면 보류한다. push·PR은 사람이 한다

## 처음 한 번
1. 저장소를 clone하고 herdr 앱에 Space를 만들어 저장소 루트를 연다
2. 개인 설정 복사: `copy docs\local-settings\A.settings.local.json .claude\settings.local.json` (B는 B 파일)
3. 선택: GitHub CLI 설치 후 `gh auth login` — 감독이 지시함에 직접 답글을 달 수 있다. 없으면 답글 내용을 화면에 보여 준다

## 매일
herdr의 rehab_motion Space 터미널에서:
```powershell
.\tools\herdr\start-team.ps1 -Role A
# B: .\tools\herdr\start-team.ps1 -Role B -GitHubUser <B의 GitHub 아이디>
```
- 처음 실행하면 Claude의 폴더 신뢰 확인이 뜬다. Agents 목록에서 rehab-a-sup을 열어 직접 승인한다
- 감독이 브리핑과 할 일 후보를 보여 주면 고르거나 고쳐서 답한다
- 이미 떠 있으면 스크립트는 아무것도 다시 만들지 않는다

## 주의
- 작업자를 권한 확인 없이 돌리는 옵션은 쓰지 않는다. 건강 데이터와 팀 공용 저장소를 다룬다
- 감독의 금지 규칙(파일 수정, `hc keys`, `--force`, push 등)은 start-team.ps1에서 Claude 시작 옵션으로 건다
