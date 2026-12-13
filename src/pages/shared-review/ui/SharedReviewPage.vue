<script setup lang="ts">
// SharedReviewPage — /share/:token  Spec: §6
import { ref, onMounted } from 'vue'
import { getSharedReview } from '@/entities/review/api'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import ReviewDetail from '@/features/review-detail/ui/ReviewDetail.vue'
import AppSpinner from '@/shared/ui/AppSpinner.vue'
import { ERRORS } from '@/shared/lib/messages'

const props = defineProps<{ token: string }>()

const review = ref<Review | null>(null)
const room = ref<Room | null>(null)
const loading = ref(true)
const fetchError = ref(false)

onMounted(async () => {
  try {
    const result = await getSharedReview(props.token)
    if (result) {
      review.value = result.review
      room.value = result.room
    }
  } catch (e) {
    fetchError.value = true
    console.error(e)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="shared-review">
    <AppSpinner v-if="loading" />
    <p v-else-if="fetchError" class="shared-review__status shared-review__status--error">
      {{ ERRORS.loadReview }}
    </p>
    <template v-else-if="review && room">
      <p class="shared-review__badge">공유된 리뷰</p>
      <ReviewDetail :review="review" :room="room" />
    </template>
    <div v-else class="shared-review__error">
      <p class="shared-review__error-title">열 수 없는 링크예요</p>
      <p class="shared-review__error-desc">만료됐거나 삭제된 리뷰예요</p>
    </div>
  </div>
</template>

<style scoped>
.shared-review {
  max-width: var(--content-max);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.shared-review__status {
  color: var(--color-text-muted);
  text-align: center;
  padding: var(--space-10) 0;
}

.shared-review__status--error {
  color: var(--color-error);
}

.shared-review__badge {
  font-size: var(--text-sm);
  color: var(--brand-500);
  background: var(--brand-50);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-xs);
  align-self: flex-start;
}

.shared-review__error {
  padding: var(--space-12) 0;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.shared-review__error-title {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--color-error);
}

.shared-review__error-desc {
  font-size: var(--text-md);
  color: var(--color-text-muted);
}
</style>
