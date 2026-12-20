# 기획 — 「내가 다닌 방탈출 지도」

> 상태: **결정 완료 · 1단계(지점 좌표) 착수** · 작성 2026-12-20 · owner 결정 2026-12-20
> 목표: 내가 후기를 남긴 테마의 **지점(매장) 위치**를 지도에 핀으로 보여 준다.
> owner 결정: **D1 카카오맵 · D2 상호 키워드 검색 일괄 변환 + 애매한 것만 owner 확인 · D3 「내 기록」 위 목록|지도 전환** (6장). 구현 PR에서 SSOT 결정 로그에 옮긴다.

와이어: [화면](visited-map/wire-map.png) · [흐름](visited-map/wire-flow.png)

![지도 화면 와이어](visited-map/wire-map.png)
![화면·좌표 흐름](visited-map/wire-flow.png)

---

## 1. 현재 데이터 구조 (2026-12-20 확인)

| 위치 | 확인한 것 | 결론 |
|---|---|---|
| `supabase/migrations/20261215000000_baseline.sql` `vendors` | `id, name, region, created_at` (+ 앱 타입에는 `created_by`) | **주소·좌표 컬럼 없음.** `region`은 `강남`·`홍대` 같은 동네 이름뿐 |
| 같은 파일 `rooms` | `id, theme_name, vendor_id, poster_path, created_by, created_at` | 위치 정보 없음. 위치는 지점 단위로 두면 된다 |
| `reviews` | `room_id, visited_at, overall_rating, success …` | 필터 재료(기간=`visited_at`, 평점=`overall_rating`→꽃길/풀길/흙길, 성공 여부)는 이미 있다 |
| `escape-log-backend/sql/001_schema.sql` | 옛 스키마(`rooms.vendor_name/region` 텍스트) | 운영과 다르다. **참고용일 뿐이고 기준은 이 레포의 `supabase/migrations`** |
| `supabase/functions/crawl-keyescape` | 키이스케이프 지점 목록(이름·지역)만 수집 | 주소는 모으지 않는다 |
| 테마 찾기 화면(`/room/search`) | 지점→테마 목록. 상단 지도 아이콘(`MapIcon`)으로 들어가지만 **지도를 쓰지 않는다** | 지도 SDK·위치 코드는 앱 어디에도 없다 |
| `src/shared/lib/kakao.ts`, `index.html` | 카카오 JS SDK(공유용)와 `VITE_KAKAO_JS_KEY`를 이미 쓴다 | 카카오 디벨로퍼스 앱이 이미 있다 → 지도도 같은 앱에서 켤 수 있다 |

참고: baseline 마이그레이션의 `vendors` RLS는 `update using (true)`인데, SSOT §5.2와 앱 타입은 "등록한 사람만 수정"을 전제로 한다. 운영 DB 쪽이 마이그레이션보다 앞서 있으니, 좌표 컬럼 마이그레이션을 쓰기 전에 운영 스키마를 한 번 덤프해 맞춰야 한다.

## 2. 화면 흐름

**진입점(권장안)**: 「내 기록」 머리에 `목록 | 지도` 전환을 둔다. URL은 `/?view=map` (뒤로 가기·공유가 자연스럽고 새 라우트가 필요 없다). → 결정 D3

1. **지도 화면**
   - 내 리뷰를 지점별로 묶어 **지점당 핀 1개**. 핀 색은 그 지점에서 남긴 최고 등급(꽃길/풀길/흙길) — 기존 여정 선·점 색 체계를 그대로 쓴다.
   - 줌아웃 시 **클러스터**(원 안에 지점 수). 클러스터를 누르면 그 범위로 확대.
   - 처음 화면은 내 핀이 모두 보이는 범위(bounds)로 맞춘다. "내 위치" 버튼은 넣지 않는다(위치 권한·개인정보 고지 부담, 목표와 무관).
   - 좌표가 없는 지점은 핀을 만들지 않고, 하단에 `위치를 모르는 지점 N곳은 지도에 없어요 · 목록 보기`로 알린다(숫자를 숨기지 않는다).
2. **핀을 누르면 — 지점 카드(하단 시트)**
   - 지점명, 지역 배지, `다녀온 테마 N개`, 주소 한 줄.
   - 그 지점에서 내가 쓴 테마 행(포스터·테마명·등급·방문일) → 누르면 기존 `/review/:id`.
   - 데스크톱(≥1024)은 시트 대신 지도 오른쪽 패널(기존 `wide` 레이아웃의 우측 패널 자리).
3. **필터** (지도 위 칩 한 줄, 「내 기록」 필터와 같은 값 체계)
   - 기간: 전체 / 올해 / 최근 6개월 / 직접 선택(`visited_at`)
   - 지역: `vendors.region` 값 목록
   - 등급: 꽃길 / 풀길 / 흙길(평점에서 파생 — `trail-grade.ts`)
   - (선택) 성공만
   - 필터 결과 0건 → 지도는 그대로 두고 빈 상태 문구 + `필터 지우기`.

