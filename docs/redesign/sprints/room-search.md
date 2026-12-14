# 스프린트 계약 — room-search

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-room-search` (← `feature/redesign-create`)
- 대상 캡처 id: `room-search` (모든 상태)
- Before: `.shots/room-search/before/`. 진단 기준선은 `.shots/baseline/`
- 관련 진단: audit.md §6 room-search 행 / foundation.md "다음 스프린트로 넘긴 것" room-search 항목

## 목표

테마 찾기를 **"지점별 테마 목록 + 필요할 때 등록"** 화면으로 정리한다. 제목·개수·등록 버튼이 한 줄에 서고, 검색은 목록과 같은 공용 SearchInput을 쓴다. 지점 묶음은 흰 면 하나에 테마 행이 이어지고, 행 버튼은 44px 아이콘 버튼(접근 이름 포함). 데스크톱은 지점 묶음을 2열로 넓게 쓴다.

## 범위

| 파일 | 변경 |
|---|---|
| `pages/room-search/ui/RoomSearchPage.vue` | 머리(h1 + "지점 N곳 · 테마 M개" + 테마 등록 토글 `aria-expanded`), 등록 폼 패널(제목·라벨·AppButton 제출), 공용 SearchInput, 로딩 골격·에러(다시 시도)·검색 없음 StateBlock(테마 등록 행동), 지점 묶음(접기 `aria-expanded`·지점 삭제 IconButton), 테마 행(포스터 썸네일/빈 자리, 포스터 바꾸기·삭제 IconButton), 포스터 저장 AppButton, 데스크톱 2열 |
| `app/router.ts` | `/room/search`에 `meta.wide` |

## 바꾸면 안 되는 것

- 기능·데이터: `searchRooms`(300ms 지연 검색), `fetchVendors`, `createRoom`·`findOrCreateVendor`, 포스터 업로드·저장, 테마·지점 삭제와 리뷰 연결 확인(`countReviewsBy*`), 삭제 전 `confirm()` 확인
- 등록 검증 문구와 순서
- 라우트 `/room/search`
- 카피: messages.ts 키(ERRORS·EMPTY·TOAST)

## 완료 기준

- [ ] rubric 통과 기준 (가중 평균 ≥ 8.0, 모든 기준 ≥ 7, 차단 0)
- [ ] 캡처 상태: default·loading·empty·long(있으면) × mobile·desktop
- [x] 모든 행 버튼 44px + 접근 이름
- [x] 1440에서 지점 묶음 2열

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 1 | 6 | 5 | 6 | 7 | 8 | 6.3 | 0 | 불통과 |
| 2 | 7 | 6 | 7 | 8 | 8 | 7.1 | 0 | 불통과 |
| 3 | 7 | 6 | 7 | 8 | 8 | **7.1** | 0 | **미통과** (2회차와 동점 — 카피 키·정렬을 고친 3회차 코드를 남김) |

- 캡처: `.shots/room-search/r1~r3/`, 전후 비교 `.shots/room-search/r3/compare.html`
- 1회차 → 2회차: 데이터 0건/검색 없음 구분, 에러 중복 문구 제거, 빈 포스터 자리에 테마 첫 글자, 좌우 여백 대칭, 데스크톱 검색 전폭·열 흐름 2열
- 2회차 → 3회차: 빈 상태 카피 EMPTY 키, 지역 AppBadge, 머리 순서·정렬, 테마 썸네일을 잇는 레일
- 3회차 채점 뒤 정리(재채점 없음): 레일 색을 `--color-border-strong`으로 진하게, 지점 머리를 모든 카드에서 "이름+지역 / 테마 N개" 두 줄로 고정
- 넣지 않은 것: 2회차 평가가 제안한 "지역 빠른 필터 칩" — SSOT에 없는 기능 추가라 범위 밖
- 남은 지적(후속): B 독창성 6(길 언어가 약함 — 지점 머리 시작 노드 등), 모바일 휴지통이 많음(지점·테마 삭제를 "더보기"로 묶기, direction §2.3), 데스크톱 포스터 바꾸기 발견성, 스켈레톤 높이 토큰과 캡처 하네스 loading 상태

### 추가 다듬기 (polish-2, 2026-12-15)

사용자 요청("미통과 4개 화면 한 번 더 다듬기")으로 3회 더 돌렸다.

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| p1 | 7 | 6 | 7 | 8 | 8 | 7.1 | 0 | 불통과 |
| p2 | 7 | 7 | 8 | 8 | 7 | 7.4 | 0 | 불통과 |
| p3 | 7 | 7 | 8 | 8 | 7 | **7.4** | 0 | **미통과** |

- 캡처: `.shots/polish2/room-search/r1~r3`, 3회차 채점 뒤 정리본 `.shots/polish2/room-search/r3-cleanup`
- p1: 공용 더보기 메뉴(`shared/ui/MoreMenu`)로 지점·테마 삭제·포스터 바꾸기를 묶음, 포스터 썸네일(`RoomPoster sm`), 출발점 → 정류장 레일, 데스크톱 행 우선 2열, 에러 제목 키
- p2: 정류장 노드·레일을 이름 줄 가운데에 맞춤, 메뉴가 하단 탭 바를 피해 위로 열림, loading 캡처 추가
- p3: 골격 거터·흐린 레일, 노드·링 토큰(`--node-size-sm`, `--node-ring-w`), 빈 포스터 칸 구분, 데스크톱 포스터 76px, `ERRORS.retryLater`, `--z-bar`/`--z-popover`, 메뉴가 연 뒤 실제 높이로 방향 결정
- 3회차 채점 뒤 정리(재채점 없음): **목록 타임라인 노드 링 회귀 수정**(전역 `--node-ring` 토큰이 TrailMilestone의 인라인 변수와 이름이 겹침 → 토큰을 `--node-ring-w`로, 죽은 인라인 변수 삭제), 출발점 노드 브랜드색 + 정류장 점을 레일보다 진하게, 빈 포스터 칸 실선, 모바일 포스터 76px, 데스크톱 지점명 xl, 골격 머리 두 줄(세로 점프 제거), `ERRORS.registerRoom`, `--tabbar-height` 데스크톱 0(메뉴·토스트가 같은 값을 읽음)
- **B 독창성의 천장**: 평가자가 매번 1순위로 든 "정류장 노드에 내 리뷰 등급 색 칠하기"는 리뷰 데이터를 새로 조회해야 해서 리디자인 규칙("기능·라우트·쿼리 키 변경 없이 배치만")의 범위 밖. 이게 없으면 B 7이 한계라 통과선(8.0)에 닿지 못했다 → 사용자 결정 후보로 넘김
- 남은 지적(후속): 데스크톱 2열 grid의 카드 아래 빈 공간(행 우선 읽기 순서와 맞바꾼 결정), 하드코딩 등록 실패 문구 5곳(AuthorPage·ProfilePage·ReviewDetailPage·ReviewEditPage·ReviewListPage)

## 사용자 검토

- 결과: (자동 실행 — 사용자 검토 전)
- 보정 필요 사항:
