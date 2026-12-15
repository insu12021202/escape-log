<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { fetchReviews, fetchReviewsByUser } from "@/entities/review/api";
import { fetchAllRooms } from "@/entities/room/api";
import type { JourneyPoint, Review } from "@/entities/review/types";
import type { Room } from "@/entities/room/types";
import ReviewCard from "@/features/review-list/ui/ReviewCard.vue";
import ReviewTimeline from "@/features/review-list/ui/ReviewTimeline.vue";
import ReviewCardSkeleton from "@/features/review-list/ui/ReviewCardSkeleton.vue";
import TrailPath from "@/features/review-list/ui/TrailPath.vue";
import { AdjustmentsHorizontalIcon } from "@heroicons/vue/24/outline";
import BaseSelect from "@/shared/ui/BaseSelect.vue";
import AppButton from "@/shared/ui/AppButton.vue";
import StateBlock from "@/shared/ui/StateBlock.vue";
import { useYieldShellCta } from "@/shared/lib/shellCta";
import SearchInput from "@/shared/ui/SearchInput.vue";
import TrailIcon from "@/shared/ui/TrailIcon.vue";
import { getRoomPosterUrl } from "@/shared/api/storage";
import { useSessionStore } from "@/app/stores/session";
import { ERRORS, EMPTY } from "@/shared/lib/messages";
import {
  TRAIL_META,
  getTrailGrade,
  type TrailGrade,
} from "@/entities/review/lib/trail-grade";

const session = useSessionStore();

const reviews = ref<Review[]>([]); // 전체 탭 (페이지네이션)
const myReviews = ref<Review[]>([]); // 내 기록 탭 (전부 로드 — 여정 선·월 점프 일관성)
const rooms = ref<Record<string, Room>>({});
const loading = ref(true);
const error = ref<string | null>(null);

type Tab = "mine" | "all";

// 재미 등급 필터 — 색 도트 + 쉬운 말 병기 토글 칩 (다중 선택)
const gradeChips: TrailGrade[] = ["flower", "grass", "dirt"];

/**
 * 탭·필터 상태는 URL 쿼리를 단일 소스로 삼는다.
 * ref만 쓰면 새로고침·상세에서 뒤로가기 시 전부 초기화돼 다시 조작해야 했다.
 * 쿼리로 두면 새로고침·뒤로가기 유지에 더해 필터된 목록을 링크로 공유할 수도 있다.
 */
const route = useRoute();
const router = useRouter();

function readString(key: string) {
  const raw = route.query[key];
  return typeof raw === "string" ? raw : "";
}

const activeTab = ref<Tab>(readString("tab") === "all" ? "all" : "mine");
const searchQuery = ref(readString("q"));
const regionFilter = ref(readString("region"));
const gradeFilter = ref<Set<TrailGrade>>(
  new Set(
    readString("grade")
      .split(",")
      // 손으로 고친 URL·구버전 링크의 알 수 없는 값은 조용히 버린다
      .filter((g): g is TrailGrade =>
        (gradeChips as string[]).includes(g),
      ),
  ),
);
const sortOrder = ref<"" | "asc" | "desc">(
  readString("sort") === "asc"
    ? "asc"
    : readString("sort") === "desc"
      ? "desc"
      : "",
);

function toggleGrade(grade: TrailGrade) {
  const next = new Set(gradeFilter.value);
  if (next.has(grade)) next.delete(grade);
  else next.add(grade);
  gradeFilter.value = next;
}

const sortOptions: Array<{ value: "" | "asc" | "desc"; label: string }> = [
  { value: "", label: "최신순" },
  { value: "desc", label: "꽃길순" },
  { value: "asc", label: "흙길순" },
];

const myUserId = computed(() => session.user?.id ?? null);

const baseReviews = computed(() =>
  activeTab.value === "mine" ? myReviews.value : reviews.value,
);

// 여정 선 — 내 기록 전체에서 파생 (페이지네이션과 무관하게 항상 전체 여정)
const journey = computed<JourneyPoint[]>(() =>
  myReviews.value.map((r) => ({
    id: r.id,
    rating: r.rating,
    isSuccess: r.visitMeta.isSuccess,
    date: r.visitedAt,
  })),
);