범위 밖(이번 기획): 남의 지도·작성자 페이지 지도, 공유 링크 지도, 길찾기, 아직 안 간 테마 핀.

## 3. 지도 제공자 비교

| | 카카오맵 JS API | 네이버 지도 (NAVER Cloud Maps) | Leaflet + OpenStreetMap | Google Maps |
|---|---|---|---|---|
| 키 | JS 키(이미 보유) + 콘솔에서 **카카오맵 사용 설정** + 웹 도메인 등록 | NCP 가입 + **결제수단 등록** + Client ID | 키 없음 | 결제 계정 + API 키 |
| 무료 한도 | 앱별 무료 쿼터, 초과 시 429. **2026-07-21 이후 새로 활성화한 앱은 무료 제공 방식이 바뀌었다** — 기존 앱의 쿼터는 유지된다고 공지됨. 정확한 수치는 콘솔 [통계 > 쿼터]에서 확인 필요 | 2024-09 요금 변경 공지 이후 무료 이용량 정책이 바뀌었다. 정확한 수치는 콘솔 요금 페이지에서 확인 필요 | 타일 서버 사용 정책(대량 트래픽 금지). 지오코딩(Nominatim) 초당 1건 제한 | 2025-03부터 SKU별 월 무료 호출 |
| 주소→좌표 | 로컬 API(주소 검색·**키워드 장소 검색**) — REST 키, 서버에서 호출 | Geocoding API — 비밀키 필요, 서버에서 호출 | Nominatim — 한국 도로명·상호 검색 약함 | Geocoding API |
| 한국 주소·상호 정확도 | 높음. 상호("키이스케이프 강남점")로 바로 찾힌다 | 높음 | 낮음(상가 건물·상호 누락 잦음) | 중간(국내 지도 데이터 제한) |
| Vue 연동 | 스크립트 `?autoload=false&libraries=clusterer` 로드 → `kakao.maps.load()` → 컴포저블 하나로 감싸면 된다. **클러스터러 내장** | 스크립트 로드 후 비슷. 클러스터는 공식 예제 코드 복사(라이브러리 아님) | npm 패키지, 가장 쉬움. 클러스터는 플러그인 | 공식 로더 패키지 |
| 이 앱과의 궁합 | 카카오 공유를 이미 써서 방침에 Kakao가 이미 있다(용도에 "지도 표시"만 추가) | 새 업체 추가 → 방침 갱신 필요 | 새 업체 추가 | 새 업체 추가 |

**권장: 카카오맵.** 이미 같은 카카오 앱을 쓰고 있고, 우리 데이터에 주소가 없어 "상호 이름으로 장소 찾기"가 필요한데 그게 가장 정확하다. 클러스터러도 내장이라 추가 라이브러리가 없다(CLAUDE.md "UI 라이브러리 금지"와도 맞다).
주의: 쿼터 수치와 "카카오맵 사용 설정" 절차는 콘솔에서 직접 확인해야 한다(이 문서 작성 중 계정 가입·키 발급은 하지 않았다).

