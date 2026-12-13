escape-log UI 리디자인을 **처음부터 끝까지 자동으로** 실행한다 (자동 실행 모드).

추가 요청: $ARGUMENTS

## 이 모드의 약속

사용자는 자리에 없다. 돌아와서 **개선된 전 화면을 눈으로 확인**하는 것이 목표다.

- **사용자에게 묻지 않는다.** 원래 사람 게이트(시안 선택·기반 승인·화면별 머지 확인)는 평가 점수와 기록된 근거로 대신 결정한다. 모든 결정은 `docs/redesign/autopilot-log.md`에 이유와 함께 남긴다.
- 사용자는 이 커맨드를 실행함으로써 다음을 미리 허락했다: 아래 브랜치 생성·커밋, 마지막의 **브랜치 푸시와 PR 생성**. **머지는 절대 하지 않는다.**
- CLAUDE.md의 "브랜치명 먼저 제안", "PR 제안 후 대기"는 이 모드에서 "로그에 기록하고 진행"으로 대신한다. 그 밖의 규칙(FSD, 커밋 형식, 한국어, UI 라이브러리 금지)은 그대로다.
- 막히면 멈추지 말고 **기록하고 다음으로 넘어간다.** 멈춰도 되는 경우는 개발 서버나 빌드를 전혀 살릴 수 없을 때뿐이다.

## 절대 하지 않는 것

- 데이터 흐름·API 호출·검증 규칙·라우트·DB를 바꾸는 것, SSOT에 없는 기능을 추가하거나 기존 기능을 없애는 것
- 실제 Supabase에 쓰기 요청을 보내는 것 (검증은 `npm run shots` 스텁 환경에서만 한다)
- main에 커밋, 머지, 강제 푸시

## 먼저 읽을 것

`docs/redesign/README.md`, `rubric.md`, `calibration.md`, `screens.md`, `docs/agent_handoff_spec_v_1.md`(§1, §7), `docs/ux-writing-guide.md`, 그리고 `.claude/commands/redesign-audit.md`, `redesign-direction.md`, `redesign-screen.md`. 각 단계의 세부 절차는 그 커맨드 파일을 따르고, **사람 게이트 부분만 아래 규칙으로 바꾼다.**
설치돼 있으면 `frontend-design`, `design:ux-copy`, `design:design-critique`, `design:accessibility-review` 스킬을 해당 단계에서 쓴다.

## 이어서 하기

`docs/redesign/autopilot-log.md`가 이미 있으면 새로 시작하지 말고, 마지막으로 끝난 단계 다음부터 이어서 한다. 컨텍스트가 압축된 뒤에도 이 로그만 보고 이어갈 수 있게, **단계가 끝날 때마다 로그를 갱신**한다.

## 브랜치 (쌓아 올리기)

각 브랜치는 **바로 앞 브랜치에서** 만든다. 마지막에 각 PR의 base를 앞 브랜치로 지정해 쌓인 PR로 올린다.

```
feature/redesign-autopilot (이 커맨드가 있는 브랜치 — 시작점)
 └ feature/redesign-plan        진단 + 방향 (audit.md, direction.md)
    └ feature/redesign-foundation
       └ feature/redesign-list
          └ feature/redesign-detail
             └ feature/redesign-create
                └ feature/redesign-room-search
                   └ feature/redesign-profile
                      └ feature/redesign-login
                         └ feature/redesign-policy
                            └ feature/redesign-final   최종 재진단 + 보고서
```

## 절차

### 0. 준비
1. 작업 트리가 깨끗한지 확인한다. 현재 브랜치가 `feature/redesign-autopilot`이 아니면 그 브랜치로 체크아웃한다.
2. 개발 서버: 5173 포트가 이 프로젝트의 vite로 이미 떠 있으면 그대로 쓰고, 아니면 백그라운드로 `npm run dev -- --port 5173 --strictPort`를 실행한다.
3. `docs/redesign/autopilot-log.md`를 만든다: 시작 시각, 단계 체크리스트(아래 1~5), 결정 기록 섹션.

### 1. 진단 — `feature/redesign-plan`
`redesign-audit.md` 절차대로 진행한다(브랜치 이름만 다름). `.shots/baseline`을 새로 찍고, 스프린트 단위로 `ui-evaluator`를 병렬로 돌려 `audit.md`를 쓴다. 이 점수가 최종 보고서의 **Before 점수**가 된다.

### 2. 방향 — 같은 브랜치
`redesign-direction.md` 절차대로 진행하되 **게이트①을 자동으로 결정**한다.
- 시안 3개를 만들고, 각각 `ui-evaluator`로 A·B·D를 채점한다.
- **(2A + 1.5B + 1.5D) / 5가 가장 높은 시안**을 고른다. 차이가 0.3 이하면 제품 정체성(길 등급·여정·스크래치 스포일러)을 더 잘 살린 쪽을 고른다.
- 고르지 않은 시안의 캡처와 HTML은 `.shots/direction/`에 남기고, direction.md의 "기각한 시안" 절에 경로·점수·이유를 적는다. 사용자가 나중에 바꿀 수 있게 하기 위해서다.
- IA 변경은 기능 추가·삭제 없이 배치·내비게이션·화면 구성만 바꾸는 범위에서 허용한다. 변경하면 SSOT §7 결정 로그에 한 줄 추가한다(이 브랜치에서).
- 커밋: `docs(spec): 리디자인 진단 및 방향 결정`

### 3. 기반 — `feature/redesign-foundation`
`redesign-screen.md` 절차로 `foundation`을 실행한다.
- 평가는 전 화면이 대상이지만 비용을 줄이기 위해 **default 상태만** 캡처해 스프린트 단위로 `ui-evaluator`를 병렬 호출한다. 이 단계의 통과 기준은 "차단 조건 0개 + E(시스템 정합성) 7 이상"이다. 화면별 완성도는 다음 스프린트에서 올린다.
- 커밋: `feat(shared): 디자인 시스템 v4 토큰 및 공용 UI 재작성` (필요하면 layout 커밋 분리)

### 4. 화면 스프린트 — 화면마다 새 브랜치
`screens.md` 순서대로 `list` → `detail` → `create` → `room-search` → `profile` → `login` → `policy`를 `redesign-screen.md` 절차로 실행한다.
- 계약서의 구조 변경 확인은 묻지 않고 direction.md 범위 안에서 결정한다.
- 평가 루프는 **최대 3회차.** 3회차에도 불통과이면 **점수가 가장 높았던 회차의 코드를 남기고**(회차마다 커밋해 두면 되돌리기 쉽다) "미통과"로 기록한 뒤 다음 화면으로 넘어간다.
- typecheck·lint·build가 3번 고쳐도 통과하지 않으면 그 스프린트의 변경을 앞 브랜치 상태로 되돌리고 "건너뜀"으로 기록한 뒤 넘어간다.
- 스프린트가 끝날 때마다 `screens.md` 상태, 계약서 점수표, 로그를 갱신하고 커밋한다: `feat(<scope>): <화면> 리디자인`

### 5. 마감 — `feature/redesign-final`
1. 전 화면 최종 캡처: `npm run shots -- --out .shots/final`
2. 비교 페이지: `npm run shots:compare -- .shots/baseline .shots/final` → `.shots/final/compare.html`
3. `redesign-audit.md`의 `final` 절차로 최종 재진단(`audit-final.md`). 일관성 평가자 1개를 추가로 띄운다.
4. **`docs/redesign/autopilot-report.md`** 작성. 사용자가 돌아와서 가장 먼저 읽을 문서다.
   - 맨 위 3줄 요약: 전체 Before → After 평균 점수, 통과한 화면 수, 사용자가 꼭 봐야 할 화면 3개
   - 화면별 표: Before 점수 · After 점수 · 판정(통과/미통과/건너뜀) · PR
   - 자동으로 내린 결정과 이유: 고른 시안과 기각한 시안(캡처 경로), IA 변경, 토큰 결정
   - 남은 문제(미통과 화면의 P1·P2 지적)
   - **확인 방법**: `.shots/final/compare.html` 경로, 개발 서버 주소, 쌓인 PR 목록과 머지 순서
5. 커밋: `docs(spec): 리디자인 최종 재진단 및 자동 실행 보고서`
6. 모든 redesign 브랜치를 푸시하고 쌓인 PR을 연다(`gh pr create --base <앞 브랜치> --head <브랜치>`). 첫 PR(`feature/redesign-autopilot`)만 base가 main이다. PR 제목·본문은 한국어, What/Why/Notes, 점수표 포함, CLAUDE.md의 PR 형식과 첨부 규칙을 따른다. 본문 첫 줄에 "쌓인 PR N/M — #앞번호 머지 후 머지"를 적는다.
7. **확인할 수 있는 상태로 둔다**: 작업 트리를 `feature/redesign-final`로 체크아웃해 둔 채, 개발 서버를 계속 켜 둔다(사용자가 실제 앱을 눌러볼 수 있게). 가능하면 내장 브라우저로 `compare.html`을 열어 둔다.

## 마지막 메시지

- 전체 Before → After 평균 점수와 화면별 판정을 한 표로
- `compare.html` 전체 경로, `http://localhost:5173`, `docs/redesign/autopilot-report.md`
- 쌓인 PR 링크와 머지 순서
- 자동으로 내린 결정 중 사용자가 다시 봐야 할 것(시안 선택, IA 변경)
