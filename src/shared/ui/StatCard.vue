<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    value: string | number
    unit?: string
    percent?: number
    accent?: string
    /** 텍스트 값(예: 평균 길)의 글자색 — 등급 strong 토큰 등 */
    accentText?: string
    /** 숫자 통계는 mono. 한글 텍스트 값(예: 평균 길)은 false로 sans 사용 */
    mono?: boolean
  }>(),
  { accent: 'var(--brand-500)', mono: true },
)

const clampedPercent = computed(() => {
  if (props.percent == null) return null
  return Math.max(0, Math.min(100, props.percent))
})
</script>

<template>
  <div class="stat-card" :style="{ '--accent': accent, '--accent-text': accentText }">
    <span class="stat-card__label">{{ label }}</span>
    <div class="stat-card__row">
      <span class="stat-card__value" :class="{ mono, 'stat-card__value--text': !mono }">{{ value }}</span>
      <span v-if="unit" class="stat-card__unit">{{ unit }}</span>
    </div>
    <div v-if="clampedPercent !== null" class="stat-card__bar">
      <div class="stat-card__bar-fill" :style="{ width: `${clampedPercent}%` }" />
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-4) var(--space-5);
  display: flex;
  flex-direction: column;
}

.stat-card__label {
  margin-bottom: var(--space-1);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-muted);
}

.stat-card__row {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-1);
}

.stat-card__value {
  font-size: var(--text-3xl);
  font-weight: var(--weight-heavy);
  letter-spacing: var(--tracking-tight);
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
  line-height: var(--leading-tight);
  white-space: nowrap;
}

/* 한글 텍스트 값 — 좁은 카드에서 안 깨지게 sans + 살짝 작게 */
.stat-card__value--text {
  font-size: var(--text-2xl);
  color: var(--accent-text, var(--color-text));
}

.stat-card__unit {
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-muted);
}

.stat-card__bar {
  margin-top: var(--space-3);
  height: 6px;
  background: var(--color-sunken);
  border-radius: var(--radius-pill);
  overflow: hidden;
}

.stat-card__bar-fill {
  height: 100%;
  background: var(--accent);
  border-radius: inherit;
  transition: width var(--transition-base);
}
</style>
