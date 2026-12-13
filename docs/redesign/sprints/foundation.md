# 스프린트 계약 — foundation

> 구현 전에 작성한다. 평가자는 이 계약과 [rubric.md](../rubric.md)로 채점한다.

- 브랜치: `feature/redesign-foundation` (← `feature/redesign-plan`)
- 대상 캡처 id: **전 화면** (회귀 확인). 비용 절감을 위해 `default` 상태만 캡처한다(`/redesign-all` 규칙)
- Before: `.shots/baseline/` (P1과 같은 코드 — 다시 찍지 않음)
- 관련 진단: audit.md §2 공통 문제 1·2·4, §3.1 S1·S2·S10, §6 foundation 행

## 목표

direction.md §3 토큰 v4를 코드에 심고, 앱 셸(데스크톱 사이드 내비·모바일 헤더/탭·PublicLayout)과 공용 UI를 새 체계로 다시 쓴다. 화면 고유 레이아웃은 다음 스프린트에서 다루고, 이번에는 **전 화면이 새 토큰·셸 위에서 깨지지 않고 대비 차단 조건이 토큰 단에서 사라지는 것**이 목표다.

## 범위

| 파일 | 변경 |
|---|---|
| `src/app/styles/global.css` | v4 토큰(색·타입·간격·반경·그림자·높이·모션). 기존 별칭 유지·값 교체. 유틸 `.mono`·`.label` 재정의 |
| `src/widgets/layout/ui/AppLayout.vue` | 데스크톱 좌측 사이드 내비 + 리뷰 쓰기 버튼, 모바일 헤더(로고 + 테마 찾기), 하단 탭(내 기록·리뷰 쓰기·프로필). 헤더 로그아웃 제거 |
| `src/widgets/layout/ui/PublicLayout.vue` (신규) | public 라우트 공용 껍데기(여백·로고·바닥글) |
| `src/app/App.vue` | public 라우트 → `PublicLayout` |
| `src/shared/ui/AppButton.vue`·`IconButton.vue`·`StateBlock.vue` (신규) | 버튼(primary/secondary/ghost/danger), 44px 아이콘 버튼, 빈·에러 상태 블록 |
| `src/shared/ui/*` 기존 | AppChip·AppBadge·BaseSelect·ConfirmDialog·SkeletonBlock·AppSpinner·AppToast·BigToggle·AppStepper·LevelSelect·StatCard·RadarChart·PosterPicker·PwaUpdatePrompt — 토큰화, 대비, 44px 터치 |

## 바꾸면 안 되는 것

- 기능·데이터: API 호출, 검증, 저장 동작, 세션·라우터 가드
- 라우트·쿼리: 모든 경로와 URL 쿼리 키
- 접근성: `screens.mjs`가 의존하는 이름 — "이어서 쓰기" 버튼, `/profile`의 "로그아웃" 버튼(첫 번째 일치 → 로그아웃 다이얼로그)
- 공용 컴포넌트의 props·emits·slot 이름 (화면 코드가 그대로 동작해야 함)
- 카피: messages.ts 키

## 완료 기준 (`/redesign-all` foundation 기준)

- [x] 차단 조건 0개 (전 화면 default × mobile·desktop) — 3회차
- [x] E(시스템 정합성) 7 이상 — 3회차 전 묶음 7
- [x] typecheck·lint·build 통과
- [x] 로그아웃 다이얼로그 캡처(`dialog-logout`) 정상
- [x] 1440에서 사이드 내비가 보이고 본문이 의도 없이 텅 비지 않음(화면별 2단은 다음 스프린트)

## 평가 기록

평가는 묶음별로 병렬 실행했다(4개 평가자). 표의 값은 묶음별 점수다.

| 회차 | 묶음 | A | B | C | D | E | 가중 평균 | 차단 | 판정 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | list | 6 | 6 | 6 | 6 | 7 | 6.1 | 1 | 불통과 |
| 1 | detail | 6 | 6 | 6 | 5 | 7 | 5.9 | 0 | 통과선 |
| 1 | profile | 6 | 5 | 6 | 6 | 6 | 5.8 | 0 | 불통과(E) |
| 1 | create | 6 | 5 | 6 | 6 | 6 | 5.8 | 0 | 불통과(E) |
| 1 | room-search | 6 | 4 | 6 | 6 | 6 | 5.6 | 0 | 불통과(E) |
| 1 | login | 6 | 4 | 6 | 7 | 6 | 5.8 | 0 | 불통과(E) |
| 1 | policy | 6 | 4 | 6 | 6 | 5 | 5.4 | 0 | 불통과(E) |
| 2 | list | 6 | 6 | 6 | 6 | 6 | 6.0 | 2 | 불통과 |
| 2 | detail | 6 | 5 | 7 | 6 | 7 | 6.1 | 0 | 통과 |
| 2 | create | 6 | 6 | 6 | 6 | 6 | 6.0 | 0 | 불통과(E) |
| 2 | profile | 6 | 6 | 6 | 6 | 6 | 6.0 | 0 | 불통과(E) |
| 2 | room-search | 5 | 4 | 6 | 5 | 6 | 5.1 | 0 | 불통과(E) |
| 2 | login | 6 | 4 | 7 | 7 | 6 | 5.9 | 0 | 불통과(E) |
| 2 | policy | 6 | 4 | 7 | 7 | 7 | 6.1 | 0 | 통과 |
| **3** | list | 6 | 6 | 7 | 6 | 7 | **6.3** | 0 | **통과** |
| **3** | detail | 6 | 5 | 7 | 6 | 7 | **6.1** | 0 | **통과** |
| **3** | create | 6 | 6 | 6 | 7 | 7 | **6.4** | 0 | **통과** |
| **3** | profile | 6 | 6 | 6 | 6 | 7 | **6.1** | 0 | **통과** |
| **3** | room-search | 6 | 4 | 6 | 6 | 7 | **5.7** | 0 | **통과** |
| **3** | login | 6 | 4 | 6 | 7 | 7 | **5.9** | 0 | **통과** |
| **3** | policy | 6 | 4 | 6 | 6 | 7 | **5.7** | 0 | **통과** |

