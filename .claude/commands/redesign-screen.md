escape-log UI 리디자인 하네스의 **스프린트(P3 기반 / P4 화면)** 한 개를 실행한다.

대상 스프린트 id: $ARGUMENTS  (`docs/redesign/screens.md` 표의 스프린트 id — `foundation`, `list`, `detail`, ...)

먼저 `docs/redesign/README.md`, `docs/redesign/rubric.md`, `docs/redesign/direction.md`, `docs/redesign/calibration.md`, `docs/redesign/audit.md`의 해당 항목을 읽는다. `direction.md`가 없으면 멈추고 `/redesign-direction`부터 하라고 안내한다.
(설치돼 있으면) 구현에는 `frontend-design` 스킬, 카피 정리에는 `design:ux-copy` 스킬을 쓴다. 카피 규칙은 `docs/ux-writing-guide.md`가 우선이다.

## 절차

1. **브랜치**: `feature/redesign-<id>`를 제안하고 main에서 만든다.
2. **계약**: `docs/redesign/templates/sprint-contract.md`를 복사해 `docs/redesign/sprints/<id>.md`를 채운다.
   - 대상 캡처 id는 screens.md 표에서 가져온다. `foundation`은 **전 화면**이 대상이다(회귀 확인).
   - "바꾸면 안 되는 것"을 구체적으로 적는다: API 호출, 검증, 라우트·쿼리 키, `screens.mjs` 사전 조작이 쓰는 role·이름.
   - 구조(IA) 변경이 direction.md 범위를 넘으면 여기서 멈추고 사용자에게 묻는다. 아니면 계약 요약을 한 줄로 알리고 바로 진행한다.
3. **Before 캡처**: 개발 서버 확인(없으면 백그라운드 실행, 끝나면 직접 종료) 후
   `npm run shots -- --out .shots/<id>/before --screens <캡처 id들>`
4. **구현**:
   - direction.md의 토큰·원칙만 쓴다. 새 값이 필요하면 토큰을 먼저 추가한다(`foundation`이 아닌 스프린트에서 토큰을 추가하면 PR Notes에 기록).
   - 화면 전용 스타일보다 `shared/ui` 컴포넌트를 우선한다. 두 번 이상 쓰이는 패턴은 공용으로 올린다(FSD 의존 방향 준수).
   - 계약서의 빈·로딩·에러 상태를 모두 디자인한다.
   - 기능·데이터 동작은 바꾸지 않는다.
5. **기계 검증**: `npm run typecheck && npm run lint && npm run build` — 실패하면 고치고 다시.
6. **After 캡처 → 평가**:
   `npm run shots -- --out .shots/<id>/r<회차> --screens <캡처 id들>`
   `ui-evaluator` 서브에이전트에 넘길 것: after 폴더, before 폴더, 계약서 경로, 대상 소스 파일 목록.
   결과의 점수를 계약서 "평가 기록" 표에 적는다.
7. **반복**: 불통과면 P1 → P2 순으로 고치고 5~6을 반복한다. **최대 3회차**까지.
   3회차에도 불통과이거나 점수가 이전 회차보다 오르지 않으면 멈추고, 남은 지적과 함께 사용자에게 판단을 넘긴다.
8. **검토 자료**: `npm run shots:compare -- .shots/<id>/before .shots/<id>/r<마지막>` 으로 `compare.html`을 만든다.
9. `screens.md`의 상태를 갱신한다.

## 끝나면 (CLAUDE.md 규칙)

- 사용자에게: 판정, 최종 점수표, compare.html 경로, 사용자가 꼭 봐야 할 화면 2~3개.
- PR 제목(`feat(<scope>): ... 리디자인`)과 설명(What/Why/Notes). Notes에 점수표, 남은 P3 지적, 가정한 것.
- 미구현 항목 목록.
- 사용자가 평가에 동의하지 않는 부분을 말하면 `docs/redesign/calibration.md`에 기록한다.
