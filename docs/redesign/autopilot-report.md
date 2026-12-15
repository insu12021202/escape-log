# 리디자인 자동 실행 보고서 (`/redesign-all`)

> **2026-12-15 메모 — 이 보고서는 자동 실행 당시(#93 시점) 기록이에요.** 그 뒤 #94·#95(포스터 보정·polish-2)와 #100~#103(owner 결정 반영 마무리)이 모두 머지됐어요. 지금 화면별 점수와 통과 여부는 [screens.md](screens.md) 스프린트 표와 각 `sprints/*.md` 평가 기록이 기준이에요. 최종 재진단은 [audit-final.md](audit-final.md) 맨 위를 보세요. 아래 "머지는 하지 않는다", 통과 3/7, 비교 파일 경로(`C:\Users\admin\...`, 다른 PC)는 당시 값이에요.

> 사용자가 자리에 없는 동안 진단부터 7개 화면 스프린트, 최종 재진단까지 확인 없이 진행한 결과입니다. 결정 하나하나의 근거는 [autopilot-log.md](autopilot-log.md)에 시각과 함께 있습니다.

**3줄 요약**
1. 같은 잣대(진단 모드 `ui-evaluator`)로 본 전체 평균이 **4.0 → 7.4**로 올랐고, 차단 조건은 35개에서 **0개**가 됐어요.
2. 스프린트 판정은 **통과 3 / 7**(목록·로그인·약관)이에요. 나머지 4개(상세 7.9·작성 7.4·테마 찾기 7.1·프로필 7.1)는 3회차 상한에 걸려 최고 회차 코드를 남겼어요.
3. 꼭 볼 화면 3개: **목록(데스크톱)**은 새 방향이 가장 잘 드러난 화면, **상세(모바일)**는 정보 순서와 행동 위계가 가장 많이 바뀐 화면, **테마 찾기**는 점수가 가장 낮아 다음 결정이 필요한 화면이에요.

## 1. 화면별 결과

| 화면 | Before | After (재진단) | 스프린트 판정 (회차 점수) | PR |
|---|---|---|---|---|
| 기반(토큰·공용 UI·셸) | — | — | 통과 (차단 0 · E ≥ 7) | [#85](https://github.com/insu12021202/escape-log/pull/85) |
| 목록 `list` | 4.7 | **7.6** | ✅ 통과 8.0 (7.4 → 7.6 → 8.0) | [#86](https://github.com/insu12021202/escape-log/pull/86) |
| 상세·공유 `detail` | 4.5 | **7.7** | ⚠ 미통과 7.9 (7.1 → 7.8 → 7.9) | [#87](https://github.com/insu12021202/escape-log/pull/87) |
| 리뷰 쓰기·수정 `create` | 4.7 | **6.9** | ⚠ 미통과 7.4 (6.6 → 7.0 → 7.4) | [#88](https://github.com/insu12021202/escape-log/pull/88) |
| 테마 찾기 `room-search` | 2.9 | **6.7** | ⚠ 미통과 7.1 (6.3 → 7.1 → 7.1) | [#89](https://github.com/insu12021202/escape-log/pull/89) |
| 프로필·작성자 `profile` | 4.1 | **7.1** | ⚠ 미통과 7.1 (6.8 → 7.0 → 7.1) | [#90](https://github.com/insu12021202/escape-log/pull/90) |
| 로그인 `login` | 4.0 | **7.9** | ✅ 통과 8.0 (7.1 → 7.8 → 8.0) | [#91](https://github.com/insu12021202/escape-log/pull/91) |
| 약관·개인정보 `policy` | 2.9 | **7.6** | ✅ 통과 8.0 (6.6 → 7.3 → 8.0) | [#92](https://github.com/insu12021202/escape-log/pull/92) |
| **평균** | **4.0** | **7.4** | 통과 3 / 7, 건너뜀 0 | |

- 통과 기준: 가중 평균 ≥ 8.0, 모든 기준 ≥ 7, 차단 0. 가중 평균 = (2A + 1.5B + C + 1.5D + E) / 7
- 재진단 점수가 스프린트 점수보다 조금 낮은 이유: 진단 모드는 계약 범위 밖(화면 간 비교, 남은 장식성)까지 봐요. 자세한 내용은 [audit-final.md](audit-final.md)에 있어요.
- 화면 간 일관성 평가는 6.7이에요. 데스크톱 본문 시작선과 경계 등급 반반 표현이 화면마다 달라요(아래 §3).

## 2. 자동으로 내린 결정과 이유 — 다시 봐 주세요

### 방향(시안) 선택
- **채택: "길 위의 기록"**(6.70). 여정(길)이 목록의 등뼈이고, 등급 색 레일·등급 사다리·데스크톱 3단 셸로 구성돼요.
- 기각한 시안도 다시 고를 수 있게 남겨 뒀어요(`.shots/direction/`, git 미포함).
  - **탈출 티켓**(5.70) — `.shots/direction/ticket/` (HTML + 캡처). "티켓" 카피가 용어 사전과 충돌하고 여정 선이 사라짐
  - **조용한 장부**(5.40) — `.shots/direction/ledger/`. 정체성이 약하고, 마스터-디테일이 라우트와 충돌할 위험
  - 다른 시안을 원하면 HTML을 열어 보고 `/redesign-direction`을 다시 실행하면 돼요.

### IA 변경 (기능·라우트는 그대로, 배치만 바꿈 — SSOT §7에 기록)
- 데스크톱(≥1024): 왼쪽 사이드 내비(내 기록·테마 찾기·프로필·리뷰 쓰기)
- 모바일: 헤더 오른쪽에 테마 찾기 진입. 로그아웃은 헤더에서 프로필 화면으로 옮김
- 공개 화면(로그인·약관) 공용 셸 `PublicLayout`. 약관·개인정보만 넓은 변형(`route.meta.wide`, 목차 + 문서 폭)
- 상세·공유·프로필·작성자·테마 찾기에 `meta.wide`(데스크톱 넓은 본문)
- 프로필 데스크톱 메뉴에서 "테마 찾기" 제외(사이드 내비와 중복). 모바일은 유지

### 토큰 결정
- 브랜드 `#11867a` → **`#17675a`**(진하게). 진단 공통 1위 문제였던 CTA 대비 AA 미달을 토큰 단에서 해결
- 선택 상태는 브랜드 연한 면(brand-50/500/700) 하나로 통일. 채운 브랜드는 주요 행동 전용
- 경계 등급(흙풀길·풀꽃길)은 두 색을 섞지 않고 반반으로 딱 끊어 표시
- 화면별 날값을 토큰으로 옮김(`--aside-width`, `--detail-aside-width`, `--form-max`, `--auth-width`, `--doc-width`, `--doc-shell`, `--radar-max` 등)

### 화면별로 판단한 것 (기능은 그대로)
- 프로필 길 분포 행 → 목록의 **기존** `?grade=` 필터 링크. 경계 단계는 속한 등급 전체로 연결되고, 접근 이름에 "전체"라고 밝혔어요
- 프로필 불러오기 실패 시 에러 상태 + 다시 시도. 기존에는 실패가 "기록 0개" 빈 상태로 보였어요
- 테마 찾기 행 관리 버튼(포스터·삭제)은 마우스 환경에서만 행에 올렸을 때 드러나요. 터치에서는 늘 보여요
- BaseSelect에 `disabled` prop 추가. 원래 비활성 의도가 전달되지 않던 것을 살렸어요

### 넣지 않은 것 (범위 밖이라 판단)
- 지역 빠른 필터 칩(테마 찾기), 로그인 화면 예시 기록 미리보기: SSOT에 없는 기능이거나 실제가 아닌 내용이에요
- 레이더를 품질/성향으로 나누기, 에러 종류별 aria-invalid 분리: 통계·검증 로직 변경이 필요해요

## 3. 남은 문제

### 데이터·스펙 결정이 필요한 것 (리디자인 범위 밖 → 후속 이슈)
- **목록 "최신순"이 날짜 순서와 어긋나 보임**: API가 created_at으로 정렬하는데 화면에는 visited_at이 보여요(`src/entities/review/api/index.ts:84,103`)
- **임시 저장 복원 시 고른 테마가 빔**: 임시 저장에 지점 id가 없어요
- **등급 쉬운 말 충돌**: "재밌었어요"가 필터에서는 꽃길, 작성에서는 풀꽃길이에요. SSOT에 둘 다 적혀 있어요

### 미통과 화면의 P1·P2
- **상세(7.9)**: 채운 CTA 둘(공유하기 + 탭 "리뷰 쓰기")이 경쟁해요. 수정하기가 사실 칸과 한줄평 사이를 끊어요. 공유 수신자 에러 상태에 앱으로 가는 길이 없어요
- **작성(7.4)**: 진행 막대·단계 원이 등급 언어와 따로 놀아요(B 6). 수정 화면 섹션 목록에 현재 표시가 없어요
- **테마 찾기(7.1)**: 삭제·사진 버튼이 늘 보이고 지점 삭제가 접기 화살표 옆에 붙어 있어요. "더보기"로 통합이 필요해요(direction §2.3). 데스크톱 2열 읽는 순서가 세로예요
- **프로필(7.1)**: 레이더가 품질·성향을 섞어요. 로그아웃이 흰 알약 하나로 떠 있어요. "최근 6개월" 빈 상태에 다음 행동이 없어요

### 화면 간 일관성 (6.7)
- 데스크톱 본문 시작선이 셋이에요(앱 셸 / 작성·수정 가운데 / 공개 셸 두 폭)
- 경계 등급 반반 기하가 노드·레일·칩마다 달라요. 로그인 모바일 사다리 방향이 반대예요
- 뒤로 링크 문구 3종, 확인 창 2형식, 상태 블록 폭·문구 규칙 차이

## 4. 확인 방법

- **전후 비교 페이지**: `C:\Users\admin\Desktop\projects\escape-log\.shots\final\compare.html` (기준선 → 최종, 98장)
  - 화면별 회차 비교: `.shots/<화면>/r3/compare.html` (list·detail·create·room-search·profile·login·policy)
- **실제 앱**: `http://localhost:5173`. 개발 서버를 켜 둔 상태이고, 작업 트리는 `feature/redesign-final`이에요
  - 실제 Supabase에 연결돼 있어요. 눌러 보는 것은 괜찮지만 쓰기(리뷰 저장 등)는 실제 데이터에 반영돼요
- **쌓인 PR (머지 순서)**: 각 PR은 앞 브랜치를 base로 해요. 앞 PR을 머지하면 다음 PR의 base가 바뀌어요(GitHub가 자동으로 갱신해요)
  1. [#83](https://github.com/insu12021202/escape-log/pull/83) `feature/redesign-autopilot` → `main`
  2. [#84](https://github.com/insu12021202/escape-log/pull/84) `feature/redesign-plan` → autopilot
  3. [#85](https://github.com/insu12021202/escape-log/pull/85) `feature/redesign-foundation` → plan
  4. [#86](https://github.com/insu12021202/escape-log/pull/86) `feature/redesign-list` → foundation
  5. [#87](https://github.com/insu12021202/escape-log/pull/87) `feature/redesign-detail` → list
  6. [#88](https://github.com/insu12021202/escape-log/pull/88) `feature/redesign-create` → detail
  7. [#89](https://github.com/insu12021202/escape-log/pull/89) `feature/redesign-room-search` → create
  8. [#90](https://github.com/insu12021202/escape-log/pull/90) `feature/redesign-profile` → room-search
  9. [#91](https://github.com/insu12021202/escape-log/pull/91) `feature/redesign-login` → profile
  10. [#92](https://github.com/insu12021202/escape-log/pull/92) `feature/redesign-policy` → login
  11. [#93](https://github.com/insu12021202/escape-log/pull/93) `feature/redesign-final` → policy
- 계약서와 점수표: `docs/redesign/sprints/*.md`, 화면 상태: `docs/redesign/screens.md`
