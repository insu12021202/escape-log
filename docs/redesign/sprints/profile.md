# 스프린트 계약 — profile

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-profile` (← `feature/redesign-room-search`)
- 대상 캡처 id: `profile` `author` `dialog-logout` (모든 상태)
- Before: `.shots/profile/before/`. 진단 기준선은 `.shots/baseline/`
- 관련 진단: audit.md §6 profile 행 / foundation.md "다음 스프린트로 넘긴 것" profile·author 항목

## 목표

프로필을 **"나 → 내 길의 통계 → 메뉴"** 순서로 정리한다. 가운데 정렬 아바타 대신 왼쪽 정렬 머리(아바타 + 이름 h1 + 기록 수). 요약 4개는 상세의 사실 칸과 같은 문법, 차트는 패널로 묶어 데스크톱 2열. 길 분포를 첫 패널로 올려 등급 색이 화면을 이끈다. 작성자 화면도 같은 머리 문법과 상태 블록을 쓴다.

## 범위

| 파일 | 변경 |
|---|---|
| `pages/profile/ui/ProfilePage.vue` | 왼쪽 정렬 머리(h1 `page-title`), 로딩 골격, 기록 0개 StateBlock(첫 리뷰 작성하기), 메뉴(테마 찾기·로그아웃) 한 면에 44px+ 행 |
| `features/stats-dashboard/ui/StatsDashboard.vue` | 요약 4칸(사실 칸 문법, 모바일 2×2 / 768+ 4열), 패널: 길 분포 → 최근 6개월(0건이면 안내) → 세부 평가 평균 → 장르, 데스크톱 2열 |
| `pages/author/ui/AuthorPage.vue` | 44px 뒤로, 머리(h1 + 총·성공률·평균 길), 에러·빈 StateBlock, 카드 목록(데스크톱 2열) |
| `app/router.ts` | 프로필·작성자에 `meta.wide` |

## 바꾸면 안 되는 것

- 기능·데이터: `fetchReviews`·`fetchAllRooms`·`fetchReviewsByUser` 호출, 통계 계산식(성공률·평균 길·평균 인원·세부 평가 평균·장르·월별 6개월·길 분포)
- 로그아웃 확인 다이얼로그 흐름, 캡처 하네스 접근 이름 "로그아웃"
- 라우트 `/profile`, `/author/:id`

## 완료 기준

- [ ] rubric 통과 기준 (가중 평균 ≥ 8.0, 모든 기준 ≥ 7, 차단 0)
- [ ] 캡처 상태: profile default·empty·(loading) / author / dialog-logout × mobile·desktop
- [ ] 월별 0건이면 빈 막대 대신 안내
- [ ] 1440에서 패널 2열

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | |

## 사용자 검토

- 결과: (자동 실행 — 사용자 검토 전)
- 보정 필요 사항:
