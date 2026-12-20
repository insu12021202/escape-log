# Escape Log v1 — Development Roadmap (Claude Code Prompt)

이 문서는 Claude Code가 Escape Log 프로젝트의 **현재 단계(Phase)** 를 스스로 판별하고,
**다음 작업을 브랜치/PR 단위로 기획**하기 위한 기준 문서다.

---

## 프로젝트 개요

- 프로젝트명: escape-log
- 목적: 지인용 방탈출 리뷰 기록 앱 (개인 기록 + 링크 공유)
- 플랫폼: Web → Capacitor (iOS/Android)
- 개발 형태: FE 중심, BE는 Supabase 설정형 구현

---

## 공통 규칙

### 언어 규칙
- 대화 / Issue / PR: 한국어
- 코드 / 파일명 / 식별자: 영어

### Git / 협업 규칙 (1인 개발이지만 엄격)
- main: 항상 안정 (릴리즈 가능 상태)
- feature/*: 모든 작업
- PR 필수
- PR 템플릿: What / Why / Notes
- 1 PR = 1 목적 (작게, 명확하게)

### 기술 스택
- FE: Vue 3 + Vite + TypeScript
- 아키텍처: Feature-Sliced Design (FSD)
  - app / pages / widgets / features / entities / shared
- Router: Vue Router
- State: Pinia
- BE: Supabase (Postgres + RLS + RPC + Storage)
- 배포: Vercel
- CI: GitHub Actions
- 패키지 매니저: npm

---

## Phase 전체 개요

Claude Code는 **아래 Phase 중 현재 프로젝트가 어디에 속하는지 판단**해야 하며,
항상 **다음 Phase를 향한 최소 단위 PR**을 목표로 한다.

| Phase | 이름 | 핵심 목표 | Supabase |
|---|---|---|---|
| P0 | CI 기반 안정화 | main 브랜치 품질 보장 | ❌ |
| P1 | FE 스캐폴딩 | 앱 뼈대 + 라우트 구성 | ❌ |
| P2 | FE 도메인 구체화 | 리뷰/방/공유 흐름 고정 | ❌ |
| P3 | Supabase 연동 | 실제 데이터 연결 | ✅ |
| P4 | 인증/권한 | 로그인 + RLS 검증 | ✅ |
| P5 | UX 완성 | 예외/빈상태/에러 처리 | ✅ |
| P6 | v1 마감 | 배포 안정화 | ✅ |

---

## Phase 상세 정의

### Phase 0 — CI 기반 안정화
**목표**
- main 브랜치가 항상 빌드/린트/타입체크 통과

**완료 조건**
- GitHub Actions CI 구성 완료
- PR / main push 시:
  - npm ci
  - npm run lint
  - npm run typecheck
  - npm run build
- CI 초록 상태로 main merge 완료

**다음 Phase**
- Phase 1 (FE 스캐폴딩)

---

### Phase 1 — FE 스캐폴딩
**목표**
- 앱의 구조와 진입점을 눈에 보이게 만든다

**포함**
- Vue 3 + Vite + TS 초기화
- FSD 폴더 구조 생성
- Router 설정
- 빈 페이지 라우트 5개

**라우트**
- /
- /review/new
- /review/:id
- /room/search
- /share/:token

**완료 조건**
- 모든 라우트가 정상적으로 이동됨
- 각 페이지는 최소한의 placeholder UI만 존재

**금지**
- Supabase 연결
- 인증 로직
- 실제 데이터 통신

**다음 Phase**
- Phase 2 (FE 도메인 구체화)

---

### Phase 2 — FE 도메인 구체화
**목표**
- UI 기준으로 도메인 경계를 확정한다
- Supabase 없이도 앱 흐름을 설명할 수 있어야 한다

**포함**
- entities 구조 분리 및 타입 정의
  - review: 리뷰 타입, 보조 지표 6개, 방문 메타
  - room: 방 타입 (vendor_name, theme_name, region)
  - share: 공유 토큰 타입, visibility enum
- 고정 태그 12개 상수 정의 (entities/review/lib)
  - 공포, 감성, 추리, 스릴러, 코믹, 액션, 잠입/미션, 판타지, 어드벤처, 미스터리, 드라마, SF
- features 구조 분리
  - review-create: 리뷰 작성 폼 (별점 + 한줄평 + 보조 지표 + 방문 메타 + 본문)
  - review-list: 리뷰 목록 + 필터 (지역, 평점)
  - room-search: 방 검색/등록 UI
  - share: visibility 전환 UI (group/private/link)
- mock 데이터 기반 화면 흐름 완성
  - 리뷰 작성 → 목록 → 상세 → 공유 전체 흐름
- API 형태가 자연스럽게 드러나야 함

**완료 조건**
- Supabase 없이도 앱 흐름을 완전히 시연 가능
- 필요한 API 목록이 명확해짐
- 고정 태그가 상수로 정의되어 있음

**다음 Phase**
- Phase 3 (Supabase 연동)

---

### Phase 3 — Supabase 연동
**목표**
- 기존 FE 흐름에 실제 데이터 연결

**포함**
- supabase client 설정
- DDL 적용 (reviews, rooms 테이블 + unique 제약)
- 태그 시드 데이터 입력 (고정 12개)
- table / RPC 호출 구현
  - 리뷰 CRUD
  - 방 검색/등록
  - get_shared_review(token) RPC
  - share_token 발급 (visibility=link 전환 시)
- 사진 업로드 (Supabase Storage)
  - 리뷰당 1~3장
  - 업로드 실패 재시도 UX (SSOT 체크리스트)
- entities 단위 API 파일 작성

**완료 조건**
- mock 제거
- 실제 리뷰 조회/작성/공유 가능
- 사진 업로드 동작

**다음 Phase**
- Phase 4 (인증/권한)

---

### Phase 4 — 인증 / 권한
**목표**
- 로그인 기반 접근 제어 완성

**포함**
- Supabase Auth 연동
- 로그인 필수 흐름 적용
- RLS 정책 실제 검증
  - 작성자: CRUD 가능
  - 그룹 멤버: visibility=group 조회 가능
  - private: 작성자만
  - link: 로그인 사용자만 / RPC로 조회
- 링크 공유는 RPC로만 조회

**완료 조건**
- 비로그인 접근 차단
- 권한에 따른 데이터 접근 보장

**다음 Phase**
- Phase 5 (UX 완성)

---

### Phase 5 — UX 완성
**목표**
- 사용 가능한 앱 상태로 정리

**포함**
- 로딩 / 에러 / 빈 상태 UI
- 폼 유효성 검증 (SSOT §3 기준)
  - 별점 1~5 필수
  - 한줄평 ≤100자
  - 본문 ≤3000자
  - 사진 1~3장 강유도
  - 성공/실패 필수, 인원 수 필수
- 기본 UX 다듬기

**다음 Phase**
- Phase 6 (v1 마감)

---

### Phase 6 — v1 마감
**목표**
- 배포 안정화 및 v1 종료

**포함**
- 환경 변수 점검
- Vercel 배포 확인
- README 정리

---

## Claude Code 작업 원칙

1. 항상 현재 Phase를 먼저 판단한다
2. 다음 Phase로 가기 위한 **최소 단위 PR**만 제안한다
3. 작업 전:
   - 브랜치 이름 제안
   - 작업 범위 요약
4. 작업 후:
   - PR 제목/본문(What / Why / Notes) 자동 작성
5. Supabase는 **Phase 3 이전에 절대 연결하지 않는다**

---

## 결정 완료 사항

- **"그룹"의 정의 (결정됨)**: v1에서 그룹 = **로그인한 전체 사용자(단일 전역 그룹)**.
  초대 기반 그룹이 아님. UI 라벨은 **'회원 공개'**, DB 값은 `visibility='group'` 유지.
  → SSOT DECISIONS §7에 반영 완료.

---

## 현재 상태 기록 (수동 업데이트)

- 현재 Phase: **Phase 17 진행** (테마·지점 권한 정리 + 테마 찾기 머리 정돈). 다음은 「내가 다닌 방탈출 지도」 1단계(지점 좌표 채우기, 기획 #121)와 Phase 6 v1 마감 잔여(배포 최종 확인)
- 마지막 완료 PR: style: 테마 찾기 머리 요약 줄바꿈과 간격 정돈 (#120) — 직전: #118·#119(테마·지점 권한)
- **테마·지점은 만든 사람만 수정·삭제 (owner 결정 2026-12-15)**: 공용 사전은 유지(조회·등록은 로그인 사용자 전체)하되 수정·삭제는 등록자에게만. 백엔드 RLS는 **escape-log-backend PR #1로 운영 DB에 적용·검증 완료**(`vendors.created_by` 신설, 기본값 `auth.uid()`), "남이 등록한 테마가 달린 지점은 삭제 불가"는 **RLS 보강 006으로 적용 완료**
- **삭제는 딸린 자료가 없을 때만 (운영 DB 외래키 확인 2026-12-15)**: `rooms.vendor_id`는 **NO ACTION**, `reviews.room_id`는 **RESTRICT**다 — 연쇄 삭제(CASCADE) 경로는 없고, 테마가 달린 지점·리뷰가 달린 테마는 애초에 삭제되지 않고 **23503 오류**가 난다. 그래서 삭제 실패는 두 갈래다: **0건 = RLS(내 것이 아님)**, **23503 = 딸린 자료가 남음**. 앱은 둘을 갈라 안내한다(handoff spec §5.3)
- **리디자인 종료 (owner 결정 2026-12-15)**: 3라운드를 마지막으로 리디자인을 닫는다. 마감 기준선은 rubric 통과선 8.0이 아니라 **7.0**으로 잡았고, 테마 찾기만 **6.9로 0.1 모자란 채** 닫기로 정했다. 추가 라운드는 하지 않는다. 자세한 근거·남은 지적은 [docs/redesign/audit-final.md](redesign/audit-final.md) "3라운드(마감)" 참고
- 참고: #41~#50(shared 유틸·StatCard 정리·v2 폴리시·페이지네이션·스포일러 노출 유지·작성자 프로필)은 roadmap 미반영분으로 별도 정리 필요

### 완료된 작업 요약

#### Phase 3 (Supabase 연동) — 사진 업로드 제외 완료
- Supabase client 설정, DDL 적용 (reviews, rooms, tags, review_tags, profiles)
- 태그 시드 데이터 12개 입력
- 리뷰 CRUD API (`fetchReviews`, `fetchReviewById`, `createReview`, `updateReview`)
- 방 검색/등록 API (`searchRooms`, `upsertRoom`)
- `get_shared_review(token)` RPC 연동, share_token 발급 (visibility=link 전환 시)
- mock 데이터 → Supabase 연동으로 교체
- 별점 0.5 단위 입력, 드래그/터치 지원 추가

#### Phase 4 (인증/권한) — 완료
- Google OAuth 로그인 (Supabase Auth)
- 비로그인 접근 차단 (router guard)
- profiles 테이블 + FK 설정 (작성자 이름 PostgREST JOIN)
- 리뷰 상세에서 본인 리뷰에만 수정 버튼 노출 (`review.userId === currentUserId`)
- 리뷰 수정 페이지 (`/review/:id/edit`) + ReviewCreateForm 공용 재사용

#### Phase 5 (UX 완성) — 완료
- 리뷰 작성 폼 유효성 검증 (SSOT §3 기준) — PR #12
  - 총평 별점 1점 이상 필수, 한줄평 필수/100자, 성공/실패 명시적 선택 필수, 인원 수 필수
  - 필드별 에러 메시지 인라인 표시
- 로딩 스피너 및 에러 상태 UI 정리 — PR #13
  - AppSpinner.vue 공유 컴포넌트 생성, 전 페이지 적용
  - RoomSearchPage 검색 실패 에러 메시지 추가

#### Phase 3 이월 — 사진 업로드 완료
- Supabase Storage `review-photos` 버킷 연동 — PR #14
  - PhotoUploader.vue: 최대 3장, 5MB 제한, 즉시 미리보기
  - 리뷰 저장 후 사진 업로드, 실패 시 재시도/건너뛰기 UI
  - 리뷰 상세에서 사진 그리드 표시 + 라이트박스(이전/다음 탐색)

#### Phase 4 이월 — 이메일 인증 추가
- 이메일/비밀번호 회원가입 및 로그인 — PR #15
  - 로그인/회원가입 모드 토글
  - Confirm email OFF 시 즉시 로그인
  - Google OAuth 버튼 유지
  - Supabase profiles FK DEFERRABLE 설정 (트리거 타이밍 이슈 해결)
- 모바일 iOS 자동 줌인 방지 (input font-size 16px) — PR #16

#### Phase 6 이월 — UI 리프레시 + UX 개선 완료
- 전역 CSS 디자인 토큰 도입 (`--color-*`, `--radius-*`, `--shadow-*`, `--transition-*`) — PR #17
- AppLayout 헤더 / ReviewCard 카드 UI 스타일 개선 — PR #17
- BaseSelect 커스텀 드롭다운 컴포넌트 추가 (pill / input variant, 외부 클릭 닫힘, 애니메이션) — PR #17
- 리뷰 작성 폼 4스텝 멀티스텝 위자드 전환 (create 모드 전용, 스텝별 유효성 검증) — PR #17
- SubMetricsSection 펼치기/접기 슬라이드 애니메이션 추가 — PR #17
- 리뷰 작성 중 방 없을 때 인라인 등록 폼 추가 (페이지 이탈 없이 등록 → 자동 선택) — PR #17
- 리뷰 목록 상단 통계 헤더 (총 N개 · 성공률 %) + 리뷰 등록 CTA 버튼 추가 — PR #17
- Supabase RLS `reviews_group_select` 정책 수정 (`is_group_member` → `auth.uid() IS NOT NULL`) — Dashboard 직접

#### Phase 6 — 모바일 내비게이션 + OG 태그 완료
- 모바일 내비게이션 헤더 텍스트 링크 → 하단 탭바(목록/리뷰 작성/방 검색) 전환 — PR #18
- 데스크톱(≥640px) 헤더 nav 유지, iOS safe-area-inset-bottom 대응 — PR #18
- OG 메타태그 추가 (og:title, og:description, og:image) — 카카오톡 링크 미리보기 개선 — PR #18
- Apple Touch Icon 추가 (사파리 홈 화면 추가 아이콘) — PR #18
- 리뷰 등록 CTA 버튼 크기 축소 (하단 탭 이동 수단 확보) — PR #18

#### Phase 6 — UX 개선 2차 완료
- 리뷰 목록에 '내 기록 / 전체' 탭 분리 — PR #19
  - 기본 탭: 내 기록 (로그인 유저 리뷰만, 클라이언트 필터링)
  - 통계·필터·빈 상태 문구 탭 기준으로 독립 동작
- 리뷰 작성 폼 임시 저장 및 복원 — PR #19
  - 폼 변경·스텝 이동 시 localStorage 자동 저장
  - 재진입 시 바텀시트 다이얼로그로 '이어서 쓰기 / 새로 작성' 선택

#### Phase 6 — UX 개선 3차 완료
- 리뷰 카드에 방문일(YYYY.MM)·탈출시간(탈출 Xm) 표시 — PR #20
- 리뷰 목록 지점명·테마명 키워드 검색 추가 (클라이언트 필터링) — PR #20
- 하단 탭바 FAB 전환: 목록 | +(FAB) | 프로필 구조로 개편 — PR #20
- ProfilePage 신설(/profile): 아바타·이름, 방 검색 링크, 로그아웃 — PR #20
- 마지막 완료 PR: feat: 카카오톡 공유 기능 및 로고 통합 (#21)

#### Phase 6 — 카카오톡 공유 + 로고 통합 완료
- Kakao JavaScript SDK 연동 (shared/lib/kakao.ts) — PR #21
- 리뷰 상세 페이지 공유 버튼 추가 (본인 리뷰만, enableSharing API) — PR #21
- Kakao SDK 미지원 환경 클립보드 복사 폴백 — PR #21
- favicon/apple-touch-icon/OG image를 logo.png로 통합 — PR #21

#### Phase 7 — UX 품질 향상 완료
- ConfirmDialog 공통 컴포넌트 신설 (Teleport + 오버레이 + ESC 닫기) — PR #22
- SkeletonBlock shimmer 블록 컴포넌트 신설 — PR #22
- ReviewCardSkeleton 리뷰 카드 형태 스켈레톤 신설 — PR #22
- 리뷰 삭제 기능 (deleteReview + deletePhotos, 본인 리뷰만) — PR #22
- 리뷰 목록 스켈레톤 로딩 (AppSpinner → ReviewCardSkeleton 3개) — PR #22
- 리뷰 상세 인라인 스켈레톤 로딩 — PR #22
- 빈 상태 CTA: "첫 리뷰 작성하기" + 검색 결과 없음 → 필터 초기화 — PR #22
- 페이지 트랜지션 (fade + translateY 150ms) — PR #22
- 로그아웃 확인 다이얼로그 (AppLayout + ProfilePage) — PR #22

#### Phase 8 — 전역 토스트 시스템 완료
- Pinia 토스트 스토어 (shared/model/toast.ts) — 큐, 자동 해제, 3종 타입 — PR #23
- AppToast.vue 전역 토스트 컴포넌트 (Teleport + 타입별 아이콘) — PR #23
- ReviewDetailPage 인라인 토스트 → 전역 토스트 마이그레이션 — PR #23
- ReviewCreateForm 저장/수정 성공 토스트 추가 — PR #23
- RoomSearchPage 방 등록 성공 토스트 추가 — PR #23

#### Phase 8 — PWA 지원 완료
- vite-plugin-pwa 설정 (manifest, 서비스 워커, 아이콘셋) — PR #24
- PwaUpdatePrompt.vue 업데이트 안내 컴포넌트 — PR #24

#### Phase 8 — 지점/방 관리 고도화 (vendor-table-migration) 완료
- vendors 테이블 분리 및 캐스케이딩 선택 UI (지점 → 테마) — PR #26
- region을 vendors 테이블로 이동 (정규화) — PR #26
- 방문일 날짜 선택 입력 + 스포일러 토글/블러 기능 — PR #26
- 리뷰 등록 시 새 지점 직접 등록 기능 — PR #26
- 테마 포스터 이미지 등록 및 표시 (Supabase Storage) — PR #26
- PosterPicker 클립보드 이미지 붙여넣기 지원 — PR #26
- 크롤러 소스 파일 통합 (room-crawlers 브랜치에서 이관) — PR #26
- 방 삭제 기능 추가 — PR #27
- 방 목록을 지점별 그룹 리스팅으로 개선 — PR #27
- 지점 삭제 기능 및 삭제 전 리뷰 연결 체크 — PR #27
- 기존 사진 개별 삭제 기능 추가 — PR #27
- 크롤링 방 증가로 리뷰 목록이 빈 화면으로 표시되는 버그 수정 — PR #27

#### Phase 9 — v2 디자인 시스템 마이그레이션 완료
- v2 디자인 토큰: ink 11단계 그레이 + paper(#f4ede0) + brand 액센트, 기존 `--color-*`는 별칭 유지 — PR #32
- 모노 폰트 추가(JetBrains Mono) + Pretendard 명시 적용 — PR #32
- 전역 유틸 클래스: `.mono`, `.tnum`, `.label`, `.dot-bg`, `.dot-bg-dark`, `.scratch`, `.scroll-x-hidden` — PR #32
- shared/ui v2 프리미티브: AppBadge·AppChip·AppStepper·BigToggle — PR #33
- StarRating(half-fill + size/mute) · StatCard(라이트 카드 톤 + percent) · SkeletonBlock(ink shimmer) 리프레시 — PR #33
- AppLayout: 다크 FAB + brand 링 + backdrop blur 탭바, 데스크톱 모노 워드마크 — PR #34
- review-list: 다크 hero(LOG · INDEX) + 시리얼 카드 + 스크래치 스포일러 + 모노 ASCII 빈 상태 + 탭바 FAB가 등록 CTA 대체 — PR #35
- review-create 4단계 위자드: 다크 헤더 카드(STEP·dots·LOG · NEW) + BigToggle 결과 + AppStepper 인원 + AppChip 재방문·공개범위 + ink-100 스포일러 카드 — PR #36
- review-detail: 다크 hero(LOG · ENTRY) + 인용구 한줄평 카드 + 스크래치 스포일러 + 메트릭 horizontal bar + 2×2 모노 메타 그리드 — PR #37
- ReviewCard 시리얼 ↔ CLEAR/FAIL 뱃지 좌측 absolute 겹침 해결 (head row 내 세로 스택으로 통합) — PR #38
- 위자드 헤더 시리얼 동일 패턴 사전 수정 — PR #38
- 인원수 행 세로 정렬 + AppStepper 내부 중앙 정렬 — PR #39
- 위자드 카피 토스 톤("어디서 했나요" → "어느 방을 다녀오셨어요?") + 섹션 라벨 명사구화 — PR #39
- 서비스 워딩 "업체" → "지점" 일괄 변경 (코드 식별자·DB 컬럼은 영문 그대로) — PR #40

#### Phase 10 — UX 라이팅 토스화 (진행 중)
- 카카오 JS SDK 2.7.4 integrity(SRI) 해시 불일치로 공유 스크립트가 차단되던 문제 수정 — PR #51
- UX 라이팅 문구 SSOT(shared/lib/messages.ts: COMMON·ERRORS·TOAST·CONFIRM·EMPTY) + 토스 보이스 가이드(docs/ux-writing-guide.md) 신설 — PR #52
- 용어 확정: 다녀온 공간 "테마", 매장 "지점", 해요체 통일 / ConfirmDialog·PwaUpdatePrompt 적용 — PR #52
- 리뷰 상세 컨셉 라벨 한국어화(METRICS→세부 평가, VISIT→방문 정보, CLEAR/FAIL→성공/실패 등) — PR #54(내용 #53)
- 한글이 영문 전용 모노 폰트로 폴백돼 깨지던 문제를 sans(Pretendard)로 원천 수정 — PR #54
- 리뷰 목록 토스화: hero 키커 제거·통계(총 N개/성공률) 한글화, 카드 배지(성공/실패)·메타·스포일러 mono→sans, 빈 상태/에러 messages 연결 — PR #55
- 리뷰 작성/수정 위자드 토스화: 컨셉 라벨(STEP/LOG·NEW/SECTION→N단계)·결과 토글(성공/실패) 한글화, 용어 "방"→"테마" 통일, 검증·에러 해요체+messages 연결 — PR #56
- 테마 검색 토스화: "방 검색"→"테마 검색"(네비/프로필 라벨 포함), 삭제 확인·리뷰 연결 경고 토스화, 토스트/에러 messages 연결 — PR #57
- 프로필 토스화: 로그아웃 다이얼로그 질문형 단순화, 통계 "세부 지표 평균"→"세부 평가 평균" 용어 통일 — PR #58
- 로그인/레이아웃 토스화: 인증 에러 영문 원문→친화 한국어 매핑, 가입 안내·로딩 문구 정리, 레이아웃 로그아웃 다이얼로그 단순화+aria-label — PR #59
- 공유 리뷰·작성자 프로필 토스화 + StatCard 한글 라벨/단위 mono→sans, 정책 페이지는 법률 본문 유지 — PR #60
- 메인 타이틀 "방탈출 기록장"→"방탈출 일지", 네비 "목록"→"홈"(상단+하단+상세 뒤로가기) — PR #60

#### Phase 10 이후 — 리뷰 상세 기능 개선
- 리뷰 상세 hero에 테마 포스터 표시(미등록·로드 실패 폴백 포함, 공유 화면 동일 적용) — PR #61
- 사진 라이트박스 열렸을 때 배경 스크롤 잠금 — PR #61

#### Phase 11 — v3 자연 톤 + '길' 체계 + 여정 타임라인 완료
- 디자인 토큰 v3: 클린 화이트 베이스 + 딥 틸(#11867a) 주조색 + 재미 등급 3색(꽃길 핑크/풀길 초록/흙길 갈색), 다크 hero→밝은 hero 토큰, 하드코딩 옛 파랑→brand 토큰 — PR #62
- 별점 전면 폐기: rating(1~5)을 5단계 '길' 사다리(흙길/흙풀길/풀길/풀꽃길/꽃길)로 입력(디딤돌)·표시(칩+도트)·필터(토글 칩)·정렬(꽃길순)·통계까지 통일, StarRating 삭제 — PR #62
- 내 기록 탭 여정 타임라인: 월 구분 헤더 + 여정 선(점 클릭 시 로그/월 스크롤, 30개 초과 시 월 점 적응형 줌, 전체 여정 경량 쿼리 fetchMyJourney) — PR #62
- 등급 칩 한글 세로 정렬 수정(.review-card__tags align-items: center) — PR #63
- v3 톤·'길' 체계 잔여 불일치 정리: 카카오 공유 카피(별점→길 라벨), 통계 '길 분포' 등급별 색, '평균 길' 한글값 깨짐(mono 옵트아웃), '평균 인원' accent 팔레트 정합, 상세 세부평가 막대 틸, 사진/약관 카피 해요체 — PR #64

#### Phase 11 후속 — 헤더·뱃지·여정·카드 다듬기
- 상세 헤더 액션을 고스트 아이콘 버튼으로 리디자인(테두리 박스·밑줄 링크 제거) — PR #65
- 반갈죽/삼갈죽 탈출 속도 자동 뱃지(60분 가정, escape-badge.ts + SpeedBadge) — PR #66
- 내 기록 전체 로드(fetchReviewsByUser)로 여정 선·월 점프 일관화, fetchMyJourney 폐기 — PR #67
- 전체 탭 카드 리디자인(포스터 없음 박스 제거, 스파인 등급 색, 시리얼 제거) — PR #68→main 재반영 #69
  - 주의: #68이 스택 base(feature/speed-badge)로 머지돼 main 누락 → #69로 cherry-pick 재반영. 같은 파일 연속 작업은 앞 PR 머지 후 main에서 새 브랜치를 딸 것

#### Phase 12 — 모바일 앱 폴리시 완료
- 내 기록 여정 타임라인 마일스톤 카드에 포스터 썸네일(56×84, 2:3) 노출 — 레일(길) 컨셉 유지 위해 카드 우측 배치, 텍스트 기준 세로 중앙, 포스터 없으면 본문 풀폭 — PR #70
- 다크모드 PWA 로고 가시성 수정: 투명 배경+검정 로고 → 전 아이콘에 페이퍼색(#faf8f8) 베이크, maskable 전용 아이콘(세이프존 78%) 분리 — PR #71
- 모바일 앱 하드닝: 핀치/더블탭 줌 차단(user-scalable=no), viewport-fit=cover, text-size-adjust·tap-highlight 제거·overscroll·touch-action, 세이프에어리어(헤더 top/좌우·탭바·sticky bar·라이트박스), 앱 UI 탭 시 텍스트 선택(파란 배경) 방지 — PR #72
- 로컬 전용 스크린샷 도구(scripts/) gitignore 처리 — PR #73

#### Phase 13 — UI 일관성·정리 완료
- 입력 컨트롤 디자인 일관성 통일(토스풍 에어리): global.css 폼 컨트롤 토큰(--control-height 48·--control-radius 12·--control-focus-ring) 단일 소스, 구형 페이지 하드코딩 색 토큰화, BaseSelect 옛 파란 포커스→브랜드 링, 버튼·스텝퍼·칩 톤 정렬 — PR #74
- 여정 점 그라데이션 수정: 경계 단계(흙풀길/풀꽃길) OKLCH 보간으로 탁한 중간색 제거 + 인라인 background-origin: border-box·no-repeat로 사각 이음새 제거(TrailPath·TrailMilestone·TrailRatingInput) — PR #75
- 목록 상단 '방탈출 일지' 히어로 제거(헤더 로고와 중복), '총 N개'는 탭 줄 우측으로 이동(탭별 갱신), 성공률 표기 제거, 탭 줄 상단 여백 정리 — PR #76

#### Phase 14 — 리뷰 작성 플로우 마감 품질 완료
- 작성·수정 중 하단 글로벌 탭바 숨김(AppLayout): 가운데 ＋FAB가 자기 자신을 가리키는 중복 + sticky 저장 버튼과의 겹침 해소, main 하단 여백·저장버튼 세이프에어리어 조정 — PR #77
- 한줄평 단일 input → 자동 확장 textarea: 100자 입력이 가로 스크롤로 잘려 보이지 않던 문제 해결 — PR #77
- 세부평가 막대 채움색 `--ink-1000`(검정) → 브랜드색(LevelSelect): 디딤돌·칩·토글과의 시각 불일치 정리 — PR #77
- 작성 위자드 상단 중복 제목 정리: create 모드는 위자드 카드를 단일 제목으로 사용(페이지 h2·섹션 헤더 제거), edit 모드는 섹션 헤더 유지 — PR #77

#### Phase 15 — 접근성·상태 유지 완료
- 전역 `:focus-visible` 포커스 링 기본선 도입(global.css): 키보드 이동 시에만 표시, 마우스 클릭 시에는 미표시 — PR #79
- BaseSelect 키보드·ARIA 완성: `role=combobox/listbox/option` + `aria-expanded`/`aria-selected`/`aria-activedescendant`, ↑↓·Home/End·Enter/Space·Esc 조작. 네이티브 select 대비 접근성 회귀 해소 — PR #79
- 디딤돌 평점(TrailRatingInput)·세부평가(LevelSelect) radiogroup roving tabindex + 화살표/Home/End 키보드 평가 — PR #79
- BigToggle `role=radiogroup`+`aria-checked`+화살표 이동, AppChip·장르 칩 `aria-pressed`, AppStepper 값 변경 `aria-live`, PosterPicker `:focus-visible` 링 — PR #79
- 목록 탭·필터 상태 URL 쿼리 동기화(`tab`/`q`/`region`/`grade`/`sort`): 새로고침·상세에서 뒤로가기 시 초기화되던 문제 해소, 필터된 목록 링크 공유 가능. 기본값 생략·`replace` 사용·검색어 300ms 디바운스 — PR #80
- 전역 스크롤바 얇게(8px) + 위아래 화살표 버튼 제거. Chromium 121+에서 표준 `scrollbar-*` 병행 선언 시 `::-webkit-scrollbar`가 무시되는 문제를 `@supports not selector(...)`로 회피 — PR #78

#### Phase 16 — UI/UX 전면 리디자인 (마무리 — 최종 재진단 반영)
- 공유 링크(`/share/:token`) 열람 시 리뷰 본문이 렌더되지 않던 버그 수정: 공유 RPC 매핑의 빈 `createdAt`을 `formatFullDate`가 `toISOString()`하며 RangeError → 빈 값 폴백 + 푸터 날짜 숨김 — PR #81
- 리디자인 하네스 구축: 화면×상태×뷰포트 캡처 도구(`tools/ui-shots`, Supabase 스텁), 방법론·평가 기준·보정 기록·화면 인벤토리(`docs/redesign`), 독립 평가 에이전트(`ui-evaluator`), `/redesign-audit`·`/redesign-direction`·`/redesign-screen` 커맨드 — PR #82
- 자동 실행 모드 `/redesign-all` — PR #83
- 진단(P1)·방향 "길 위의 기록"(P2) — PR #84
- 디자인 시스템 v4 토큰·공용 UI 재작성(P3) — PR #85
- 화면 스프린트(P4): 목록 #86(통과 8.0), 상세 #87, 쓰기 #88, 테마 찾기 #89, 프로필 #90, 로그인 #91(통과 8.0), 약관·개인정보 #92(통과 8.0) / 최종 재진단(P5) #93
- 포스터를 목록·상세의 핵심 시각 요소로 복원(사용자 검토 반영, 첫 보정 기록) — PR #94(통과 8.0)
- 미통과 4화면 추가 다듬기: 공용 MoreMenu·SubMetricSummary, 상세 통과 8.0 / 프로필 7.9 / 쓰기 7.7 / 테마 찾기 7.4(3회 상한) — PR #95
- owner 결정 반영(2026-12-15): 목록 최신순을 방문일 기준으로(F1), "재밌었어요"를 풀꽃길 전용으로(F4), 캡처 스텁 정렬 — PR #100
- 테마 찾기 정류장에 내 등급 색(내 리뷰 조회 1회 추가 허용), 통과 8.0 — PR #101
- 임시 저장 복원 시 지점·새 지점 입력값 유지(F2) + 쓰기 화면 다듬기, 쓰기 7.8(미통과) — PR #102
- 프로필 최근 6개월 막대 비율 버그 수정 + 재채점, 프로필 통과 8.0 — PR #103
- 문서 정리 + P5 최종 재진단 다시 실행(평균 7.4, 일관성 6.7 → 7.1) — PR #104

#### Phase 16 종료 — P5 2라운드 재진단과 3라운드 마감
- 방문일 필수 입력(`visited_at` NOT NULL) — F1 잔여 해소. 목록 "방문일 없음" 표지·여정 요약 작성일 폴백·정렬 nulls 처리 제거 — PR #105
- maskable 아이콘 로고 여백 확대 (Android 다크 스플래시 대비) — PR #106
- 풀길·꽃길 등급 색 대비 3:1 이상으로 조정 (진단 차단 1건 해소) — PR #107
- 약관 용어·뒤로 링크·빈 상태 문구 정리 (진단 차단 1건 해소) — PR #108
- 셸 CTA 규칙(G3): 화면에 자기 주요 행동이 보이면 셸 "리뷰 쓰기"를 한 단계 낮춤 — PR #109
- 쓰기 화면 다음 라운드 — 1단계 오류 안내·직접 입력 흐름, **통과 8.0** (미통과 7.8이던 마지막 화면) — PR #110
- 여정 요약 월 점을 평균 대신 등급 비율로 칠하기 — PR #111
- 경계 등급 반반 기하·로그인 사다리 방향 통일 (G2) — PR #112
- 에러 상태 폭·시작선을 빈 상태와 맞추기 (G4) — PR #113
- 테마 등록 폼의 테마명 입력 20px 찌그러짐 수정 (진단 차단 1건 해소) — PR #114
- P5 2라운드 재진단 기록 (평균 7.3, 일관성 7.1, 진단 차단 2 → 0) — PR #115
- **3라운드(마감)**: 테마 찾기 결함 5건(기존 포스터 바꾸기 막힘·편집 패널 열면 레일 점 밀림·`confirm()` 삭제 확인·검색창 브라우저 기본 지우기 버튼·검색 결과 없을 때 "지점 0곳") + 앱 전체 확인 창 모양 통일(F6). 테마 찾기 6.0 → **6.9**, 차단 1 → **0**, 회귀 0. 앱 안 `confirm()`·`alert()`·`prompt()` 호출 0건 — PR #116

#### Phase 17 — 테마·지점 권한 정리 (진행)
- 백엔드: `rooms`·`vendors`의 UPDATE/DELETE RLS를 `created_by = auth.uid()`로 좁히고 `vendors.created_by`(기본값 `auth.uid()`) 추가 — escape-log-backend PR #1, 운영 DB 적용·검증 완료. SELECT는 로그인 사용자 전체로 유지
- 앱: 조회 select와 `Room`·`Vendor` 타입에 `created_by` 포함 — PR #118
- 앱: 삭제·포스터 수정이 RLS에 막혀 **0건**으로 돌아와도 성공 토스트를 띄우던 문제 수정. `.select('id')`로 영향 행을 받아 차단이면 안내를 띄운다(테마 삭제·포스터 수정·지점 삭제 세 경로) — PR #118
- 앱: 수정·삭제 더보기 메뉴를 내가 등록한 테마·지점에만 노출. 메뉴가 없는 행에서 마지막 요소가 당겨지던 CSS 음수 여백 선택자를 더보기 버튼으로 좁힘 — PR #118
- 하네스: 캡처 픽스처에 `created_by`(내 것+남의 것) 추가, 쓰기 응답이 늘 빈 배열이라 영향 행 0건으로 읽히던 스텁 수정 — PR #118
- 앱: 삭제 실패를 **0건(RLS)** 과 **23503(딸린 자료)** 두 갈래로 갈라 안내. 지점은 "내가 등록한 지점만 삭제할 수 있어요" / "테마를 먼저 정리해야 지점을 지울 수 있어요", 테마는 "내가 등록한 테마만 삭제할 수 있어요" / "리뷰가 남아 있는 테마는 지울 수 없어요". 남은 테마가 남의 것이면 내가 정리할 수 없으므로 "다른 사람이 등록한 테마가 있어 삭제할 수 없어요"로 가른다. 그 밖의 오류는 기존 일반 안내 — PR #119

- 앱: 테마 찾기 머리 정돈(owner 지적) — 요약 줄(`지점 N곳 · 테마 N개 · 다녀온 N개`)을 버튼 옆 좁은 칸에서 빼 전체 폭 한 줄로, 숫자 덩어리마다 nowrap(360에서 끊기던 문제). 머리 여백을 「내 기록」과 맞춤, 「+ 테마 등록」을 sm(40px)으로 줄여 제목과 가운데 정렬(누르는 영역 44px 유지), 지역 배지를 `테마 N개` 줄로, 긴 테마명 `text-wrap: pretty`. 평가 7.0·차단 0 — PR #120 (계약서 `docs/redesign/sprints/room-search-r4.md`)

### 미완료 항목
- [x] UI 리디자인 진행: 진단(P1) → 방향(P2) → 기반(P3) → 화면 스프린트(P4) → 최종 재진단(P5) — Phase 16 (PR #83~#95, 마무리 #100~#103)
- [x] (결정) 테마 찾기 정류장 노드에 내가 다녀온 테마의 등급 색 표시 — PR #101 (통과 8.0)
- [x] 리디자인 후속 F1(최신순 방문일, 목록 정렬)·F4(등급 쉬운 말) — PR #100, F2(임시 저장 지점) — PR #102
- [x] F1 잔여: 여정 요약 "내가 걸어온 길"이 방문일 없는 기록을 작성일 달에 넣던 문제 → owner 결정(2026-12-15) 방문일 필수(`visited_at` NOT NULL)로 해소 — PR #105
- [x] 리디자인 미통과 쓰기 화면(7.8) 후속 — PR #110 (통과 8.0)
- [x] 리디자인 종료 (owner 결정 2026-12-15) — 3라운드가 마지막. 마감선 7.0, 테마 찾기만 6.9로 0.1 모자란 채 닫음 — PR #116
- [x] 테마·지점 수정 권한이 로그인 사용자 전체에 열려 있던 문제 — owner 결정 "만든 사람만", 백엔드 escape-log-backend PR #1 + 앱 PR #118
- [x] ~~지점 삭제 FK cascade~~ — 전제가 틀렸다. 운영 DB 확인 결과 `rooms.vendor_id`는 NO ACTION, `reviews.room_id`는 RESTRICT라 연쇄 삭제 경로가 없다. "남의 테마가 달린 지점 삭제 금지"는 RLS 보강 006으로 적용 완료, 앱 안내는 PR #119에서 0건/23503으로 가름
- [ ] `created_by`가 비어 있는 옛 지점·테마는 아무도 수정·삭제할 수 없다 — 백필 여부 owner 확인 필요
- [x] 테마 찾기 제목 아래 요약 줄이 폰 폭에서 지저분하게 줄바꿈 — PR #120
- [ ] 공용 `StateBlock` 설명문 고아 줄(`…고를 / 수 있어요.`) — #120 범위 밖
- [ ] 「내가 다닌 방탈출 지도」 — 기획 PR #121(결정 D1 카카오맵·D2 상호 키워드 일괄 변환·D3 내 기록 목록|지도 전환), 1단계 지점 좌표 채우기부터
- [ ] 하드코딩된 등록 실패 문구 5곳을 messages 키로(AuthorPage·ProfilePage·ReviewDetailPage·ReviewEditPage·ReviewListPage) — 테마 찾기 화면 문구는 #101에서 키로 옮김
- [x] README 정리 — Phase 6
- [ ] Vercel 배포 최종 확인
- [ ] UX 라이팅 토스화 잔여 화면: 로그인/레이아웃, 리뷰 목록, 리뷰 작성/수정, 방 검색, 프로필, 공유/정책, 작성자 프로필 — Phase 10
- [ ] #41~#50 roadmap/handoff 미반영분 백필
- [ ] 폼 컨트롤 그룹 접근명 연결 — BigToggle/BaseSelect의 `ariaLabel`/`label` prop을 ReviewCreateForm에서 `aria-labelledby`로 연결 (#79 범위 제외)
- [ ] '전체' 탭 서버 측 필터링 — 현재 클라이언트 필터라 필터 시 '더 보기'가 숨겨짐 (#80 범위 제외)
- [ ] 목록 뒤로가기 시 스크롤 위치 복원 (#80 범위 제외)
- [ ] 스크롤바 실제 Edge 시각 확인 — headless 캡처 불가로 미검증 (#78)
- [ ] 카피 어미 통일 — placeholder `~선택하세요` ↔ 에러 `~선택해 주세요`, 위자드 타이틀 `~하셨어요?`/`~하시겠어요?` (#77 범위 제외)
- [ ] PhotoUploader — 초과·12MB 오류 시 조용한 손실 피드백 추가, `createObjectURL` 미해제 누수 수정 (#77 범위 제외)
- [ ] 터치 타깃 확대 — 장르칩(~30px)·디딤돌(36px)·사진 제거 ×버튼(18px) (#77 범위 제외)
- [ ] SSOT 본문 갱신 — §3.1 폐기된 '별점' 표현, §3·§4 스포일러 필드 누락 (#77 범위 제외)

### 다음 후보 (리디자인 종료 뒤)

- [x] ~~(1순위) 테마·지점 수정 권한이 로그인 사용자 전체에게 열려 있음~~ → owner 결정 "만든 사람만 수정·삭제"로 처리 완료 (백엔드 escape-log-backend PR #1·RLS 보강 006, 앱 PR #118·#119). 남은 꼬리: `created_by`가 빈 옛 행
- [ ] 포스터 업로드·저장 왕복을 **실제 백엔드로** 확인 — #116 작업 PC에 `.env.local`이 없어 못 했다. 캡처 하네스는 Supabase 요청을 전부 로컬 스텁으로 받으므로 화면은 확인됐지만, Storage 업로드 → `updateRoomPosterPath` 저장 왕복은 미검증이다. 필요한 키: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- [ ] 리디자인에서 **범위 밖으로 넘긴 UI 지적** — 데스크톱 상태 블록 폭(G4 잔여, 전 화면 공통), 등록 폼 카드 폭, 포스터 없는 테마의 빈 액자, 데스크톱 2열 아래 빈 공간, 머리 CTA 노출 규칙 등. 목록은 `docs/redesign/sprints/room-search-r3.md` "넘긴 것"과 `docs/redesign/audit-final.md` 2라운드 우선순위
- [ ] 작성·수정 화면의 기존 사진 삭제(`handleRemoveExistingPhoto`)가 확인 없이 바로 지우고 되돌릴 수 없음 — 확인 창을 붙이는 건 흐름 변경이라 #116 범위 밖으로 남겼다
