# 스프린트 계약 — room-search (3라운드 마감)

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-room-search-r3` (← main `873574f`)
- 대상 캡처 id: `room-search`(default·empty·loading·error), `room-search-menu`, `room-search-menu-bottom`, **신규** `room-search-form`, `room-search-no-result`, `room-search-poster-edit`, `dialog-delete-room`, 그리고 확인 창 통일 확인용 `create-draft-prompt`·`dialog-logout`
- Before: `.shots/r3/room-search/before/`
- 관련 진단: [audit-final.md](../audit-final.md) "2라운드 — 2026-12-15" → 다음 라운드 우선순위 1번(테마 찾기 결함 5건)과 4번(F6 확인 창 형식 하나로)

owner 결정(2026-12-15): **이번이 리디자인 마지막 라운드다. 아래 6건만 고치고 닫는다. 점수를 8.0까지 올리는 추가 라운드는 하지 않는다.**

## 목표

테마 찾기에서 2라운드 진단이 찾아낸 **쓸 수 없는 상태(결함)** 를 없앤다. 모양을 새로 짜는 라운드가 아니라, 이미 선 구조 위에서 "눌러도 아무 일이 없다 / 브라우저 기본 UI가 튀어나온다 / 숫자가 거짓말을 한다"를 고치는 라운드다.
같이, 앱 전체에서 **되돌릴 수 없는 행동의 확인 창을 한 컴포넌트·한 모양**으로 맞춘다(일관성 F6).

## 범위

| 파일 | 변경 |
|---|---|
| `shared/ui/PosterPicker.vue` | ① 기존 포스터가 있을 때도 파일을 고를 수 있게 — 썸네일에 "바꾸기" 버튼 + 붙여넣기 유지. 기존 포스터 prop을 `existingUrl`(이미 공개 URL)로 바로잡아 URL을 두 번 만들지 않게 |
| `shared/ui/SearchInput.vue` | ④ 브라우저 기본 지우기 버튼(`::-webkit-search-cancel-button`)을 끄고 앱 토큰으로 그린 지우기 버튼(44px, 접근 이름)으로 교체 |
| `shared/ui/ConfirmDialog.vue` | ⑥ 공용 확인 창에 기본 슬롯(본문 보강)과 `dismissible`(Esc·바깥 누름 허용 여부) 추가. 모양·버튼 순서는 그대로 |
| `pages/room-search/ui/RoomSearchPage.vue` | ② 편집 패널을 열어도 레일 노드가 테마 행에 붙어 있게(노드를 행 기준으로), ③ `confirm()` 삭제 확인 → `ConfirmDialog`(danger), ⑤ 검색 결과가 없으면 "지점 0곳" 대신 빈 상태 문구 |
| `features/review-create/ui/ReviewCreateForm.vue` | ⑥ 임시 저장 복원 시트(하단 시트·자체 마크업)를 공용 `ConfirmDialog`로 교체 |
| `shared/lib/messages.ts` | ③⑤⑥ 확인 창·빈 상태 문구 키 추가(문장은 기존 그대로 옮김) |
| `tools/ui-shots/screens.mjs` | 2라운드에서 하네스 밖으로 찍었던 상태 4개를 캡처 목록에 넣는다(폼·검색 결과 없음·포스터 편집·삭제 확인) |

## 바꾸면 안 되는 것

- 기능·데이터: `searchRooms`(300ms 지연 검색), `fetchVendors`, `createRoom`·`findOrCreateVendor`, `fetchReviewsByUser` 1회 조회, 포스터 업로드·저장, 삭제 전 리뷰 연결 확인(`countReviewsByRoom`)과 FK 오류 처리 순서, 임시 저장 복원·삭제 동작
- 확인 창 교체는 **표시 방법만** 바꾼다. "확인/취소 후 무엇이 일어나는지"는 그대로다. 임시 저장 복원 창은 지금처럼 Esc·바깥 누름으로 닫히지 않는다(`dismissible=false`)
- 라우트·쿼리: `/room/search`
- 접근성: `screens.mjs`가 의존하는 접근 이름 — `'<테마명> 더보기'`, `'<지점명> 지점 더보기'`, `'테마 등록'`(`aria-expanded`), `'테마 검색'`(searchbox), 메뉴 `role="menuitem"`, 임시 저장 복원의 `'이어서 쓰기'`
- 권한(RLS)·스키마: 건드리지 않는다. 테마·지점 수정 권한(`using true`)은 별건으로 넘긴다
- 카피: `messages.ts`가 SSOT. 새 키의 문장은 [ux-writing-guide](../../ux-writing-guide.md) 톤(해요체, "테마"/"지점")을 따른다

## 완료 기준

- [ ] 기존 포스터가 있는 테마에서 "포스터 바꾸기" → 파일 고르기 → 저장까지 막히는 지점이 없다
- [ ] 편집 패널을 연 행의 레일 노드가 패널을 열기 전과 같은 높이(테마 행 가운데)에 있다
- [ ] 앱 안에 `confirm()`·`alert()`·`prompt()` 호출이 0건이다
- [ ] 되돌릴 수 없는 행동의 확인 창이 전부 `ConfirmDialog` 한 컴포넌트·한 모양이다(가운데 카드, 왼쪽 보조/오른쪽 주 버튼)
- [ ] 검색 결과가 없을 때 머리에 "지점 0곳 · 테마 0개"가 보이지 않는다
- [ ] 검색창에 브라우저 기본 지우기 버튼이 보이지 않는다
- [ ] `npm run typecheck && npm run lint && npm run build` 통과
- [ ] 캡처: 위 "대상 캡처 id" × mobile·desktop, 콘솔 에러 증가 없음

> 통과선(가중 평균 ≥ 8.0)은 **이번 라운드의 판정 기준이 아니다.** owner가 범위를 결함 수정으로 좁혔으므로, 점수는 회귀가 없는지(2라운드 6.0 대비) 확인하는 용도로만 기록한다.

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| r3 | | | | | | | | |

## 사용자 검토

- 결과:
- 보정 필요 사항: (있으면 calibration.md에도 기록)
