escape-log UI 리디자인 하네스의 **진단(P1)** 또는 **최종 재진단(P5)**을 실행한다.

인자: $ARGUMENTS  (비우면 P1 진단, `final`이면 P5 재진단)

먼저 `docs/redesign/README.md`, `docs/redesign/rubric.md`, `docs/redesign/screens.md`를 읽는다.

## 절차

1. **브랜치**: P1은 `feature/redesign-audit`, P5는 `feature/redesign-final-audit`을 제안하고 만든다.
2. **캡처**: 개발 서버가 떠 있는지 확인하고(없으면 백그라운드로 `npm run dev` 실행, 끝나면 직접 종료), 전 화면을 캡처한다.
   - P1: `npm run shots -- --out .shots/baseline`
   - P5: `npm run shots -- --out .shots/final`
   - `index.md`에서 실패·리다이렉트·콘솔 에러를 먼저 확인한다. 도구 문제면 고치고 다시 찍는다.
3. **평가 (병렬)**: 스프린트 단위(screens.md 표의 #1~#7)로 `ui-evaluator` 서브에이전트를 **동시에** 띄운다.
   각 호출에 넘길 것: 캡처 폴더 경로, 담당 캡처 id 목록, 관련 소스 파일, "계약서 없음 — 진단 모드".
   P5에서는 추가로 "화면 간 일관성"을 보는 평가자 1개를 띄워 전 화면을 함께 보게 한다.
4. **구조 진단 (직접)**: 평가자가 못 보는 것을 직접 본다.
   - 정보 구조: 탭·내비게이션·화면 간 이동, 같은 정보가 화면마다 다르게 표현되는 곳
   - 과업 흐름: 리뷰 작성(SSOT 목표 1~2분), 지난 기록 비교, 공유
   - 데스크톱 경험: 넓은 화면을 어떻게 쓰고 있는가
   - 디자인 시스템 상태: `global.css` 토큰, `shared/ui` 사용률, 화면 전용 스타일과 하드코딩 값 규모
   - (설치돼 있으면) `design:design-critique` 스킬, P5에서는 `design:accessibility-review` 스킬로 보완
5. **결과 문서**: `docs/redesign/audit.md`(P5는 `audit-final.md`)에 쓴다.
   - 화면별 점수표 (평가자 결과 요약)
   - 발견 사항을 **구조적**(IA·흐름·패턴 — direction 단계에서 해결)과 **표면적**(시각·크래프트 — 스프린트에서 해결)으로 분류
   - 화면 공통 문제 상위 5개
   - 스프린트별로 넘길 항목 목록 (screens.md의 스프린트 id 기준)
6. `screens.md`의 상태와 단계 기록을 갱신한다.

## 끝나면

- 사용자에게: 전체 평균 점수, 가장 약한 화면 3개, 구조적 문제 상위 3개, 다음 단계(`/redesign-direction`)를 짧게 보고.
- CLAUDE.md 규칙대로 PR 제목·설명(What/Why/Notes)과 미구현 목록을 출력한다. 코드 변경은 없다(문서만).
