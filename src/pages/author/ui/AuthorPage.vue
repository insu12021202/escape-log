<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { fetchReviewsByUser } from "@/entities/review/api";
import { fetchAllRooms } from "@/entities/room/api";
import type { Review } from "@/entities/review/types";
import type { Room } from "@/entities/room/types";
import ReviewCard from "@/features/review-list/ui/ReviewCard.vue";
import { getTrailStepLabel } from "@/entities/review/lib/trail-grade";
import ReviewCardSkeleton from "@/features/review-list/ui/ReviewCardSkeleton.vue";
import { getRoomPosterUrl } from "@/shared/api/storage";
import { ERRORS } from "@/shared/lib/messages";
import { ArrowLeftIcon } from "@heroicons/vue/24/outline";
import AppButton from "@/shared/ui/AppButton.vue";
import StateBlock from "@/shared/ui/StateBlock.vue";
import { useYieldShellCta } from "@/shared/lib/shellCta";

const route = useRoute();
const router = useRouter();
const userId = computed(() => route.params.id as string);

const reviews = ref<Review[]>([]);
const rooms = ref<Record<string, Room>>({});
const loading = ref(true);
const error = ref<string | null>(null);
useYieldShellCta(() => !loading.value && !!error.value);

const authorName = computed(() => reviews.value[0]?.authorName ?? "익명");

const totalCount = computed(() => reviews.value.length);
const successRate = computed(() => {
  if (!totalCount.value) return null;
  const ok = reviews.value.filter((r) => r.visitMeta.isSuccess).length;
  return Math.round((ok / totalCount.value) * 100);
});

/** 평균 rating을 가장 가까운 길 단계 라벨로 */
const avgTrailLabel = computed(() => {
  if (!totalCount.value) return null;
  const sum = reviews.value.reduce((s, r) => s + r.rating, 0);
  const rounded = Math.min(5, Math.max(1, Math.round(sum / totalCount.value)));
  return getTrailStepLabel(rounded);
});

async function load() {
  loading.value = true;
  error.value = null;
  try {
    const [data, allRooms] = await Promise.all([
      fetchReviewsByUser(userId.value),
      fetchAllRooms(),
    ]);
    reviews.value = data;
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
  <div class="author-page">
    <button type="button" class="author-page__back" @click="router.back()">
      <ArrowLeftIcon class="author-page__back-icon" aria-hidden="true" />
      돌아가기
    </button>

    <header class="author-page__head">
      <div class="author-page__avatar" aria-hidden="true">
        {{ authorName.charAt(0).toUpperCase() || "?" }}
      </div>
      <div class="author-page__who">
        <h1 class="page-title">{{ authorName }}의 기록</h1>
        <p
          v-if="!loading && !error && totalCount"
          class="author-page__stats tnum"
        >
          리뷰 {{ totalCount }}개<template v-if="successRate !== null">
            · 성공률 {{ successRate }}%</template
          ><template v-if="avgTrailLabel"> · 평균 {{ avgTrailLabel }}</template>
        </p>
      </div>
    </header>

    <div v-if="loading" class="author-page__grid" aria-busy="true">
      <ReviewCardSkeleton v-for="i in 4" :key="i" />
    </div>

    <StateBlock
      v-else-if="error"
      kind="error"
      :title="error"
      description="잠시 후 다시 시도해 주세요."
    >
      <AppButton @click="load">다시 시도</AppButton>
    </StateBlock>

    <div v-else-if="reviews.length" class="author-page__grid">
      <ReviewCard
        v-for="review in reviews"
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
        :author-name="null"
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

    <StateBlock
      v-else
      title="아직 작성한 리뷰가 없어요"
      description="이 회원이 리뷰를 남기면 여기에 모여요."
    />
  </div>
</template>

<style scoped>
.author-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.author-page__back {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--touch-min);
  margin-left: calc(var(--space-2) * -1);
  padding: 0 var(--space-3) 0 var(--space-2);
  border: none;
  border-radius: var(--control-radius);
  background: none;
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
  cursor: pointer;
  transition:
    background var(--transition-fast),
    color var(--transition-fast);
}

.author-page__back:hover {
  background: var(--color-sunken);
  color: var(--color-text);
}

.author-page__back-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}

.author-page__head {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-2);
}

/* 프로필 머리와 같은 문법 — 아바타 + 이름 h1 + 한 줄 요약 */
.author-page__avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: var(--avatar-lg);
  height: var(--avatar-lg);
  border-radius: var(--radius-pill);
  background: var(--brand-50);
  font-size: var(--text-xl);
  font-weight: var(--weight-heavy);
  color: var(--brand-600);
}

.author-page__who {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.author-page__head .page-title {
  overflow-wrap: anywhere;
}

.author-page__stats {
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.author-page__grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 1024px) {
  .author-page__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: var(--space-4);
  }
}
</style>
