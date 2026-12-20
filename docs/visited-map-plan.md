# 기획 — 「내가 다닌 방탈출 지도」

> 상태: **결정 완료 · 1단계(지점 좌표) 착수** · 작성 2026-12-20 · owner 결정 2026-12-20
> 목표: 내가 후기를 남긴 테마의 **지점(매장) 위치**를 지도에 핀으로 보여 준다.
> owner 결정: **D1 네이버 지도(2026-12-20 카카오맵에서 변경) · D2 상호 키워드 검색 일괄 변환 + 애매한 것만 owner 확인 · D3 「내 기록」 위 목록|지도 전환** (6장). 구현 PR에서 SSOT 결정 로그에 옮긴다.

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
| `src/shared/lib/kakao.ts`, `index.html` | 카카오 JS SDK(공유용)와 `VITE_KAKAO_JS_KEY`를 이미 쓴다 | 공유 전용. 지도는 네이버로 정해져(D1) 이 SDK와 무관하다 |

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

## 3. 지도 제공자 — 네이버 (D1, owner 결정 2026-12-20)

처음 기획은 카카오맵을 권장·채택했으나 **owner가 2026-12-20 네이버로 바꿨다.** 결정 메모에 사유가 따로 적혀 있지 않아 여기서 추정하지 않는다. 바뀌면서 따라오는 것만 적는다.

### 쓰는 키 두 가지 (서로 다른 콘솔)

| 용도 | 서비스 | 키 | 쓰는 곳 |
|---|---|---|---|
| 상호 → 좌표 (1단계 일괄 변환, 4단계 새 지점) | **네이버 개발자센터** 「검색 > 지역」 API | Client ID + Client **Secret** | 서버·로컬 스크립트에서만(`NAVER_SEARCH_CLIENT_ID`, `NAVER_SEARCH_CLIENT_SECRET`). 프런트에 넣지 않는다 |
| 지도 표시 (2단계) | **네이버 클라우드 플랫폼(NCP) Maps** — Web Dynamic Map | Client ID(`ncpKeyId`) + **Web 서비스 URL 등록** | 프런트 스크립트 URL. 도메인 제한이라 공개돼도 된다 |

### 공식 문서로 확인한 것

