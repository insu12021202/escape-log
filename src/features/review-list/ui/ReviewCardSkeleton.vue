<script setup lang="ts">
import SkeletonBlock from '@/shared/ui/SkeletonBlock.vue'
</script>

<template>
  <!-- 목록 항목과 같은 골격: 레일 자리 + 흰 면(등급·제목·장소·한줄평) -->
  <div class="review-card-skeleton" aria-hidden="true">
    <span class="review-card-skeleton__rail" />
    <div class="review-card-skeleton__card">
      <SkeletonBlock width="56px" height="22px" border-radius="var(--radius-pill)" />
      <SkeletonBlock width="55%" height="22px" />
      <SkeletonBlock width="40%" height="14px" />
      <SkeletonBlock width="90%" height="16px" />
    </div>
  </div>
</template>

<style scoped>
.review-card-skeleton {
  display: flex;
  gap: var(--space-3);
}

.review-card-skeleton__rail {
  flex: none;
  width: 22px;
  margin-top: var(--space-5);
  height: 16px;
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
}

.review-card-skeleton__card {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}
</style>