const regions = computed(() => [
  ...new Set(
    baseReviews.value
      .map((r) => rooms.value[r.roomId]?.region)
      .filter((r): r is string => !!r),
  ),
]);

const regionOptions = computed(() => [
  { value: "", label: "전체 지역" },
  ...regions.value.map((r) => ({ value: r, label: r })),
]);

const totalCount = computed(() => baseReviews.value.length);

const hasActiveFilter = computed(
  () =>
    !!searchQuery.value.trim() ||
    !!regionFilter.value ||
    gradeFilter.value.size > 0 ||
    !!sortOrder.value,
);

const filteredReviews = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const filtered = baseReviews.value.filter((review) => {
    const room = rooms.value[review.roomId];
    if (!room) return false;
    if (q && !`${room.vendorName} ${room.themeName}`.toLowerCase().includes(q))
      return false;
    if (regionFilter.value && room.region !== regionFilter.value) return false;
    if (
      gradeFilter.value.size > 0 &&
      !gradeFilter.value.has(getTrailGrade(review.rating))
    )
      return false;
    return true;
  });
  if (sortOrder.value === "desc")
    return [...filtered].sort((a, b) => b.rating - a.rating);
  if (sortOrder.value === "asc")
    return [...filtered].sort((a, b) => a.rating - b.rating);
  return filtered;
});

// 등급별 개수 — 필터 칩에 함께 보여 준다(분포 요약과 필터를 하나로)
const gradeCounts = computed(() => {
  const counts: Record<TrailGrade, number> = { flower: 0, grass: 0, dirt: 0 };
  for (const r of baseReviews.value) counts[getTrailGrade(r.rating)] += 1;
  return counts;
});

/** 필터 버튼 배지 — 검색어를 뺀 좁히기 조건 개수 */
const activeFilterCount = computed(
  () =>
    (regionFilter.value ? 1 : 0) +
    gradeFilter.value.size +
    (sortOrder.value ? 1 : 0),
);

// 모바일은 필터를 버튼 하나로 접어 두고 필요할 때 연다(데스크톱 패널은 항상 열림)
const filtersOpen = ref(activeFilterCount.value > 0);

const pageTitle = computed(() =>
  activeTab.value === "mine" ? "내 기록" : "전체 기록",
);
const pageSubtitle = computed(() => {
  if (!totalCount.value) return "";
  // 좁히기가 걸리면 결과 수를 함께 — "리뷰 6개 중 3개"
  if (hasActiveFilter.value) {
    const unit = activeTab.value === "mine" ? "테마" : "리뷰";
    return `${unit} ${totalCount.value}개 중 ${filteredReviews.value.length}개`;
  }
  return activeTab.value === "mine"
    ? `테마 ${totalCount.value}개를 다녀왔어요`
    : `리뷰 ${totalCount.value}개`;
});

function clearFilters() {
  searchQuery.value = "";
  regionFilter.value = "";
  gradeFilter.value = new Set();
  sortOrder.value = "";
}

function switchTab(tab: Tab) {
  activeTab.value = tab;
  clearFilters();
}

// ── URL 쿼리 동기화 ──

/** 기본값인 항목은 쿼리에서 빼 URL을 짧게 유지한다 */
const filterQuery = computed<Record<string, string>>(() => {
  const q: Record<string, string> = {};
  if (activeTab.value !== "mine") q.tab = activeTab.value;
  if (searchQuery.value.trim()) q.q = searchQuery.value.trim();
  if (regionFilter.value) q.region = regionFilter.value;
  if (gradeFilter.value.size)
    q.grade = gradeChips.filter((g) => gradeFilter.value.has(g)).join(",");
  if (sortOrder.value) q.sort = sortOrder.value;
  return q;
});

// 검색어는 타이핑마다 라우팅하지 않도록 잠깐 모아서 반영
let syncTimer: ReturnType<typeof setTimeout> | undefined;

