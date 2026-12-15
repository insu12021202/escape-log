// UI 캡처용 가짜 데이터. 백엔드에는 아무것도 쓰지 않는다 — Supabase 응답을 전부 이 값으로 스텁.
// 시나리오(state)별로 응답을 바꿔 빈 상태·로딩·에러·대량·긴 텍스트 화면을 재현한다.

export const USER_ID = '00000000-0000-4000-8000-000000000001'
export const OTHER_USER_ID = '00000000-0000-4000-8000-000000000002'
export const SHARE_TOKEN = 'shots-share-token'

export function makeSession() {
  return {
    access_token: 'stub',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'stub',
    user: {
      id: USER_ID,
      aud: 'authenticated',
      role: 'authenticated',
      email: 'shots@local.stub',
      app_metadata: { provider: 'email' },
      user_metadata: {},
      created_at: '2026-01-01T00:00:00Z',
    },
  }
}

// created_by: 수정·삭제는 등록한 사람만 할 수 있다(RLS). 내 것(USER_ID)과 남의 것을
// 섞어, 더보기 메뉴가 내 것에만 보이는지 한 화면에서 확인한다.
const vendors = [
  { id: 'v1', name: '키이스케이프 후즈데어', region: '강남', created_by: USER_ID },
  { id: 'v2', name: '비트포비아 던전루나', region: '홍대', created_by: OTHER_USER_ID },
  { id: 'v3', name: '넥스트에디션 강남점', region: '강남', created_by: OTHER_USER_ID },
  { id: 'v4', name: '셜록홈즈 잠실점', region: '잠실', created_by: USER_ID },
]

// 포스터는 방탈출 기록의 핵심 시각 요소다. r1~r4는 포스터가 있고, r5는 없는 경우를 확인하려고 비워 둔다.
// r4는 긴 테마명 + 포스터 조합(상세 머리 줄바꿈 확인용, detail-spoiler 화면).
// 이미지는 capture.mjs가 Storage 요청에 posterSvg()로 응답한다.
const rooms = [
  { id: 'r1', vendor_id: 'v1', theme_name: '괴록', poster_path: 'r1/poster.svg', created_at: '2026-05-01T00:00:00Z', created_by: USER_ID },
  { id: 'r2', vendor_id: 'v2', theme_name: '제로타임', poster_path: 'r2/poster.svg', created_at: '2026-04-01T00:00:00Z', created_by: OTHER_USER_ID },
  { id: 'r3', vendor_id: 'v3', theme_name: '마지막그날', poster_path: 'r3/poster.svg', created_at: '2026-03-01T00:00:00Z', created_by: OTHER_USER_ID },
  { id: 'r4', vendor_id: 'v1', theme_name: '엔드게임: 사라진 연구소의 마지막 밤', poster_path: 'r4/poster.svg', created_at: '2026-02-01T00:00:00Z', created_by: USER_ID },
  { id: 'r5', vendor_id: 'v4', theme_name: '어느 겨울밤의 초대장', poster_path: null, created_at: '2026-01-01T00:00:00Z', created_by: USER_ID },
  { id: 'r6', vendor_id: 'v2', theme_name: '사라진 도서관', poster_path: null, created_at: '2025-12-01T00:00:00Z', created_by: OTHER_USER_ID },
].map((r) => ({ ...r, vendors: vendors.find((v) => v.id === r.vendor_id) }))

// src/entities/review/lib/genre-tags.ts와 같은 12개
const tags = ['공포', '감성', '추리', '스릴러', '코믹', '액션', '잠입/미션', '판타지', '어드벤처', '미스터리', '드라마', 'SF'].map(
  (name, i) => ({ id: `t${i + 1}`, name }),
)

const LONG_TEXT =
  '입장하자마자 조명이 꺼지고 시작되는 오프닝이 정말 인상적이었어요. 첫 번째 방은 자물쇠 위주라 무난했지만, 두 번째 방부터 장치가 쏟아지면서 '
  + '팀원 셋이 동시에 다른 문제를 풀어야 하는 구조라 협동하는 재미가 컸어요. 마지막 방의 반전은 앞에서 깔아둔 단서들이 한 번에 회수되는 느낌이라 '
  + '소름이 돋았고, 끝나고 나서도 한참 이야기했어요. 다만 중반 장치 하나가 반응이 늦어서 힌트를 한 번 썼어요.'