| 항목 | 내용 | 출처 |
|---|---|---|
| 지역 검색 요청 | `GET https://openapi.naver.com/v1/search/local.json`, 헤더 `X-Naver-Client-Id`·`X-Naver-Client-Secret`. `display` **1~5**(기본 1), `start` **1만**, `sort` = `random`(정확도) / `comment`(리뷰 수) → **한 검색어당 결과 최대 5개** | API 레퍼런스(NAVER API HUB 판, 같은 사양) |
| 지역 검색 응답 | `title`·`link`·`category`·`description`·`telephone`(항상 빈 값)·`address`·`roadAddress`·`mapx`·`mapy`. **장소 id는 없다** | 같음 |
| `mapx`/`mapy` | "**WGS84 좌표계 기준**" x(경도)·y(위도). **단위는 문서에 없다.** 실제 응답은 정수(도 × 10^7, 예 `1270276390`)로 알려져 있어, 스크립트가 정수/소수 둘 다 받고 한국 범위 밖이면 확정하지 않는다 | 같음 |
| `title`의 `<b>` | 문서 예시는 `{업체명}`뿐이라 명시가 없다. 검색 API는 검색어 부분을 `<b>`로 감싸 돌려주므로 태그·HTML 엔티티를 걷어 낸다 | 같음(미명시) |
| 하루 한도 | "검색 API의 하루 호출 한도는 **25,000회**"(검색 API 합산). 지점 36곳 × 최대 2회면 여유 | 같음 |
| Maps 스크립트 | `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=<Client ID>` (옛 `ncpClientId`는 통합 콘솔 이전 방식) | [Getting Started](https://navermaps.github.io/maps.js.ncp/docs/tutorial-2-Getting-Started.html) |
| Web 서비스 URL | Dynamic Map은 Web 서비스 URL(또는 앱 패키지)을 **반드시** 입력해야 Application 등록이 끝난다. 최대 10개, http/https 구분 없음 | [Maps Application 등록](https://guide.ncloud-docs.com/docs/application-maps-app-vpc) |
| 무료 이용량 | Web Dynamic Map·Static Map·Geocoding·Reverse Geocoding은 **대표 계정에 한해** 무료 이용량을 준다. 대표 계정이 아니면 과금된다. 콘솔에서 일·월 이용 한도를 걸 수 있다 | 같음 |
| 무료 이용량 수치 | **확인 못 함.** 요금 페이지·FAQ 본문을 읽지 못했다(2024-09 요금 변경 공지가 있음). 문서의 Dynamic Map "기본 호출 한도 6,000,000"은 한도 설정값이지 무료량이 아니다 | [요금 변경 공지](https://www.ncloud.com/support/notice/all/1796), [무료 이용량 FAQ](https://www.ncloud.com/support/faq/all/2828) |
| 결제수단 필요 여부 | **확인 못 함.** 이용 신청·Application 등록 절차 문서에는 결제 단계가 없지만, 요금 안내에서 확인하지 못했다. owner가 콘솔 가입 때 확인 | [Maps 시작하기](https://guide.ncloud-docs.com/docs/application-maps-start-vpc) |
| 클러스터 | 지도 SDK 기능이 아니라 **공식 예제 코드**(`navermaps/marker-tools.js`의 marker-clustering, jQuery 문법 포함) | [마커 클러스터 예제](https://navermaps.github.io/maps.js.ncp/docs/tutorial-marker-cluster.example.html) |

API 레퍼런스: [지역 검색(NAVER API HUB)](https://api.ncloud-docs.com/docs/naver-api-hub-search-local) — 개발자센터 문서(developers.naver.com)는 이 작업 환경에서 열리지 않아 같은 사양의 API HUB 문서로 확인했다. 개발자센터 엔드포인트·헤더는 개발자센터 문서 기준 표기다.

### 바뀐 것과 감수하는 것

- 키가 두 콘솔(개발자센터 + NCP)로 나뉜다. 카카오는 이미 있는 앱 하나였다
- 지역 검색이 한 번에 **최대 5개**만 준다. 같은 브랜드 지점이 많은 곳은 이름 + 지역으로 다시 찾는다
- 지역 검색은 **장소 id가 없다** → `place_id`는 비우고 `place_url`에 `link`(없으면 네이버 지도 검색 링크)를 넣는다. 재검증은 이름·좌표로 한다
- 클러스터는 예제 코드를 jQuery 없이 옮겨 써야 한다(UI 라이브러리 금지 규칙과 맞추기)
- 개인정보처리방침에 **네이버(NAVER Cloud)**를 새 위탁·제공 업체로 넣어야 한다

<details><summary>처음 비교표(카카오 채택 당시, 기록용)</summary>

| | 카카오맵 JS API | 네이버 지도 (NAVER Cloud Maps) | Leaflet + OpenStreetMap | Google Maps |
|---|---|---|---|---|
| 키 | JS 키(이미 보유) + 카카오맵 사용 설정 + 웹 도메인 등록 | NCP 가입 + Client ID + Web 서비스 URL | 키 없음 | 결제 계정 + API 키 |
| 주소→좌표 | 로컬 API(키워드 장소 검색) — REST 키 | 개발자센터 지역 검색 또는 NCP Geocoding | Nominatim — 한국 상호 약함 | Geocoding API |
| 한국 상호 정확도 | 높음 | 높음 | 낮음 | 중간 |
| 클러스터 | 내장 라이브러리 | 예제 코드 | 플러그인 | 라이브러리 |

출처: [카카오 쿼터 안내](https://developers.kakao.com/docs/latest/ko/getting-started/quota), [Google Maps 2025-03 변경](https://developers.google.com/maps/billing-and-pricing/march-2025?hl=ko)
</details>

## 4. 좌표 확보

### 저장 위치 — `vendors`에 컬럼 추가

```sql
alter table public.vendors
  add column address text,              -- 도로명 주소(카드 표시용)
  add column lat double precision,
  add column lng double precision,
  add column place_id text,             -- 장소 id. 네이버 지역 검색은 id가 없어 null (008 적용본은 9컬럼, 아래 참고)
  add column geo_status text not null default 'pending'
    check (geo_status in ('pending','ok','needs_review','not_found')),
  add column geocoded_at timestamptz;
```

- 지점 하나에 위치 하나라 `rooms`가 아니라 `vendors`에 둔다. 리뷰 쪽은 `rooms → vendors` 조인으로 가져온다.
- PostGIS는 필요 없다(내 핀 수십~수백 개를 클라이언트에서 그린다).
- **적용 완료(2026-12-20)**: escape-log-backend `sql/008_vendor_location.sql` — 위 컬럼에 `road_address`·`place_url`·`geo_candidates`(애매할 때 후보 3개)를 더한 9컬럼 + 체크 3개. 지점 36곳 모두 `pending`.

### 일괄 변환 (1회) — 로컬 스크립트 + MCP 적용

- escape-log-backend `scripts/geocode_vendors.ts`: 지점 JSON(`[{id, name, region}]`)을 받아 네이버 지역 검색으로 판정하고 **`report.md`(확실/애매/없음 표)와 `update.sql`(멱등)**을 만든다. DB에는 직접 쓰지 않는다.
- 키는 환경 변수(`NAVER_SEARCH_CLIENT_ID`, `NAVER_SEARCH_CLIENT_SECRET`)에서만 읽는다. `update.sql`은 Supabase MCP로 적용한다.
- 판정(D2): 방탈출 분류 결과 중 정규화한 이름이 **정확히 같은 곳 1개**만 `ok`. 부분 일치·여러 곳·분류 없음·좌표 이상은 `needs_review` + 후보 최대 3개(`geo_candidates`), 결과 0건은 `not_found`. 지도에서는 `ok`만 그리고 나머지는 "위치를 모르는 지점"으로 센다.
- 같은 규칙의 Edge Function `geocode-vendors`도 있지만 1단계에서는 배포하지 않는다(4단계 새 지점 보충용).

### 새 지점

- 4단계: 테마 등록 폼에서 새 지점을 입력할 때 네이버 지역 검색 결과에서 고르게 한다(검색은 Secret이 필요하므로 Edge Function을 거친다) → 좌표가 처음부터 붙는다.
- 그 전까지는 새 지점은 `pending`으로 들어오고, 위 함수를 주기적으로(또는 insert 트리거→큐) 돌린다.

## 5. 단계별 작업 범위

| 단계 | 내용 | 규모 | PR |
|---|---|---|---|
| 0. 결정·키 | ~~D1~D3 결정~~(완료, D1은 네이버로 변경). owner: 네이버 개발자센터 검색 API 키, NCP Maps Application(Dynamic Map, Web 서비스 URL 등록)·대표 계정·이용 한도 확인 | — | 없음 |
| 1. 데이터 | ~~`vendors` 위치 컬럼(008)~~ 적용 완료 → 로컬 스크립트로 네이버 지역 검색 일괄 변환 → `update.sql` MCP 적용 → `needs_review` owner 확인 | S~M (1~2일) | escape-log-backend #4 |
| 2. 지도 MVP | `shared/lib/naverMap.ts`(SDK 로더: `oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=` 스크립트를 한 번만 주입하고 `window.naver.maps` 준비를 Promise로 기다리는 컴포저블, 키는 `VITE_NAVER_MAP_KEY_ID`), 클러스터는 공식 marker-clustering 예제를 jQuery 없이 옮긴 `shared/lib/markerCluster.ts`(격자 단위 묶기 + 개수 아이콘), `features/visited-map`(핀·클러스터·지점 카드), 「내 기록」 `목록 | 지도` 전환, 빈·로딩·오류·좌표 없음 상태, 캡처 화면 추가(`screens.mjs`는 지도 타일을 스텁 처리) | M (2~3일) | `feat(review-list): 내가 다닌 방탈출 지도` |
| 3. 필터 | 기간·지역·등급(+성공) 칩, URL 쿼리 동기화 | S (1일) | `feat(review-list): 지도 필터` |
| 4. 새 지점 좌표 | 테마 등록 폼에 장소 검색 선택 | M (1~2일) | `feat(room-search): 지점 등록 시 장소 선택` |
| 공통 | 개인정보처리방침: 위탁·제공 업체에 **네이버(NAVER Cloud — 지도 표시)** 추가. 네이버 지도 스크립트가 이용자 브라우저에서 지도 타일을 받는다는 점, 지역 검색에는 지점 이름만 보내고 이용자 정보는 보내지 않는다는 점을 적는다. 리디자인 하네스 평가. `screens.mjs`는 `oapi.map.naver.com`·지도 타일 요청을 스텁 | S | 각 PR에 포함 |

## 6. 결정 (owner, 2026-12-20)

| | 결정 | 따라오는 것 |
|---|---|---|
| **D1 지도 제공자** | **네이버 지도** (2026-12-20 카카오맵에서 변경) | 지도 표시: NCP Maps Dynamic Map(Client ID `ncpKeyId`, Web 서비스 URL 등록). 좌표 변환: 네이버 개발자센터 「검색 > 지역」(Client ID·Secret, 서버·로컬에서만) |
| **D2 좌표 확보** | **상호 키워드 검색으로 일괄 변환 + 애매한 것만 owner 확인** | `geo_status`의 `needs_review`·`not_found`를 owner가 보고 고른다. 결과는 "확실 / 애매(후보 1~3개·주소)" 표로 보고 |
| **D3 진입점** | **「내 기록」 머리의 `목록 | 지도` 전환** (`/?view=map`) | 새 라우트 없음. 상단 지도 아이콘(테마 찾기)은 그대로 |

검토했던 선택지(기록용)


**D1. 지도 제공자**
- (A) 카카오맵 — 처음 채택했다가 2026-12-20 owner가 (B)로 변경. 이미 쓰는 카카오 앱, 상호 검색 정확, 클러스터러 내장
- (B) 네이버 지도 — **채택(2026-12-20)**. 정확도는 비슷. 키가 두 콘솔로 나뉘고, 지역 검색은 결과 5개·장소 id 없음, 클러스터는 예제 코드, 방침에 업체 추가
- (C) Leaflet + OSM — 키·비용 없음, 대신 한국 상호 좌표 품질이 낮아 수동 보정이 많다

**D2. 좌표 확보 방식**
- (A) 상호 키워드 검색으로 일괄 변환 + 애매한 것만 수동 확인 — **채택**
- (B) 지점마다 owner가 주소를 직접 입력 → 주소 검색으로 변환(정확하지만 손이 많이 간다)
- (C) 일괄 변환 없이, 앞으로 등록하는 지점만 장소 선택(기존 지점은 지도에 안 나온다)

**D3. 진입점**
- (A) 「내 기록」 머리의 `목록 | 지도` 전환(`/?view=map`) — **채택**. 내 기록을 보는 다른 방법이라 같은 자리에 둔다
- (B) 상단 지도 아이콘을 지도 화면으로 바꾸고, 「테마 찾기」는 다른 아이콘으로 옮긴다(아이콘 뜻과 맞지만 기존 사용자 동선이 바뀐다)
- (C) 별도 라우트 `/map` + 프로필 메뉴 항목