function syncQueryToUrl() {
  const next = filterQuery.value;
  const current = route.query;
  const sameKeyCount = Object.keys(current).length === Object.keys(next).length;
  if (sameKeyCount && Object.entries(next).every(([k, v]) => current[k] === v))
    return;
  // replace — 필터 조작이 뒤로가기 기록을 채우면 목록 이탈이 어려워진다
  router.replace({ query: next }).catch(() => {});
}

watch(filterQuery, () => {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncQueryToUrl, 300);
});

onUnmounted(() => clearTimeout(syncTimer));

// 페이지네이션 — 초기 50건 fetch, '더 보기'로 50건씩 추가.
const PAGE_SIZE = 50;
// 빈·에러 상태의 다음 행동이 보이면 셸 리뷰 쓰기를 낮춘다
useYieldShellCta(
  () => !loading.value && (!!error.value || (!filteredReviews.value.length && !hasActiveFilter.value)),
);

const loadingMore = ref(false);
const hasMore = ref(true);

async function loadMore() {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  try {
    const next = await fetchReviews({
      limit: PAGE_SIZE,
      offset: reviews.value.length,
    });
    if (next.length < PAGE_SIZE) hasMore.value = false;
    reviews.value = [...reviews.value, ...next];
  } catch (e) {
    console.error(e);
    error.value = "더 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  } finally {
    loadingMore.value = false;
  }
}

