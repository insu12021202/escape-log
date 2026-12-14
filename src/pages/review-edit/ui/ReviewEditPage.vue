<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { fetchReviewById } from '@/entities/review/api'
import type { Review } from '@/entities/review/types'
import { ArrowLeftIcon } from '@heroicons/vue/24/outline'
import ReviewCreateForm from '@/features/review-create/ui/ReviewCreateForm.vue'
import SkeletonBlock from '@/shared/ui/SkeletonBlock.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import { ERRORS } from '@/shared/lib/messages'

const route = useRoute()
const review = ref<Review | null>(null)
const loading = ref(true)
const fetchError = ref(false)

async function load() {
  loading.value = true
  fetchError.value = false
  try {
    const id = route.params.id as string
    review.value = await fetchReviewById(id)
  } catch (e) {
    fetchError.value = true
    console.error(e)
  } finally {
    loading.value = false
  }
}

onMounted(load)

const initialData = computed(() => {
  if (!review.value) return undefined
  const r = review.value
  return {
    roomId: r.roomId,
    visitedAt: r.visitedAt,
    rating: r.rating,
    summary: r.summary,
    subMetrics: r.subMetrics,
    isSuccess: r.visitMeta.isSuccess,
    remainingMinutes: r.visitMeta.remainingMinutes,
    headcount: r.visitMeta.headcount,
    genreTags: r.visitMeta.genreTags,
    customGenre: r.visitMeta.customGenre,
    wouldRevisit: r.visitMeta.wouldRevisit,
    body: r.body,
    hasSpoiler: r.hasSpoiler,
    visibility: r.visibility,
    photos: r.photos,
  }
})
</script>

<template>
  <div class="review-edit-page">
    <RouterLink :to="`/review/${$route.params.id}`" class="review-edit-page__back">
      <ArrowLeftIcon class="review-edit-page__back-icon" aria-hidden="true" /> 상세로 돌아가기
    </RouterLink>
    <h1 class="page-title review-edit-page__title">리뷰 수정</h1>
    <div v-if="loading" class="review-edit-page__skeleton" aria-busy="true">
      <SkeletonBlock width="30%" height="20px" />
      <SkeletonBlock height="48px" border-radius="var(--control-radius)" />
      <SkeletonBlock height="48px" border-radius="var(--control-radius)" />
      <SkeletonBlock width="30%" height="20px" />
      <SkeletonBlock height="96px" border-radius="var(--control-radius)" />
    </div>
    <StateBlock
      v-else-if="fetchError"
      kind="error"
      title="리뷰를 불러오지 못했어요"
      description="잠시 후 다시 시도해 주세요."
    >
      <AppButton @click="load">다시 시도</AppButton>
    </StateBlock>
    <ReviewCreateForm
      v-else-if="review && initialData"
      mode="edit"
      :review-id="review.id"
      :initial-data="initialData"
    />
    <StateBlock v-else :title="ERRORS.reviewNotFound" description="삭제됐거나 볼 수 없는 리뷰예요.">
      <AppButton variant="secondary" to="/">내 기록으로</AppButton>
    </StateBlock>
  </div>
</template>

<style scoped>
.review-edit-page__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--touch-min);
  margin-left: calc(var(--space-2) * -1);
  padding: 0 var(--space-3) 0 var(--space-2);
  border-radius: var(--control-radius);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
  text-decoration: none;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.review-edit-page__back:hover {
  background: var(--color-sunken);
  color: var(--color-text);
}

.review-edit-page__back-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
  flex-shrink: 0;
}

.review-edit-page__title {
  margin: var(--space-3) 0 var(--space-8);
}

.review-edit-page__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: var(--form-max);
}
</style>
