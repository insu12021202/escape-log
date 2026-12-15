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

- [x] 기존 포스터가 있는 테마에서 "포스터 바꾸기" → 파일 고르기 → 저장까지 막히는 지점이 없다
- [x] 편집 패널을 연 행의 레일 노드가 패널을 열기 전과 같은 높이(테마 행 가운데)에 있다
- [x] 앱 안에 `confirm()`·`alert()`·`prompt()` 호출이 0건이다
- [x] 되돌릴 수 없는 행동의 확인 창이 전부 `ConfirmDialog` 한 컴포넌트·한 모양이다(가운데 카드, 왼쪽 보조/오른쪽 주 버튼)
- [x] 검색 결과가 없을 때 머리에 "지점 0곳 · 테마 0개"가 보이지 않는다
- [x] 검색창에 브라우저 기본 지우기 버튼이 보이지 않는다
- [x] `npm run typecheck && npm run lint && npm run build` 통과
- [x] 캡처: 위 "대상 캡처 id" × mobile·desktop, 콘솔 에러 증가 없음

> 통과선(가중 평균 ≥ 8.0)은 **이번 라운드의 판정 기준이 아니다.** owner가 범위를 결함 수정으로 좁혔으므로, 점수는 회귀가 없는지(2라운드 6.0 대비) 확인하는 용도로만 기록한다.

## 평가 기록

| 회차 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 2라운드(before) | 6 | 7 | 6 | 5 | 6 | 6.0 | 1 | — |
| r3 | 6 | 7 | 7 | 7 | 8 | **6.9** | **0** | 마감(owner 범위 기준 충족) |

- 캡처: before `.shots/r3/room-search/before/`, after `.shots/r3/room-search/after/`(35장), 전 화면 회귀 `.shots/r3/all/after/`(153장, 리다이렉트·`prepare 실패` 0, 새 콘솔 에러 0)
- 평가자 판정: **회귀 없음, 새 차단 없음, 결함 6건 모두 캡처로 확인됨.** rubric 통과선(8.0)에는 미달이지만, owner가 이번 라운드 범위를 결함 수정으로 좁혔기 때문에 판정 기준이 아니다
- 2라운드 대비 D 사용성 5 → 7, C 크래프트 6 → 7, E 정합성 6 → 8이 올랐다(막히던 네 지점이 풀리고, 변경 파일 스타일에 하드코딩 색·px가 0건)

### 평가 뒤 고친 것 (재채점 없음)

평가자 지적 1순위·7순위만 반영했다. 둘 다 이번 라운드가 맡은 문제(⑥ 확인 창 통일, ① 포스터 바꾸기)의 남은 절반이다.

- 임시 저장 복원 창 문구가 [ux-writing-guide](../../ux-writing-guide.md) §"확인 다이얼로그: 제목은 질문형, 본문은 결과 안내"와 반대였다 → 제목 "이어서 쓸까요?", 본문 "이전에 쓰던 리뷰가 남아 있어요"
- 포스터 바꾸기 버튼의 보이는 글자("바꾸기")가 접근 이름("다른 포스터 고르기")에 없었다(WCAG 2.5.3 Label in Name) → `aria-label="포스터 바꾸기"`

### 넘긴 것 (범위 밖 — 다음 건으로)

owner가 정한 범위(결함 6건) 밖이라 고치지 않고 기록만 남긴다. 대부분 2라운드에서 이미 알려져 있던 잔여 지적이다.

1. 데스크톱 상태 블록(빈·검색 없음·에러)이 1112px 흰 띠 안에 300px 내용만 두고 아래가 비어 있다 (G4 잔여, 전 화면 공통)
2. 등록 폼 카드 폭(720)이 아래 2열 그리드(1112)·검색창(1400)과 어긋난다
3. "바꾸기" 띠가 72px 썸네일 아래쪽을 덮는다(캡처 스텁 포스터는 제목이 그림에 박혀 있어 더 거슬려 보인다)
4. 포스터 없는 테마의 큰 빈 액자 (direction §6 "빈 회색 자리 금지"와 충돌)
5. 검색 결과가 없을 때 부제가 빠진 자리가 비어 있다 — 레이아웃 점프를 막으려고 자리를 지켰다(거짓 숫자보다는 낫다는 판단)
6. 데스크톱 2열 카드 아래 빈 공간(행 우선 읽기 순서와 맞바꾼 결정)
7. 머리 CTA가 상태마다 보였다 안 보였다 한다
8. 삭제 확인 제목의 곧은 따옴표 `'괴록'`
9. (이번에 발견) 작성·수정 화면의 기존 사진 삭제(`handleRemoveExistingPhoto`)는 확인 없이 바로 지우고 되돌릴 수 없다. 확인 창을 새로 붙이는 건 흐름 변경이라 범위 밖으로 남겨 둔다

## 사용자 검토

- 결과:
- 보정 필요 사항: (있으면 calibration.md에도 기록)
