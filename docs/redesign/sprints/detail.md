# 스프린트 계약 — detail

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-detail` (← `feature/redesign-list`)
- 대상 캡처 id: `detail` `detail-spoiler` `shared` (모든 상태)
- Before: `.shots/detail/before/` (list 결과 위에서 찍음). 진단 기준선은 `.shots/baseline/`
- 관련 진단: audit.md §6 detail 행 / foundation.md "다음 스프린트로 넘긴 것" detail 항목

## 목표

한 기록을 **"어떤 테마를 → 어느 길로 → 어떻게 끝냈는지"** 순서로 읽히게 한다. 첫 화면에 테마·등급 사다리·사실 4개·공유 버튼이 모이고, 서술(한줄평·후기·세부 평가)은 그 다음이다. 데스크톱은 왼쪽 sticky 요약 + 오른쪽 서술 2단으로 넓은 화면을 쓴다. 파괴적 행동(삭제)은 더보기 메뉴로 내린다.

## 범위

| 파일 | 변경 |
|---|---|
| `features/review-detail/ui/ReviewDetail.vue` | 히어로(지점 → h1 테마 → 지역·방문일 → 포스터), 등급 사다리(5단계 중 현재 칸만 색 + 인생테마 배지), 사실 2×2(결과·남은 시간·인원·재방문), `actions` 슬롯, 한줄평(왼쪽 선 인용) + 낮춘 스크래치 스포일러(44px "내용 보기"), 후기, 세부 평가(완성도 = 막대+숫자 / 성향 = 낮음~높음 5칸 척도), 장르, 사진 + 라이트박스(유지), 작성 정보. 데스크톱 2단(400px sticky + 서술) |
| `pages/review-detail/ui/ReviewDetailPage.vue` | 44px 뒤로 링크, 소유자 행동을 슬롯으로(공유하기 = 주 버튼 전폭, 수정하기 = 보조), 삭제는 더보기 메뉴 → ConfirmDialog, 2단 로딩 골격, 에러 StateBlock(다시 시도), 없음 StateBlock(내 기록으로) |
| `pages/shared-review/ui/SharedReviewPage.vue` | StateBlock 상태(로딩 골격·에러·만료), "공유된 리뷰" 라벨 정리 |
| `app/router.ts` | 상세·공유에 `meta.wide`(경로 그대로) |

## 바꾸면 안 되는 것

- 기능·데이터: `fetchReviewById`, `searchRooms('')`, `enableSharing`, `shareReviewViaKakao`, `deleteReview` 호출과 순서, 공유 링크 복사 폴백, 스포일러 열람 기록(`hasRevealedSpoiler`/`markSpoilerRevealed`)
- 라우트: `/review/:id`, `/review/:id/edit`, `/share/:token`
- 소유자만 공유·수정·삭제를 본다(`isOwner`)
- 라이트박스 키보드(Esc·←·→)와 포커스 가두기
- 카피: messages.ts 키(ERRORS·CONFIRM·COMMON)

## 완료 기준

- [ ] rubric 통과 기준 (가중 평균 ≥ 8.0, 모든 기준 ≥ 7, 차단 0)
- [x] 캡처 상태: detail default·long·loading·error / detail-spoiler default / shared default·error × mobile·desktop
- [x] 모바일 첫 화면(844px)에 테마명·등급·결과가 보임
- [x] 1440에서 2단, 왼쪽 요약이 스크롤 중에도 보임
- [x] 삭제 버튼이 첫 화면의 주 행동 줄에 없음

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 1 | 7 | 7 | 7 | 7 | 8 | 7.1 | 0 | 불통과 |
| 2 | 8 | 7 | 8 | 8 | 8 | 7.8 | 0 | 불통과 |
| 3 | 8 | 8 | 7 | 8 | 8 | **7.9** | 0 | **미통과** (최고 회차 — 이 코드를 남김) |

- 캡처: `.shots/detail/r1~r3/`, 전후 비교 `.shots/detail/r3/compare.html`
- 1회차 → 2회차: 한줄평을 카드 밖 큰 인용으로, 더보기를 sticky 요약 안(tools 슬롯)으로, 스포일러를 제목 아래로, 성향 척도 라벨 한 번만, 공유 에러에 다시 시도
- 2회차 → 3회차: 사다리 5칸에 각 등급 색을 옅게, 후기·스포일러 카드 제거, 로딩 골격 실제 구조
- 3회차 채점 뒤 정리(재채점 없음): 3회차에서 생긴 선택자 실수(사다리 라벨 5개 모두 굵게)와 오른쪽 열 4px 가장자리 어긋남을 바로잡고 옅은 칸 불투명도를 토큰(`--trail-dim-opacity`)으로. 평가자가 "1·2를 고치면 C 8 → 8.0"이라 한 항목이지만 3회차 상한이라 점수는 7.9 그대로 기록
- 남은 지적(후속): 공유 화면 방문자의 다음 행동(계약 범위 밖), 공유 화면 작성 정보 줄

## 사용자 검토

- 결과: (자동 실행 — 사용자 검토 전)
- 보정 필요 사항:
