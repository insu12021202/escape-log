# 화면 인벤토리 & 진행 현황

> **리디자인은 2026-12-15 3라운드에서 닫혔다 (owner 결정).** 아래는 종료 시점의 현황이다.
> 마감 기준선은 rubric 통과선 8.0이 아니라 7.0이었고, 테마 찾기만 6.9로 0.1 모자란 채 닫았다. 근거는 [audit-final.md](audit-final.md) "3라운드(마감)".
>
> 캡처 대상의 코드판은 `tools/ui-shots/screens.mjs`다. 화면을 추가하면 두 곳을 같이 갱신한다.
> 상태: ⬜ 대기 · 🔍 진단 완료 · 🛠 스프린트 중 · ✅ 통과·머지 완료 · ⚠ 머지 완료·통과 기준 미달

## 스프린트 단위와 순서

순서 기준: **공용 기반 먼저**, 그다음 **사용 빈도 × 첫인상** 순. 같은 컴포넌트를 공유하는 화면은 한 스프린트로 묶는다.

| # | 스프린트 id | 캡처 id | 주요 코드 | 상태 | PR |
|---|---|---|---|---|---|
| 0 | `foundation` | 전 화면 (회귀 확인) | `app/styles/global.css`, `shared/ui/*`, `widgets/layout/AppLayout.vue` | ✅ 통과 (차단 0 · E 7, 기반 기준) | #85 |
| 1 | `list` | `list-mine` `list-all` `list-filtered` | `pages/review-list`, `features/review-list/*`, `entities/review/ui/TrailDots·SpeedBadge` | ✅ 통과 8.0 | #86, #94, #100(F1·F4) |
| 2 | `detail` | `detail` `detail-spoiler` `detail-noposter` `detail-menu` `shared` | `pages/review-detail`, `pages/shared-review`, `features/review-detail/ReviewDetail.vue` | ✅ 통과 8.0 (polish-2) | #87, #94, #95 |
| 3 | `create` | `create-step1~4` `create-draft-prompt` `create-resume-step1` `create-resume-new-vendor` `create-add-room(-next)` `edit` | `pages/review-create·review-edit`, `features/review-create/*`, `entities/review/ui/TrailRatingInput` | ✅ 통과 8.0 (r2 라운드, 점수 정체로 종료) | #88, #95, #102(F2), #110 |
| 4 | `room-search` | `room-search` `room-search-menu` `room-search-menu-bottom` `room-search-form` `room-search-no-result` `room-search-poster-edit` `dialog-delete-room` | `pages/room-search`, `shared/ui/PosterPicker`, `shared/ui/SearchInput` | ⚠ **마감 6.9** (3라운드 진단, 차단 0 — 마감선 7.0에 0.1 모자란 채 owner가 닫음). 스프린트 모드 최고점은 8.0(polish-3 q2) | #89, #95, #101, #114, **#116** |
| 5 | `profile` | `profile` `author` `dialog-logout` | `pages/profile·author`, `features/stats-dashboard/*`, `entities/review/ui/SubMetricSummary`, `shared/ui/StatCard` | ✅ 통과 8.0 (owner 허락 재채점 2, #103 막대 비율 수정본) | #90, #95, #103 |
| 6 | `login` | `login` `signup` | `pages/login` | ✅ 통과 8.0 | #91 |
| 7 | `policy` | `terms` `privacy` | `pages/policy/*` | ✅ 통과 8.0 | #92 |
| + | `poster` (사용자 보정) | `list-*` `detail*` | `entities/room/ui/RoomPoster`, 목록·상세 | ✅ 머지 (보정 반영) | #94 |

## 캡처 상태 매트릭스

| 캡처 id | 경로 | default | empty | loading | error | many | long |
|---|---|---|---|---|---|---|---|
| `login` | `/login` | ● | | | | | |
| `signup` | `/login` (회원가입 전환 — 동의 줄 확인) | ● | | | | | |
| `list-mine` | `/` | ● | ● | ● | ● | ● | |
| `list-all` | `/?tab=all` | ● | ● | | | | ● |
| `list-filtered` | `/?tab=all&grade=flower` | ● | | | | | |
| `detail` | `/review/:id` | ● | | ● | ● | | ● |
| `detail-spoiler` | `/review/:id` (스포일러) | ● | | | | | |
| `detail-noposter` | `/review/:id` (포스터 없음) | ● | | | | | |
| `detail-menu` | `/review/:id` (더보기 펼침) | ● | | | | | |
| `create-step1` | `/review/new` | ● | ● | | | | |
| `create-step1-next` | `/review/new` (지점을 고르지 않고 다음 — 지점 칸 오류) | ● | | | | | |
| `create-draft-prompt` | `/review/new` (임시 저장 복원 시트) | ● | | | | | |
| `create-resume-step1` | `/review/new` (1단계로 이어 쓰기 — 지점·테마 복원, F2) | ● | | | | | |
| `create-resume-new-vendor` | `/review/new` (새 지점 입력 중 이어 쓰기, F2) | ● | | | | | |
| `create-add-room` · `create-add-room-next` | `/review/new` (기존 지점에 테마 직접 추가 / 등록 전 다음) | ● | | | | | |
| `create-step2~4` | `/review/new` (임시 저장으로 단계 진입) | ● | | | | | |
| `edit` | `/review/:id/edit` | ● | | | | | |
| `room-search` | `/room/search` | ● | ● | ● | ● | | |
| `room-search-menu` | `/room/search` (행 더보기 열림) | ● | | | | | |
| `room-search-menu-bottom` | `/room/search` (마지막 행 더보기 — 위로 열림) | ● | | | | | |
| `room-search-form` | `/room/search` (새 테마 등록 폼 펼침) | ● | | | | | |
| `room-search-no-result` | `/room/search` (검색 결과 없음 — 머리 개수 숨김 확인) | ● | | | | | |
| `room-search-poster-edit` | `/room/search` (기존 포스터 바꾸기 패널 — 레일 노드 고정 확인) | ● | | | | | |
| `dialog-delete-room` | `/room/search` + 테마 삭제 확인 창 | ● | | | | | |
| `shared` | `/share/:token` | ● | | | ● | | |
| `profile` | `/profile` | ● | ● | | | ● | |
| `author` | `/author/:id` | ● | | | | | |
| `terms` · `privacy` | `/terms` · `/privacy` | ● | | | | | |
| `dialog-logout` | `/profile` + 로그아웃 확인 | ● | | | | | |

리디자인 중 새 상태가 필요하면(예: 상세의 `empty` 사진, 목록의 `loading`) `screens.mjs`에 추가하고 여기에도 표시한다.

## 단계 기록

| Phase | 상태 | 산출물 | 비고 |
|---|---|---|---|
| P0 하네스 | ✅ | 이 폴더, `tools/ui-shots`, `.claude/agents/ui-evaluator.md`, `/redesign-*` 커맨드 | |
| P1 진단 | ✅ | `audit.md` | 전체 평균 4.0 (2026-12-13, 자동 실행) |
| P2 방향 | ✅ | `direction.md` | 시안 3개 중 "길 위의 기록" 자동 선택(6.70) |
| P3 기반 | ✅ | 토큰 v4, `shared/ui`, `AppLayout` | #85 |
| P4 화면 | ✅ | 화면별 계약서·점수 (`sprints/*.md`) | 스프린트 모드 통과 7/7 (쓰기는 #110에서 8.0 통과) |
| P5 마감 | ✅ | `audit-final.md` | 1차 #93: 평균 7.4·일관성 6.7. 다시 실행(2026-12-15, #103까지): 평균 7.4·일관성 7.1, 진단 차단 2(풀길 대비·약관 "이미지"). 2라운드(2026-12-15, #105·#107~#114): 평균 7.3·일관성 7.1, 진단 차단 2 → 0(꽃길 대비·테마명 입력) |
| 종료 | ✅ | `audit-final.md` "3라운드(마감)" | **3라운드(2026-12-15, #116)에서 닫음.** 테마 찾기 6.0 → 6.9, 차단 1 → 0, 회귀 0. 앱 전체 확인 창 통일(F6). 마감선 7.0에 테마 찾기만 0.1 모자란 채 owner가 닫기로 정함 |

## 종료 뒤

하네스(`tools/ui-shots`, 이 폴더, `ui-evaluator`, `/redesign-*` 커맨드)는 지우지 않는다. 다음에 화면을 손볼 때 [README](README.md) §4 스프린트 루프로 재개한다.

남은 것은 두 갈래다.
- **UI**: 범위 밖으로 넘긴 지적 — [sprints/room-search-r3.md](sprints/room-search-r3.md) "넘긴 것" 9건, [audit-final.md](audit-final.md) 2라운드 우선순위(G1·G2·G4·G5·G6 잔여)
- **UI 밖**: 테마·지점 수정 권한이 로그인 사용자 전체에 열려 있는 문제(RLS `using (true)`), 포스터 업로드·저장 왕복 실제 백엔드 확인