async function load() {
  loading.value = true;
  error.value = null;
  try {
    // 라우터 가드가 navigation 전에 session.init()을 await → 여기서 myUserId 보장됨
    const uid = myUserId.value;
    const [data, allRooms, mine] = await Promise.all([
      fetchReviews({ limit: PAGE_SIZE }),
      fetchAllRooms(),
      uid ? fetchReviewsByUser(uid) : Promise.resolve([]),
    ]);
    reviews.value = data;
    myReviews.value = mine;
    if (data.length < PAGE_SIZE) hasMore.value = false;
    rooms.value = Object.fromEntries(allRooms.map((r) => [r.id, r]));
  } catch (e) {
    error.value = ERRORS.loadReviews;
    console.error(e);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="review-list">
    <!-- 로딩 — 실제 구조(제목·여정·항목)와 같은 골격 -->
    <div v-if="loading" class="review-list__loading" aria-busy="true">
      <div class="review-list__loading-head">
        <div>
          <span class="review-list__skeleton review-list__skeleton--title" />
          <span class="review-list__skeleton review-list__skeleton--sub" />
        </div>
        <span class="review-list__skeleton review-list__skeleton--segment" />
      </div>
      <span class="review-list__skeleton review-list__skeleton--search" />
      <div class="review-list__layout">
        <div class="review-list__loading-aside" aria-hidden="true">
          <span class="review-list__skeleton review-list__skeleton--panel" />
          <span class="review-list__skeleton review-list__skeleton--panel-tall" />
        </div>
        <div class="review-list__main review-list__loading-list">
          <ReviewCardSkeleton v-for="i in 3" :key="i" />
        </div>
      </div>
    </div>

    <template v-else>
      <!-- 제목 + 범위 세그먼트 -->
      <header class="review-list__head">
        <div class="review-list__heading">
          <h1 class="page-title">{{ pageTitle }}</h1>
          <p v-if="pageSubtitle" class="review-list__subtitle tnum">
            {{ pageSubtitle }}
          </p>
        </div>
        <div class="review-list__segment" role="tablist" aria-label="리뷰 범위">
          <button
            type="button"
            role="tab"
            class="review-list__segment-btn"
            :aria-selected="activeTab === 'mine'"
            @click="switchTab('mine')"
          >
            내 기록
          </button>
          <button
            type="button"
            role="tab"
            class="review-list__segment-btn"
            :aria-selected="activeTab === 'all'"
            @click="switchTab('all')"
          >
            전체
          </button>
        </div>
      </header>

      <!-- 에러도 빈 상태와 같은 머리·같은 본문 칼럼에 둔다(G4: 상태 블록 폭·시작선 통일) -->
      <div v-if="error" class="review-list__layout">
        <div class="review-list__main">
          <StateBlock
            kind="error"
            title="기록을 불러오지 못했어요"
            description="잠시 후 다시 시도해 주세요."
          >
            <AppButton @click="load">다시 시도</AppButton>
          </StateBlock>
        </div>
      </div>

      <div v-else class="review-list__layout">
        <!-- 보조 영역: 모바일은 본문 흐름에 섞이고, 데스크톱은 우측 sticky 패널 -->
        <aside class="review-list__aside" aria-label="여정 요약과 필터">
          <TrailPath
            v-if="activeTab === 'mine' && journey.length"
            class="review-list__journey"
            :points="journey"
          />

          <div v-if="totalCount > 0" class="review-list__controls">
            <div class="review-list__search-row">
              <SearchInput
                v-model="searchQuery"
                class="review-list__search"
                label="목록에서 검색"
                placeholder="지점명, 테마명으로 검색"
              />
              <button
                type="button"
                class="review-list__filter-toggle"
                :class="{ 'is-active': filtersOpen || activeFilterCount > 0 }"
                :aria-expanded="filtersOpen"
                aria-controls="review-list-filters"
                @click="filtersOpen = !filtersOpen"
              >
                <AdjustmentsHorizontalIcon class="review-list__filter-icon" aria-hidden="true" />
                필터
                <span v-if="activeFilterCount" class="review-list__filter-count tnum">{{
                  activeFilterCount
                }}</span>
              </button>
            </div>

            <div
              id="review-list-filters"
              class="review-list__filters"
              :class="{ 'is-open': filtersOpen }"
            >
              <div
                class="review-list__grades"
                role="group"
                aria-label="재미 등급 필터"
              >
                <button
                  v-for="grade in gradeChips"
                  :key="grade"
                  type="button"
                  class="review-list__grade-chip"
                  :class="{ 'is-active': gradeFilter.has(grade) }"
                  :aria-pressed="gradeFilter.has(grade)"
                  :style="{
                    '--grade': TRAIL_META[grade].token,
                    '--grade-strong': TRAIL_META[grade].strongToken,
                    '--grade-soft': TRAIL_META[grade].softToken,
                  }"
                  @click="toggleGrade(grade)"
                >
                  <span class="review-list__grade-dot" aria-hidden="true" />
                  <span class="review-list__grade-label">{{ TRAIL_META[grade].label }}</span>
                  <span class="review-list__grade-hint">{{ TRAIL_META[grade].hint }}</span>
                  <span class="review-list__grade-count tnum">{{ gradeCounts[grade] }}</span>
                </button>
              </div>
              <div class="review-list__selects">
                <BaseSelect v-model="regionFilter" :options="regionOptions" size="md" aria-label="지역" />
                <BaseSelect v-model="sortOrder" :options="sortOptions" size="md" aria-label="정렬" />
                <button
                  v-if="hasActiveFilter"
                  type="button"
                  class="review-list__reset"
                  @click="clearFilters"
                >
                  초기화
                </button>
              </div>
            </div>
          </div>
        </aside>

        <!-- 목록: 내 기록 = 관통 레일 타임라인 / 전체 = 등급 막대 행 -->
        <section class="review-list__main" aria-label="리뷰 목록">
          <template v-if="filteredReviews.length">
            <ReviewTimeline
              v-if="activeTab === 'mine'"
              :reviews="filteredReviews"
              :rooms="rooms"
              :group-by-month="!sortOrder"
            />
            <div v-else class="review-list__rows">
              <ReviewCard
                v-for="review in filteredReviews"
                :key="review.id"
                :data-id="review.id"
                :rating="review.rating"
                :summary="review.summary"
                :vendor-name="rooms[review.roomId]?.vendorName ?? ''"
                :theme-name="rooms[review.roomId]?.themeName ?? ''"
                :region="rooms[review.roomId]?.region ?? ''"
                :is-success="review.visitMeta.isSuccess"
                :would-revisit="review.visitMeta.wouldRevisit"
                :genre-tags="review.visitMeta.genreTags"
                :author-name="review.authorName"
                :visited-at="review.visitedAt"
                :remaining-minutes="review.visitMeta.remainingMinutes"
                :has-spoiler="review.hasSpoiler"
                :poster-url="
                  rooms[review.roomId]?.posterPath
                    ? getRoomPosterUrl(rooms[review.roomId]!.posterPath!)
                    : null
                "
              />
            </div>

            <AppButton
              v-if="activeTab === 'all' && hasMore && !hasActiveFilter"
              variant="secondary"
              block
              class="review-list__load-more"
              :loading="loadingMore"
              @click="loadMore"
            >
              더 보기
            </AppButton>
          </template>

          <StateBlock
            v-else-if="hasActiveFilter"
            kind="search"
            :title="EMPTY.noSearchTitle"
            :description="EMPTY.noSearchMessage"
          >
            <AppButton variant="secondary" @click="clearFilters">필터 초기화</AppButton>
          </StateBlock>
          <StateBlock
            v-else-if="activeTab === 'mine'"
            :title="EMPTY.noReviewsTitle"
            :description="EMPTY.noReviewsMessage"
          >
            <template #icon><TrailIcon /></template>
            <AppButton to="/review/new">첫 리뷰 작성하기</AppButton>
          </StateBlock>
          <StateBlock
            v-else
            title="아직 리뷰가 없어요"
            description="가장 먼저 기록을 남겨 보세요."
          >
            <template #icon><TrailIcon /></template>
            <AppButton to="/review/new">첫 리뷰 작성하기</AppButton>
          </StateBlock>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.review-list {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

/* ── 제목 + 세그먼트 ── */
.review-list__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  padding-top: var(--space-2);
  margin-bottom: var(--space-4);
}

.review-list__heading {
  min-width: 0;
}

.review-list__subtitle {
  margin-top: var(--space-1);
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.review-list__segment {
  display: inline-flex;
  flex: none;
  padding: 2px;
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
}

.review-list__segment-btn {
  min-height: var(--touch-min);
  min-width: var(--touch-min);
  padding: 0 var(--space-4);
  border: none;
  border-radius: var(--radius-pill);
  background: transparent;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
  cursor: pointer;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.review-list__segment-btn[aria-selected='true'] {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-xs);
}

/* ── 레이아웃: 모바일은 한 줄 흐름, 데스크톱은 본문 + 우측 패널 ── */
.review-list__layout {
  display: flex;
  flex-direction: column;
}

/* 모바일에서 aside는 상자를 없애 자식(여정·컨트롤)이 본문 흐름에 바로 놓이게 한다.
   컨트롤 sticky가 긴 목록 기준으로 붙으려면 짧은 aside 안에 갇히면 안 된다. */
.review-list__aside {
  display: contents;
}

.review-list__journey {
  margin-bottom: var(--space-2);
}

/* ── 검색 + 필터 ──
   모바일은 검색 줄만 sticky로 붙고, 펼친 필터 패널은 목록과 함께 스크롤된다. */
.review-list__controls {
  display: contents;
}

.review-list__search-row {
  position: sticky;
  top: var(--shell-offset-top);
  z-index: 10;
  display: flex;
  gap: var(--space-2);
  margin: 0 calc(var(--page-gutter) * -1);
  padding: var(--space-2) var(--page-gutter);
  background: var(--color-bg);
  box-shadow: 0 1px 0 var(--color-border);
}

.review-list__search {
  flex: 1;
}





.review-list__filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  flex: none;
  height: var(--control-height);
  padding: 0 var(--space-4);
  border: 1px solid var(--color-control-border);
  border-radius: var(--control-radius);
  background: var(--color-surface);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  cursor: pointer;
}

.review-list__filter-toggle.is-active {
  background: var(--color-selected-bg);
  border-color: var(--color-selected-border);
  color: var(--color-selected-text);
}

.review-list__filter-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}

.review-list__filter-count {
  display: inline-grid;
  place-items: center;
  min-width: var(--icon-sm);
  height: var(--icon-sm);
  padding: 0 var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--brand-500);
  color: var(--color-text-on-brand);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}

.review-list__filters {
  display: none;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-3) 0 var(--space-2);
}

.review-list__filters.is-open {
  display: flex;
}

/* 등급 칩 — 줄바꿈으로 전부 보이게(가로 스크롤로 잘리지 않게) */
.review-list__grades {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.review-list__grade-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: var(--touch-min);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  font-size: var(--text-sm);
  color: var(--color-text-sub);
  cursor: pointer;
  transition: background var(--transition-fast), border-color var(--transition-fast);
}

.review-list__grade-chip.is-active {
  background: var(--grade-soft);
  border-color: var(--grade-strong);
  color: var(--grade-strong);
}

.review-list__grade-dot {
  width: var(--dot-sm);
  height: var(--dot-sm);
  border-radius: var(--radius-pill);
  background: var(--grade);
}

.review-list__grade-label {
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.review-list__grade-chip.is-active .review-list__grade-label {
  color: inherit;
}

.review-list__grade-hint {
  display: none;
  font-size: var(--text-xs);
}

.review-list__grade-count {
  margin-left: var(--space-1);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
}

.review-list__grade-chip.is-active .review-list__grade-count {
  color: inherit;
}

.review-list__selects {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.review-list__reset {
  min-height: var(--touch-min);
  padding: 0 var(--space-2);
  border: none;
  background: none;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
  text-decoration: underline;
  text-underline-offset: var(--underline-offset);
  cursor: pointer;
}

/* ── 목록 ── */
.review-list__main {
  padding-top: var(--space-3);
}

.review-list__rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.review-list__load-more {
  margin-top: var(--space-4);
}

/* ── 로딩 골격 ── */
.review-list__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-top: var(--space-2);
}

.review-list__loading-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: var(--space-4);
}

