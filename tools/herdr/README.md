# herdr 자동화 설정 (Windows)

## 구조
```
herdr 워크스페이스 rehab-A
┌──────────────────────────┬──────────────────────────┐
│ 작업자 Claude            │ 감독 Claude              │
│ rehab-A-worker           │ rehab-A-sup              │
│ docs/prompts/A.md 규칙   │ docs/prompts/supervisor.md│
│ 코드 작성                │ 지시·확인·알림, 수정 불가 │
│                          ├──────────────────────────┤
│                          │ 셸 (시험, git)           │
└──────────────────────────┴──────────────────────────┘
```
- 감독이 작업자에게 `herdr agent prompt`로 일을 시키고, 끝나면 바뀐 파일·규칙 위반·시험을 확인한다
- 작업자가 권한 확인을 기다리면 감독은 대신 답하지 않고 알림만 보낸다. 승인은 항상 사람이 한다
- `-Watch`를 켜 두면 감독이 꺼졌을 때 같은 지시서로 다시 띄운다
- `-Watch` 중에는 15분마다(`-PollMinutes`로 조정) GitHub의 Duet 지시함 이슈(라벨 inbox-A/inbox-B)를 확인해, 내 계정으로 쓴 새 "[Duet 지시]" 댓글을 감독에게 넘긴다. 처리한 댓글은 `.herdr-state/`에 기록한다(커밋 안 됨)
- Duet이 넘긴 일은 내 역할 폴더 안이면 사람 승인 없이 시작하고, 그 밖이면 "[herdr 보류]"로 돌려보낸다. push·PR은 여전히 사람이 한다

## 처음 한 번
1. herdr 설치: PowerShell에서 `powershell -ExecutionPolicy Bypass -c "irm https://herdr.dev/install.ps1 | iex"`
   - desktop 앱을 쓰더라도 스크립트는 `herdr` 명령을 쓰므로, 새 PowerShell에서 `herdr --help`가 되는지 확인
2. Claude가 herdr 명령을 잘 쓰도록 herdr 스킬 설치: `npx skills add herdrdev/herdr --skill herdr -g`
3. GitHub CLI 로그인: `gh auth login`
4. 개인 설정 복사: `copy docs\local-settings\A.settings.local.json .claude\settings.local.json` (B는 B 파일)
5. 스크립트 실행이 막히면 이 세션에서만 허용: `Set-ExecutionPolicy -Scope Process Bypass`

## 매일
```powershell
cd <저장소 루트>
.\tools\herdr\start-team.ps1 -Role A -Watch
```
- 감독이 브리핑과 할 일 후보를 보여 주면 고르거나 고쳐서 답한다
- "승인 필요" 알림이 오면 작업자 화면에서 직접 확인한다
- 하루를 마칠 때 감독에게 "오늘 마무리"라고 하면 정리 보고를 한다

## 주의
- 작업자를 권한 확인 없이 돌리는 옵션(모든 확인 건너뛰기)은 쓰지 않는다. 이 프로젝트는 건강 데이터와 팀 공용 저장소를 다룬다
- 둘이 같은 컴퓨터를 쓰지 않는 한 워크스페이스 이름은 겹쳐도 괜찮다
- herdr 명령 형식이 버전에 따라 바뀌면 `herdr --help`와 https://herdr.dev/docs/cli-reference/ 를 확인해 스크립트를 고친다