function review(i, roomId, rating, success, revisit, opts = {}) {
  return {
    id: opts.id ?? `00000000-0000-4000-8000-0000000001${String(i).padStart(2, '0')}`,
    user_id: opts.userId ?? USER_ID,
    room_id: roomId,
    group_id: 'g1',
    overall_rating: rating,
    one_liner: opts.oneLiner ?? '공포는 덜했지만 스토리가 완벽했어요. 뻔하지 않으면서 억지스럽지 않았어요.',
    has_spoiler: opts.spoiler ?? false,
    puzzle_quality: 4,
    story_direction: 5,
    set_device_quality: 4,
    fear: 2,
    puzzle_difficulty: 3,
    clear_difficulty: 3,
    // null을 넘기면 방문일 없는 기록 (최신순에서 맨 뒤, F1)
    visited_at: 'visitedAt' in opts ? opts.visitedAt : '2026-05-10',
    success,
    time_left_min: success ? (opts.remain ?? 8) : null,
    party_size: opts.party ?? 3,
    revisit_intent: revisit,
    custom_genre: null,
    content: opts.content ?? '연출이 영화 보는 것 같았어요. 마지막 방 장치가 신선했고, 팀워크 문제도 균형이 좋았어요.',
    visibility: 'group',
    share_token: opts.shareToken ?? null,
    created_at: opts.createdAt ?? `2026-05-${String(20 - i).padStart(2, '0')}T12:00:00Z`,
    updated_at: '2026-05-10T12:00:00Z',
    review_tags: (opts.tags ?? ['공포', '미스터리']).map((name) => ({ tags: { name } })),
    review_photos: [],
    profiles: { display_name: opts.author ?? '방탈러' },
  }
}

const baseReviews = [
  review(1, 'r1', 5, true, true, { remain: 35, shareToken: SHARE_TOKEN }),
  review(2, 'r2', 4, true, false, { oneLiner: '시간을 넉넉히 남기고 탈출했어요.', visitedAt: '2026-04-22', remain: 45 }),
  review(3, 'r3', 3, false, false, { oneLiner: '무난했어요. 중반 페이스가 조금 늘어졌어요.', visitedAt: '2026-03-15' }),
  review(4, 'r4', 1, false, false, { oneLiner: '기대보다 많이 아쉬웠어요.', visitedAt: '2026-02-08', spoiler: true }),
  review(5, 'r5', 2, true, false, { oneLiner: '분위기는 좋았는데 문제가 억지스러웠어요.', visitedAt: '2026-01-05', remain: 3 }),
  review(6, 'r2', 4, true, true, {
    oneLiner: '다른 회원이 쓴 기록이에요.',
    visitedAt: '2026-04-30',
    userId: OTHER_USER_ID,
    author: '탈출왕',
    id: '00000000-0000-4000-8000-000000000201',
  }),
  review(7, 'r6', 3, true, false, { oneLiner: '작년 겨울에 다녀온 기록이에요.', visitedAt: '2025-12-20' }),
]

function manyReviews() {
  return Array.from({ length: 40 }, (_, i) => {
    // 앞 12개는 1~12월에 하나씩, 나머지는 최근 달일수록 적게(7월 4 · 8월 10 · 9월 8 · 10월 6 · 11월 4 · 12월 2)
    // — 프로필 '최근 6개월' 막대 높이가 달마다 달라야 비율 버그가 캡처에 보인다
    const month = String(i < 12 ? i + 1 : 12 - Math.floor(Math.sqrt(i - 12))).padStart(2, '0')
    return review(i, rooms[i % rooms.length].id, (i % 5) + 1, i % 3 !== 0, i % 2 === 0, {
      id: `00000000-0000-4000-8000-0000000003${String(i).padStart(2, '0')}`,
      // 2026년 1~12월 — 프로필 '최근 6개월' 차트가 채워진 상태도 캡처되게
      visitedAt: `2026-${month}-${String((i % 27) + 1).padStart(2, '0')}`,
    })
  })
}

function longReviews() {
  return baseReviews.map((r) => ({
    ...r,
    one_liner: '한 줄로 쓰기엔 아까운 테마였어요. 오프닝부터 엔딩까지 감정선이 끊기지 않았고 장치 퀄리티도 최상급이었어요',
    content: LONG_TEXT,
    review_tags: ['공포', '미스터리', '추리', '감성', '스릴러', '드라마'].map((name) => ({ tags: { name } })),
  }))
}

/** 아무도 리뷰하지 않은 테마 — 테마 찾기에서 "아직 안 간 정류장"(빈 점)이 함께 찍히게 */
const unvisitedRooms = [
  { id: 'r7', vendor_id: 'v1', theme_name: '시간을 달리는 열차', poster_path: null, created_at: '2025-11-01T00:00:00Z', created_by: USER_ID },
  { id: 'r8', vendor_id: 'v3', theme_name: '검은 숲의 저택', poster_path: null, created_at: '2025-10-01T00:00:00Z', created_by: OTHER_USER_ID },
].map((r) => ({ ...r, vendors: vendors.find((v) => v.id === r.vendor_id) }))