.review-list__loading-head > div {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.review-list__skeleton--segment {
  width: 140px;
  height: var(--control-height);
  border-radius: var(--radius-pill);
}

.review-list__skeleton--search {
  height: var(--control-height);
  margin-bottom: var(--space-3);
  border-radius: var(--control-radius);
}

.review-list__skeleton {
  display: block;
  border-radius: var(--radius-sm);
  background: var(--color-sunken);
}

.review-list__skeleton--title {
  width: 120px;
  height: 32px;
}

.review-list__skeleton--sub {
  width: 180px;
  height: 16px;
}

.review-list__loading-aside {
  display: none;
}

.review-list__loading-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.review-list__skeleton--panel {
  height: 120px;
  border-radius: var(--radius-lg);
}

.review-list__skeleton--panel-tall {
  height: 260px;
  border-radius: var(--radius-lg);
}

/* ── 데스크톱: 본문 + 우측 sticky 패널 ── */
@media (min-width: 1024px) {
  .review-list__head {
    padding-top: var(--space-4);
    margin-bottom: var(--space-8);
  }

  .review-list__layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) var(--aside-width);
    grid-template-areas: 'main aside';
    gap: var(--space-10);
    align-items: start;
  }

  .review-list__aside {
    grid-area: aside;
    position: sticky;
    top: var(--space-8);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .review-list__main {
    grid-area: main;
    padding-top: 0;
  }

  .review-list__journey {
    margin-bottom: 0;
  }

  .review-list__controls {
    display: block;
    padding: var(--space-5);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
  }

  .review-list__search-row {
    position: static;
    margin: 0;
    padding: 0;
    background: none;
    box-shadow: none;
  }

  .review-list__skeleton--search {
    display: none;
  }

  .review-list__loading-aside {
    grid-area: aside;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .review-list__grade-chip {
    height: var(--control-height-sm);
  }

  .review-list__grade-hint {
    display: inline;
  }

  .review-list__search {
    --search-input-bg: var(--color-bg);
  }

  .review-list__filter-toggle {
    display: none;
  }

  .review-list__filters,
  .review-list__filters.is-open {
    display: flex;
    padding-top: var(--space-4);
  }

  .review-list__grades {
    flex-direction: column;
    align-items: stretch;
  }

  .review-list__grade-chip {
    justify-content: flex-start;
  }

  .review-list__grade-count {
    margin-left: auto;
  }
}
</style>
