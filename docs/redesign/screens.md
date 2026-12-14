# 화면 인벤토리 & 진행 현황

> 캡처 대상의 코드판은 `tools/ui-shots/screens.mjs`다. 화면을 추가하면 두 곳을 같이 갱신한다.
> 상태: ⬜ 대기 · 🔍 진단 완료 · 🛠 스프린트 중 · ✅ 머지 완료

## 스프린트 단위와 순서

순서 기준: **공용 기반 먼저**, 그다음 **사용 빈도 × 첫인상** 순. 같은 컴포넌트를 공유하는 화면은 한 스프린트로 묶는다.

| # | 스프린트 id | 캡처 id | 주요 코드 | 상태 | PR |
|---|---|---|---|---|---|
| 0 | `foundation` | 전 화면 (회귀 확인) | `app/styles/global.css`, `shared/ui/*`, `widgets/layout/AppLayout.vue` | 🛠 통과(PR 대기) | |
| 1 | `list` | `list-mine` `list-all` `list-filtered` | `pages/review-list`, `features/review-list/*`, `entities/review/ui/TrailDots·SpeedBadge` | 🛠 통과 8.0 (PR 대기) | `feature/redesign-list` |
| 2 | `detail` | `detail` `detail-spoiler` `detail-noposter` `detail-menu` `shared` | `pages/review-detail`, `pages/shared-review`, `features/review-detail/ReviewDetail.vue` | ✅ 통과 8.0 (polish-2) | `feature/redesign-detail` → `feature/redesign-polish-2` |
| 3 | `create` | `create-step1~4` `create-draft-prompt` `edit` | `pages/review-create·review-edit`, `features/review-create/*`, `entities/review/ui/TrailRatingInput` | ⚠ 미통과 7.7 (polish-2 3회, 차단은 해소) | `feature/redesign-create` → `feature/redesign-polish-2` |
| 4 | `room-search` | `room-search` `room-search-menu` `room-search-menu-bottom` | `pages/room-search`, `shared/ui/PosterPicker` | ⚠ 미통과 7.4 (polish-2 3회, B 천장 — 범위 밖 데이터 필요) | `feature/redesign-room-search` → `feature/redesign-polish-2` |
| 5 | `profile` | `profile` `author` `dialog-logout` | `pages/profile·author`, `features/stats-dashboard/*`, `entities/review/ui/SubMetricSummary`, `shared/ui/StatCard` | ⚠ 미통과 7.9 (polish-2 3회) | `feature/redesign-profile` → `feature/redesign-polish-2` |
| 6 | `login` | `login` | `pages/login` | ✅ 통과 8.0 (PR 대기) | `feature/redesign-login` |
| 7 | `policy` | `terms` `privacy` | `pages/policy/*` | ✅ 통과 8.0 (PR 대기) | `feature/redesign-policy` |

## 캡처 상태 매트릭스

| 캡처 id | 경로 | default | empty | loading | error | many | long |
|---|---|---|---|---|---|---|---|
| `login` | `/login` | ● | | | | | |
| `list-mine` | `/` | ● | ● | ● | ● | ● | |
| `list-all` | `/?tab=all` | ● | ● | | | | ● |
| `list-filtered` | `/?tab=all&grade=flower` | ● | | | | | |
| `detail` | `/review/:id` | ● | | ● | ● | | ● |
| `detail-spoiler` | `/review/:id` (스포일러) | ● | | | | | |
| `detail-noposter` | `/review/:id` (포스터 없음) | ● | | | | | |
| `detail-menu` | `/review/:id` (더보기 펼침) | ● | | | | | |
| `create-step1` | `/review/new` | ● | ● | | | | |
| `create-draft-prompt` | `/review/new` (임시 저장 복원 시트) | ● | | | | | |
| `create-step2~4` | `/review/new` (임시 저장으로 단계 진입) | ● | | | | | |
| `edit` | `/review/:id/edit` | ● | | | | | |
| `room-search` | `/room/search` | ● | ● | ● | ● | | |
| `room-search-menu` | `/room/search` (행 더보기 열림) | ● | | | | | |
| `room-search-menu-bottom` | `/room/search` (마지막 행 더보기 — 위로 열림) | ● | | | | | |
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