/** 시나리오별 데이터셋. capture.mjs가 요청 경로에 맞춰 골라 응답한다. */
export function dataset(state) {
  const reviews = state === 'many' ? manyReviews() : state === 'long' ? longReviews() : baseReviews
  const empty = state === 'empty'
  return {
    reviews: empty ? [] : reviews,
    rooms: empty ? [] : [...rooms, ...unvisitedRooms],
    vendors: empty ? [] : vendors,
    tags,
  }
}

/** get_shared_review RPC 응답(평탄화된 행) */
export function sharedRow(r) {
  const room = rooms.find((x) => x.id === r.room_id)
  return {
    review_id: r.id,
    room_id: r.room_id,
    vendor_id: room.vendor_id,
    vendor_name: room.vendors.name,
    theme_name: room.theme_name,
    region: room.vendors.region,
    poster_path: room.poster_path,
    overall_rating: r.overall_rating,
    one_liner: r.one_liner,
    puzzle_quality: r.puzzle_quality,
    story_direction: r.story_direction,
    set_device_quality: r.set_device_quality,
    fear: r.fear,
    puzzle_difficulty: r.puzzle_difficulty,
    clear_difficulty: r.clear_difficulty,
    success: r.success,
    time_left_min: r.time_left_min,
    party_size: r.party_size,
    tags: r.review_tags.map((t) => t.tags.name),
    custom_genre: null,
    revisit_intent: r.revisit_intent,
    visited_at: r.visited_at,
    has_spoiler: r.has_spoiler,
    content: r.content,
    photos: [],
  }
}

/** 작성 위자드 N단계를 바로 열기 위한 임시 저장(draft) 값 */
export function wizardDraft(step, vendor) {
  return {
    currentStep: step,
    ...(vendor ? { vendor } : {}),
    form: {
      // 새 지점을 입력하던 중이면 아직 고른 테마가 없다
      roomId: vendor?.isNewVendor || vendor?.showRoomForm ? '' : 'r1',
      visitedAt: '2026-05-10',
      rating: 4,
      summary: '스토리가 좋아서 끝나고도 한참 이야기했어요.',
      subMetrics: { puzzleQuality: 4, storyDirection: 5, setQuality: 4, horror: 2, puzzleDifficulty: 3, clearDifficulty: 3 },
      isSuccess: true,
      remainingMinutes: 12,
      headcount: 3,
      genreTags: ['공포', '미스터리'],
      customGenre: '',
      content: '',
      hasSpoiler: false,
      visibility: 'group',
    },
  }
}

const POSTER_PALETTES = {
  r1: ['#1d1a2e', '#5b2a4a', '#f3c7a8'],
  r2: ['#0d2433', '#1f6f8b', '#d8f3ff'],
  r3: ['#2a1d12', '#8a4b20', '#ffe1b8'],
  r4: ['#151515', '#7a1f1f', '#f2d4d4'],
}

/** 테마별 가짜 포스터 (2:3 SVG). 실제 포스터처럼 어두운 배경 + 큰 제목 */
export function posterSvg(roomId) {
  const room = rooms.find((r) => r.id === roomId) ?? rooms[0]
  const [bg, mid, ink] = POSTER_PALETTES[room.id] ?? POSTER_PALETTES.r1
  const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${bg}"/></linearGradient>
<radialGradient id="l" cx="0.7" cy="0.3" r="0.6"><stop offset="0" stop-color="${ink}" stop-opacity="0.35"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></radialGradient></defs>
<rect width="400" height="600" fill="url(#g)"/><rect width="400" height="600" fill="url(#l)"/>
<circle cx="280" cy="200" r="90" fill="none" stroke="${ink}" stroke-opacity="0.25" stroke-width="2"/>
<path d="M60 420 L200 300 L340 420" fill="none" stroke="${ink}" stroke-opacity="0.3" stroke-width="3"/>
<text x="40" y="500" font-family="sans-serif" font-size="${Math.min(56, Math.floor(620 / room.theme_name.length))}" font-weight="800" fill="${ink}">${esc(room.theme_name)}</text>
<text x="42" y="545" font-family="sans-serif" font-size="20" fill="${ink}" fill-opacity="0.75">${esc(room.vendors.name)}</text>
</svg>`
}