**판정: 통과** (3회차, 전 묶음 차단 0 · E 7). rubric 정식 통과선(8.0)은 화면 스프린트의 몫이다.

### 1회차 지적 → 2회차 반영
- [차단] 데스크톱 목록 sticky가 사라진 헤더 높이(52px)만큼 떠서 본문과 겹침 → `--shell-offset-top` 토큰(모바일 헤더 높이, ≥1024 0)
- 필터 띠의 v3 분홍빛 rgba → `--color-bg` 기반 color-mix. 모바일 헤더는 불투명
- 선택 상태가 검정(BigToggle·AppChip)과 틸(장르 칩)로 갈림 → `--color-selected-bg/border/text`(brand-50/500/700) 하나로 통일. 채운 브랜드는 주요 행동 전용
- 경계 단계(흙풀길·풀꽃길)가 OKLCH 혼색으로 주황·올리브를 만듦 → 반반 분할(direction §2.2)
- 입력칸 테두리 `--color-border`(1.25:1) → `--color-control-border`(3:1)
- 전 화면 원시 font-size·radius를 토큰으로 일괄 치환(가장 가까운 단계, 12px 미만은 `--text-xs`로 올림)
- 크기 토큰 추가: `--chip-height`·`--control-height-lg`·`--icon-sm/md`·`--badge-height-*`·`--avatar-sm`·`--logo-height`·`--content-wide`
- 한글 단어 중간 줄바꿈 → body `word-break: keep-all`
- 상세·공유 카드 max-width 560 → `--content-max`(셸 폭 변경 회귀)
- 사이드 내비 활성 brand-50, 모바일 헤더 테마 찾기 활성 표시, 몰입 모드 헤더에서 테마 찾기 숨김
- ConfirmDialog·사이드 '리뷰 쓰기'를 AppButton으로(공용 버튼 실사용)
- LevelSelect 44px 터치, 로그인 카드 그림자 제거, PublicLayout 헤더·본문·바닥글 폭 정렬, '내 기록' 아이콘을 굽은 길 모양으로

### 2회차 지적 → 3회차 반영
- [차단] 등급 칩 보조 글자 `opacity .75`로 3.1~3.6:1 → opacity 제거
- [차단] 글자 크기 토큰화로 여정 띠 월 라벨이 넘쳐 첫 라벨이 잘림 → 간격 `--space-3`
- 전 화면 gap·margin·padding을 `--space-*`로 일괄 치환(4의 배수 격자)
- 음수 여백을 `--page-gutter` 기준으로(목록 sticky·작성 하단 바·작성자 머리 카드)
- 이어서 쓰기 시트 딤 `--color-overlay`, 다음·저장 버튼 높이 `--control-height-lg`
- 등급·장르 칩 `--chip-height` + `::after` 44px 터치, 디딤돌 44px 터치
- 인생테마 글로우·카드 그림자 제거(카드는 그림자 없음), 상세 크림색 rgba → paper/ink color-mix
- 페이지 제목 공통 클래스 `.page-title`(h1, 28/34, 800) — room-search('테마 찾기')·policy에 적용
- room-search '등록', 로그인·Google 버튼을 AppButton으로. 몰입 모드에서 사이드 '리뷰 쓰기' 숨김

### 다음 스프린트로 넘긴 것 (평가자 지적)
- list: 끊김 없는 레일, 첫 기록 45% 규칙(지금 55%), 필터 버튼 하나로 접기, 등급 칩 줄 오른쪽 잘림·터치 확장 잘림, 데스크톱 우측 패널
- detail: 공유 전폭 주요 버튼·삭제는 더보기, 헤더 액션 44px, 스포일러 블록 가볍게, 데스크톱 2단, 인용부호 들여쓰기
- create: 데스크톱 2단, 이어서 쓰기 시트·사진 버튼 AppButton, 몰입 모드 명시적 닫기
- profile·author: 작성자 머리 카드 기둥 정렬, 월별 추이 0건 빈 상태, '테마 검색'→'테마 찾기' 중복, page-title 적용
- room-search: 행 버튼 44px·삭제는 더보기, 결과 2열, StateBlock
- login: 버튼(pill)·입력(md) 반경 갈림, 로고 중복
- policy: 조 제목 위계, 목록 간격, 문서 폭 토큰
- 공통: **버튼 반경** — direction §3은 "컨트롤 md"인데 AppButton은 pill. list 스프린트 시작 때 `--control-radius`로 통일하고, pill은 하단 탭 '리뷰 쓰기'(떠 있는 주요 버튼)만 쓴다


## 사용자 검토

- 결과: (자동 실행 — 사용자 검토 전). 비교: `.shots/foundation/compare.html` (baseline → r3)
- 보정 필요 사항:
