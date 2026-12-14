# 리디자인 자동 실행 로그 (`/redesign-all`)

> 사용자 확인 없이 진행한 리디자인의 진행 상태와 모든 자동 결정을 기록한다.
> 중단 후 이어서 할 때는 아래 체크리스트에서 마지막으로 끝난 단계 다음부터 시작한다.

- 시작: 2026-12-13 22:42 (KST)
- 시작 브랜치: `feature/redesign-autopilot` (`729b217`)
- 개발 서버: `http://localhost:5173` (vite, 이 세션에서 백그라운드 실행)

## 단계 체크리스트

- [x] 0. 준비 — 작업 트리 깨끗, 개발 서버 기동, 이 로그 생성
- [x] 1. 진단 — `feature/redesign-plan` · `audit.md` · `.shots/baseline` — 전체 평균 **4.0**, 0/7 통과
- [x] 2. 방향 — `feature/redesign-plan` · `direction.md` · `.shots/direction/` — "길 위의 기록" 채택
- [x] 3. 기반 — `feature/redesign-foundation` — 3회차 통과(전 묶음 차단 0 · E 7, 가중 5.7~6.4)
- [ ] 4. 화면 스프린트
  - [ ] list — `feature/redesign-list`
  - [ ] detail — `feature/redesign-detail`
  - [ ] create — `feature/redesign-create`
  - [ ] room-search — `feature/redesign-room-search`
  - [ ] profile — `feature/redesign-profile`
  - [ ] login — `feature/redesign-login`
  - [ ] policy — `feature/redesign-policy`
- [ ] 5. 마감 — `feature/redesign-final` · `audit-final.md` · `autopilot-report.md` · PR

## 결정 기록

| 시각 | 단계 | 결정 | 근거 |
|---|---|---|---|
| 12-13 22:42 | 0 | 5173 포트에 떠 있는 서버가 없어 `npm run dev -- --port 5173 --strictPort`를 새로 띄움 | `netstat`에서 5173 리슨 없음 |
| 12-13 22:42 | 0 | 브랜치명 제안·PR 대기 대신 이 로그에 기록하고 진행 | `/redesign-all` 약속 |
| 12-13 22:5x | 1 | 평가자 6개 병렬(login·policy는 한 평가자가 따로 채점) | 비용 절감, 두 화면 모두 단일 캡처라 한 번에 보기 충분 |
| 12-13 22:5x | 1 | 세부평가 기본값 저장·위자드 단계 재편·상세 전체 조회·월별 기간 계산·비밀번호 찾기·테마 삭제 권한은 범위 밖으로 기록 | 데이터·API·검증·SSOT 밖 → `/redesign-all` 금지 사항 |
| 12-13 23:1x | 2 | 시안 3개(길 위의 기록 / 탈출 티켓 / 조용한 장부)를 독립 HTML로 만들고 평가자 3개로 A·B·D 채점 | `redesign-direction.md` 절차 |
| 12-13 23:1x | 2 | **"길 위의 기록" 채택** — 6.70 vs 5.70 vs 5.40 | `(2A+1.5B+1.5D)/5` 최고, 2위와 차이 1.00 > 0.3이라 정체성 동점 규칙 불필요 |
| 12-13 23:1x | 2 | 기각안의 공유 전폭 버튼(티켓)·행 등급 막대(장부)는 채택안에 흡수 | 각 평가자가 "지킬 장점"으로 꼽음 |
| 12-13 23:1x | 2 | IA 변경: 데스크톱 좌측 사이드 내비, 모바일 헤더 테마 찾기 진입, 로그아웃은 프로필로, PublicLayout. SSOT §7에 한 줄 추가 | 기능·라우트 변경 없이 배치만 → `/redesign-all` 허용 범위 |
| 12-13 23:1x | 2 | 브랜드를 `#11867a` → `#17675a`로 진하게, 등급 strong 톤 재조정 | 진단 공통 1위 문제(CTA 4.20:1 등 AA 미달)를 토큰 단에서 해결 |
| 12-13 23:25 | 3 | foundation 평가는 스프린트 7개를 평가자 3~4개로 묶어 병렬 실행 | 비용 절감. 묶음별 점수는 따로 받음 |
| 12-13 23:25 | 3 | 선택 상태를 브랜드 연한 면(brand-50/500/700) 하나로 통일. 채운 브랜드는 주요 행동 전용 | 1회차 평가: 검정 토글과 틸 칩이 섞여 E 감점, 검정 면이 주요 버튼과 경쟁 |
| 12-13 23:25 | 3 | 경계 단계(흙풀길·풀꽃길)를 OKLCH 혼색 → 반반 분할 | direction §2.2 위반 지적(토큰에 없는 주황·올리브) |
| 12-13 23:25 | 3 | 전 화면 원시 font-size·radius·간격을 가장 가까운 토큰으로 기계 치환(12px 미만 글자는 12로 올림) | E 6 원인이 화면 스타일의 원시 값. 화면 스프린트 전에 격자를 맞춰 두면 이후 작업이 토큰 위에서 진행됨 |
| 12-13 23:25 | 3 | 3회차 통과 → 커밋 2개(layout / shared) | 차단 0 · E 7 기준 충족 |
| 12-13 23:25 | 3 | 다른 세션의 gitignore된 `scripts/tone-shot.mjs` 린트 오류는 제외하고 확인 | 이 작업과 무관, 커밋 대상 아님 |

