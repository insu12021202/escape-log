<script setup lang="ts">
// SharedReviewPage — /share/:token  Spec: §6
import { ref, onMounted } from 'vue'
import { getSharedReview } from '@/entities/review/api'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import ReviewDetail from '@/features/review-detail/ui/ReviewDetail.vue'
import { LinkIcon } from '@heroicons/vue/24/outline'
import SkeletonBlock from '@/shared/ui/SkeletonBlock.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import { useYieldShellCta } from '@/shared/lib/shellCta'

const props = defineProps<{ token: string }>()

const review = ref<Review | null>(null)
const room = ref<Room | null>(null)
const loading = ref(true)
const fetchError = ref(false)
// 에러 화면의 "다시 시도"가 화면의 유일한 채운 버튼이 되게 셸 버튼을 낮춰요
useYieldShellCta(() => !loading.value && fetchError.value)

async function load() {
  loading.value = true
  fetchError.value = false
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
}

onMounted(load)
</script>

<template>
  <div class="shared-review">
    <div v-if="loading" class="shared-review__skeleton" aria-busy="true">
      <div class="shared-review__skeleton-col">
        <SkeletonBlock width="40%" height="16px" />
        <SkeletonBlock width="70%" height="32px" />
        <SkeletonBlock height="112px" border-radius="var(--radius-lg)" />
        <SkeletonBlock height="160px" border-radius="var(--radius-lg)" />
      </div>
      <div class="shared-review__skeleton-col">
        <SkeletonBlock width="85%" height="28px" />
        <SkeletonBlock width="60%" height="28px" />
        <SkeletonBlock height="96px" />
        <SkeletonBlock height="200px" border-radius="var(--radius-lg)" />
      </div>
    </div>
    <StateBlock
      v-else-if="fetchError"
      kind="error"
      title="리뷰를 불러오지 못했어요"
      description="잠시 후 다시 시도해 주세요."
    >
      <AppButton @click="load">다시 시도</AppButton>
    </StateBlock>
    <template v-else-if="review && room">
      <p class="shared-review__label">
        <LinkIcon class="shared-review__label-icon" aria-hidden="true" />
        링크로 공유된 기록이에요
      </p>
      <ReviewDetail :review="review" :room="room" shared />
    </template>
    <StateBlock
      v-else
      title="열 수 없는 링크예요"
      description="만료됐거나 삭제된 리뷰예요."
    />
  </div>
</template>

<style scoped>
.shared-review {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.shared-review__label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
}

.shared-review__label-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
  color: var(--brand-600);
}

.shared-review__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.shared-review__skeleton-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 1024px) {
  .shared-review__skeleton {
    display: grid;
    grid-template-columns: var(--detail-aside-width) minmax(0, 1fr);
    gap: var(--space-8);
  }
}
</style>
