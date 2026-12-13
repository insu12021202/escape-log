# 스프린트 계약 — list

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-list` (← `feature/redesign-foundation`)
- 대상 캡처 id: `list-mine` `list-all` `list-filtered` (모든 상태)
- Before: `.shots/list/before/` (foundation 결과 위에서 찍음). 진단 기준선은 `.shots/baseline/`
- 관련 진단: audit.md §3.1 S3·S4·S5, §6 list 행 / foundation.md "다음 스프린트로 넘긴 것" list 항목

## 목표

내 기록을 **한 줄로 관통하는 길**로 보여 준다. 모바일 첫 화면에서 첫 기록이 바로 보이게 컨트롤을 접고(요약 한 줄·필터 버튼 하나), 데스크톱에서는 본문 + 우측 요약·필터 패널로 넓은 화면을 쓴다. 내 기록과 전체 탭이 같은 항목 문법(등급 → 제목 → 장소 → 한줄평 → 결과)을 쓴다.

## 범위

| 파일 | 변경 |
|---|---|
| `pages/review-list/ui/ReviewListPage.vue` | 제목(h1) + 부제 + 범위 세그먼트, 검색 + "필터" 버튼(점진 노출, 데스크톱은 항상 열린 패널), 등급 칩에 개수 표시(분포 요약과 필터를 하나로), StateBlock 빈·검색 없음·에러(다시 시도), 로딩 골격, 데스크톱 2단(본문 + 우측 sticky 패널) |
| `features/review-list/ui/ReviewTimeline.vue` | 관통 레일(바탕 레일 + 기록별 등급 구간), 월 표지를 레일 위 라벨로. 여정 띠는 페이지로 옮김 |
| `features/review-list/ui/TrailMilestone.vue` | 노드 = 등급만(실패도 채운 노드), 실패는 칩, 흰 면 항목, 날짜 오른쪽, 결과 줄("성공 · 35분 남김") |
| `features/review-list/ui/ReviewCard.vue` | 전체 탭 행: 왼쪽 등급 막대(장부 시안), 내 기록 항목과 같은 구조, 점 5개·성공 배지 중복 제거, 가벼운 스포일러 안내 |
| `features/review-list/ui/TrailPath.vue` | 카드 테두리 제거, 폭 전체에 고르게, 실패도 채운 점, 짧은 월 라벨(26.01), 점 터치 영역 확장 |
| `features/review-list/ui/ReviewCardSkeleton.vue` | 실제 항목 구조와 같은 골격 |
| `entities/review/lib/trail-grade.ts` | `getTrailStepRailColor` 추가(세로 레일용 위·아래 반반) |
| `app/router.ts` | `/`에 `meta.wide`(경로 그대로) |
| `shared/ui/AppButton.vue` | (foundation 후속) 반경을 `--control-radius`로 — direction §3 "컨트롤 md" |

## 바꾸면 안 되는 것

- 기능·데이터: `fetchReviews`(50건 페이지네이션·더 보기), `fetchReviewsByUser`, `fetchAllRooms` 호출, 필터·정렬 계산, 스포일러 열람 기록
- 라우트·쿼리: `/`와 URL 쿼리 키 `tab`·`q`·`region`·`grade`·`sort`(쿼리 동기화 로직 그대로)
- 여정 띠의 기록·월로 이동 기능
- 접근성: 범위 탭 `role="tablist"`/`tab` + `aria-selected`, 등급 칩 `aria-pressed`
- 카피: messages.ts 키(EMPTY·ERRORS)

## 완료 기준

- [x] rubric 통과 기준 (가중 평균 ≥ 8.0, 모든 기준 ≥ 7, 차단 0)
- [x] 캡처 상태: list-mine default·empty·loading·error·many / list-all default·empty·long / list-filtered default × mobile·desktop
- [x] 레일이 월 경계에서도 끊기지 않고, 구간 색 = 그 기록의 등급
- [x] 모바일 첫 기록이 화면 높이 45% 안
- [x] 1440에서 우측 패널(여정·검색·필터)이 보임

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 1 | 8 | 7 | 7 | 7 | 8 | 7.4 | 1 (여정 띠 라벨 잘림) | 불통과 |
| 2 | 8 | 8 | 8 | 7 | 7 | 7.6 | 0 | 불통과 |
| 3 | 8 | 8 | 8 | 8 | 8 | **8.0** | 0 | **통과** |

- 캡처: `.shots/list/r1~r3/`, 전후 비교 `.shots/list/r3/compare.html`
- 1회차 → 2회차: 여정 띠 월 단위 스냅, 모바일은 검색 줄만 sticky, 필터 시 "리뷰 6개 중 3개", 44px 칩·세그먼트, 길 아이콘 공용화, 테마 찾기를 지도 아이콘으로
- 2회차 → 3회차: BaseSelect `size="md"`, 0건이면 컨트롤 숨김, `SearchInput` 공용화, 스포일러 안내 통일, 곧은 등급 막대, 치수 토큰
- 남은 지적(후속): 에러 상태에서도 범위 세그먼트 유지(P2), 여정 띠 마지막 점 뒤 선(P3), 전체 탭 등급 칩 → 글자 라벨(P3), 로딩 골격에 여정 띠(P3)

## 사용자 검토

- 결과: (자동 실행 — 사용자 검토 전)
- 보정 필요 사항:
