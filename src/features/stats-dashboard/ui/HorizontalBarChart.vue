<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRightIcon } from '@heroicons/vue/24/outline'

const props = withDefaults(
  defineProps<{
    /** to가 있으면 행 전체가 그 화면으로 가는 링크가 된다 */
    items: Array<{ label: string; value: number; color?: string; to?: string; linkLabel?: string }>
    color?: string
    showCount?: boolean
  }>(),
  { color: 'var(--color-primary)', showCount: true },
)

const maxValue = computed(() => Math.max(...props.items.map((i) => i.value), 1))
</script>

<template>
  <div class="h-bar-chart">
    <component
      :is="item.to ? 'RouterLink' : 'div'"
      v-for="item in items"
      :key="item.label"
      :to="item.to"
      :aria-label="item.to ? item.linkLabel : undefined"
      class="h-bar-chart__row"
      :class="{ 'h-bar-chart__row--link': item.to }"
    >
      <span class="h-bar-chart__label">{{ item.label }}</span>
      <div class="h-bar-chart__track">
        <div
          class="h-bar-chart__fill"
          :style="{
            width: `${(item.value / maxValue) * 100}%`,
            background: item.color ?? color,
          }"
        />
      </div>
      <span v-if="showCount" class="h-bar-chart__count tnum">{{ item.value }}</span>
      <ChevronRightIcon v-if="item.to" class="h-bar-chart__chevron" aria-hidden="true" />
    </component>
  </div>
</template>

<style scoped>
.h-bar-chart {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.h-bar-chart__row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

/* 링크 행 — 44px 누름 영역, 올리면 바닥이 살짝 선다 */
.h-bar-chart__row--link {
  min-height: var(--touch-min);
  margin: 0 calc(var(--space-2) * -1);
  padding: 0 var(--space-2);
  border-radius: var(--control-radius);
  color: inherit;
  text-decoration: none;
  transition: background var(--transition-fast);
}

.h-bar-chart__row--link:hover {
  background: var(--color-sunken);
}

.h-bar-chart:has(.h-bar-chart__row--link) {
  gap: 0;
}

.h-bar-chart__chevron {
  flex: none;
  width: var(--icon-xs);
  height: var(--icon-xs);
  color: var(--color-text-muted);
}

.h-bar-chart__row--link:hover .h-bar-chart__chevron {
  color: var(--color-text);
}

/* 라벨 열은 세부 평가(SubMetricSummary)와 같은 폭·정렬·크기 — 프로필 패널끼리 한 문법 */
.h-bar-chart__label {
  flex-shrink: 0;
  width: var(--metric-label-width);
  font-size: var(--text-md);
  color: var(--color-text);
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.h-bar-chart__track {
  flex: 1;
  height: var(--bar-height);
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
  overflow: hidden;
}

.h-bar-chart__fill {
  height: 100%;
  min-width: var(--space-1);
  border-radius: var(--radius-pill);
  transition: width var(--transition-base);
}

.h-bar-chart__count {
  flex-shrink: 0;
  width: var(--metric-value-width);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--color-text);
  text-align: right;
}

@media (prefers-reduced-motion: reduce) {
  .h-bar-chart__fill {
    transition: none;
  }
}
</style>