출처: [카카오 쿼터 안내](https://developers.kakao.com/docs/latest/ko/getting-started/quota), [카카오맵 공통 안내](https://developers.kakao.com/docs/latest/ko/kakaomap/common), [무료 쿼터 정책 공지(데브톡)](https://devtalk.kakao.com/t/api-notice-on-new-kakao-map-api-features-and-free-quota-policy/150222/3), [NCP Maps 개요](https://guide.ncloud-docs.com/docs/maps-overview), [NCP Maps 요금 변경 공지](https://www.ncloud.com/support/notice/all/1796), [Google Maps 2025-03 변경](https://developers.google.com/maps/billing-and-pricing/march-2025?hl=ko)

## 4. 좌표 확보

### 저장 위치 — `vendors`에 컬럼 추가

```sql
alter table public.vendors
  add column address text,              -- 도로명 주소(카드 표시용)
  add column lat double precision,
  add column lng double precision,
  add column place_id text,             -- 카카오 장소 id(재검증·중복 판별)
  add column geo_status text not null default 'pending'
    check (geo_status in ('pending','ok','needs_review','not_found')),
  add column geocoded_at timestamptz;
```

- 지점 하나에 위치 하나라 `rooms`가 아니라 `vendors`에 둔다. 리뷰 쪽은 `rooms → vendors` 조인으로 가져온다.
- PostGIS는 필요 없다(내 핀 수십~수백 개를 클라이언트에서 그린다).

### 일괄 변환 (1회)

- Edge Function `geocode-vendors` (서비스 롤, 카카오 **REST 키는 Supabase secret** — 프런트에 노출하지 않는다).
- `geo_status='pending'`인 지점마다 키워드 장소 검색 `"{name} {region} 방탈출"` 호출.
  - 후보 1개(또는 카테고리·이름이 확실히 일치하는 1개) → `ok`로 저장.
  - 0개 → `not_found`, 2개 이상 애매 → `needs_review`. 지도에서는 빼고 "위치를 모르는 지점"으로 센다.
- 지점 수가 수십~수백 개라 쿼터 부담은 거의 없다. 초당 호출 수만 천천히(예: 5건/초).
- `vendors` 수정은 "등록한 사람만"(RLS)이므로 클라이언트가 아니라 서비스 롤 함수가 쓴다.

### 새 지점

- 2단계: 테마 등록 폼에서 새 지점을 입력할 때 카카오 장소 검색 결과에서 고르게 한다 → 좌표가 처음부터 붙는다.
- 그 전까지는 새 지점은 `pending`으로 들어오고, 위 함수를 주기적으로(또는 insert 트리거→큐) 돌린다.

## 5. 단계별 작업 범위

| 단계 | 내용 | 규모 | PR |
|---|---|---|---|
| 0. 결정 | ~~D1~D3 결정~~(완료 2026-12-20), 카카오 콘솔에서 지도 사용 설정·도메인 등록·쿼터 확인(owner) | — | 없음 |
| 1. 데이터 | 운영 스키마 덤프로 마이그레이션 정합 → `vendors` 위치 컬럼 마이그레이션 → `geocode-vendors` 함수 + 1회 실행 → `needs_review` 수동 정리 | S~M (1~2일) | `feat(entities): 지점 위치 컬럼과 일괄 좌표 변환` |
| 2. 지도 MVP | `shared/lib/kakaoMap.ts`(SDK 로더 컴포저블), `features/visited-map`(핀·클러스터·지점 카드), 「내 기록」 `목록 | 지도` 전환, 빈·로딩·오류·좌표 없음 상태, 캡처 화면 추가(`screens.mjs`는 지도 타일을 스텁 처리) | M (2~3일) | `feat(review-list): 내가 다닌 방탈출 지도` |
| 3. 필터 | 기간·지역·등급(+성공) 칩, URL 쿼리 동기화 | S (1일) | `feat(review-list): 지도 필터` |
| 4. 새 지점 좌표 | 테마 등록 폼에 장소 검색 선택 | M (1~2일) | `feat(room-search): 지점 등록 시 장소 선택` |
| 공통 | 개인정보처리방침(위치 표시 목적, 카카오 위탁 범위) 문구 확인, 리디자인 하네스 평가 | S | 각 PR에 포함 |

## 6. 결정 (owner, 2026-12-20)

| | 결정 | 따라오는 것 |
|---|---|---|
| **D1 지도 제공자** | **카카오맵** | 기존 카카오 앱에서 카카오맵 사용 설정 + 웹 도메인 등록. 좌표 변환은 같은 앱의 **REST API 키**(Supabase secret) |
| **D2 좌표 확보** | **상호 키워드 검색으로 일괄 변환 + 애매한 것만 owner 확인** | `geo_status`의 `needs_review`·`not_found`를 owner가 보고 고른다. 결과는 "확실 / 애매(후보 1~3개·주소)" 표로 보고 |
| **D3 진입점** | **「내 기록」 머리의 `목록 | 지도` 전환** (`/?view=map`) | 새 라우트 없음. 상단 지도 아이콘(테마 찾기)은 그대로 |

검토했던 선택지(기록용)


**D1. 지도 제공자**
- (A) 카카오맵 — **채택**. 이미 쓰는 카카오 앱, 상호 검색 정확, 클러스터러 내장
- (B) 네이버 지도 — 정확도는 비슷하지만 NCP 가입·결제수단 등록, 방침에 업체 추가
- (C) Leaflet + OSM — 키·비용 없음, 대신 한국 상호 좌표 품질이 낮아 수동 보정이 많다

**D2. 좌표 확보 방식**
- (A) 상호 키워드 검색으로 일괄 변환 + 애매한 것만 수동 확인 — **채택**
- (B) 지점마다 owner가 주소를 직접 입력 → 주소 검색으로 변환(정확하지만 손이 많이 간다)
- (C) 일괄 변환 없이, 앞으로 등록하는 지점만 장소 선택(기존 지점은 지도에 안 나온다)

**D3. 진입점**
- (A) 「내 기록」 머리의 `목록 | 지도` 전환(`/?view=map`) — **채택**. 내 기록을 보는 다른 방법이라 같은 자리에 둔다
- (B) 상단 지도 아이콘을 지도 화면으로 바꾸고, 「테마 찾기」는 다른 아이콘으로 옮긴다(아이콘 뜻과 맞지만 기존 사용자 동선이 바뀐다)
- (C) 별도 라우트 `/map` + 프로필 메뉴 항목
