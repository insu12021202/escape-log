<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchReviewsByUser } from '@/entities/review/api'
import { fetchAllRooms } from '@/entities/room/api'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import ReviewCard from '@/features/review-list/ui/ReviewCard.vue'
import { getTrailStepLabel } from '@/entities/review/lib/trail-grade'
import ReviewCardSkeleton from '@/features/review-list/ui/ReviewCardSkeleton.vue'
import { getRoomPosterUrl } from '@/shared/api/storage'
import { ERRORS } from '@/shared/lib/messages'

const route = useRoute()
const router = useRouter()
const userId = computed(() => route.params.id as string)

const reviews = ref<Review[]>([])
const rooms = ref<Record<string, Room>>({})
const loading = ref(true)
const error = ref<string | null>(null)

const authorName = computed(
  () => reviews.value[0]?.authorName ?? '익명',
)

const totalCount = computed(() => reviews.value.length)
const successRate = computed(() => {
  if (!totalCount.value) return null
  const ok = reviews.value.filter((r) => r.visitMeta.isSuccess).length
  return Math.round((ok / totalCount.value) * 100)
})

/** 평균 rating을 가장 가까운 길 단계 라벨로 */
const avgTrailLabel = computed(() => {
  if (!totalCount.value) return null
  const sum = reviews.value.reduce((s, r) => s + r.rating, 0)
  const rounded = Math.min(5, Math.max(1, Math.round(sum / totalCount.value)))
  return getTrailStepLabel(rounded)
})

onMounted(async () => {
  try {
    const [data, allRooms] = await Promise.all([
      fetchReviewsByUser(userId.value),
      fetchAllRooms(),
    ])
    reviews.value = data
    rooms.value = Object.fromEntries(allRooms.map((r) => [r.id, r]))
  } catch (e) {
    error.value = ERRORS.loadReviews
    console.error(e)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="author-page">
    <button class="author-page__back" @click="router.back()">← 돌아가기</button>

    <header class="author-page__hero dot-bg">
      <span class="author-page__hero-label">작성자</span>
      <h1 class="author-page__hero-name">{{ authorName }}</h1>
      <div v-if="!loading" class="author-page__hero-stats tnum">
        <span>총 <strong>{{ totalCount }}</strong>개</span>
        <template v-if="successRate !== null">
          <span class="author-page__hero-sep">·</span>
          <span>성공률 <strong>{{ successRate }}%</strong></span>
        </template>
        <template v-if="avgTrailLabel !== null">
          <span class="author-page__hero-sep">·</span>
          <span>평균 <strong>{{ avgTrailLabel }}</strong></span>
        </template>
      </div>
    </header>

    <div v-if="loading" class="author-page__grid">
      <ReviewCardSkeleton v-for="i in 3" :key="i" />
    </div>

    <p v-else-if="error" class="author-page__status author-page__status--error">
      {{ error }}
    </p>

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

    <p v-else class="author-page__status">아직 작성한 리뷰가 없어요.</p>
  </div>
</template>

<style scoped>
.author-page {
  position: relative;
}

.author-page__back {
  background: none;
  border: none;
  color: var(--ink-500);
  font-size: var(--text-md);
  padding: var(--space-1) 0;
  cursor: pointer;
  margin-bottom: var(--space-2);
}

.author-page__back:hover {
  color: var(--ink-1000);
}

.author-page__hero {
  margin: 0 calc(var(--page-gutter) * -1) var(--space-4);
  padding: var(--space-6) var(--page-gutter) var(--space-5);
  background-color: var(--hero-bg);
  color: var(--hero-text);
  border: 1px solid var(--hero-line);
  border-radius: var(--radius-md);
}

.author-page__hero-label {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--hero-text-mute);
}

.author-page__hero-name {
  margin-top: var(--space-2);
  font-size: var(--text-2xl);
  font-weight: 700;
  letter-spacing: -0.005em;
  color: var(--hero-text);
}

.author-page__hero-stats {
  margin-top: var(--space-4);
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--text-xs);
  color: var(--hero-text-dim);
}

.author-page__hero-stats strong {
  color: var(--hero-text);
  font-weight: 600;
}

.author-page__hero-sep {
  opacity: 0.4;
}

.author-page__grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.author-page__status {
  text-align: center;
  padding: var(--space-16) 0;
  color: var(--ink-500);
}

.author-page__status--error {
  color: var(--color-error);
}

@media (min-width: 640px) {
  .author-page__hero {
    margin: 0 calc(var(--page-gutter) * -1) var(--space-5);
    padding: var(--space-8) var(--page-gutter) var(--space-6);
  }
}
</style>
