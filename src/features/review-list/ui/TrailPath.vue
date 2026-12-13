<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { JourneyPoint } from '@/entities/review/types'
import {
  getTrailStepColor,
  getTrailStepLabel,
  normalizeRating,
} from '@/entities/review/lib/trail-grade'
import { formatMonth } from '@/shared/lib/date'

const props = defineProps<{
  points: JourneyPoint[]
}>()

/** 이 개수를 넘으면 기록 점 → 월 점으로 줌아웃 */
const ZOOM_THRESHOLD = 30

/** 여정 순서 — 오래된 기록이 왼쪽(출발점) */
const journey = computed(() =>
  [...props.points].sort((a, b) => a.date.localeCompare(b.date)),
)

const zoomedOut = computed(() => journey.value.length > ZOOM_THRESHOLD)

/* ── 줌인: 기록 점, 월별 그룹 ── */
const monthGroups = computed(() => {
  const groups: Array<{ label: string; items: JourneyPoint[] }> = []
  for (const point of journey.value) {
    const label = formatMonth(point.date)
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.items.push(point)
    else groups.push({ label, items: [point] })
  }
  return groups
})

/* ── 줌아웃: 월 점 (대표 등급 색 + 개수 비례 크기) ── */
const monthDots = computed(() => {
  const agg = new Map<string, { sum: number; count: number }>()
  for (const point of journey.value) {
    const label = formatMonth(point.date)
    const cur = agg.get(label) ?? { sum: 0, count: 0 }
    cur.sum += normalizeRating(point.rating)
    cur.count += 1
    agg.set(label, cur)
  }
  const entries = [...agg.entries()]
  const maxCount = Math.max(...entries.map(([, v]) => v.count), 1)
  return entries.map(([label, { sum, count }]) => {
    const avg = Math.round(sum / count)
    return {
      label,
      count,
      avgLabel: getTrailStepLabel(avg),
      color: getTrailStepColor(avg),
      // 12px ~ 22px, 개수 비례
      size: 12 + Math.round((count / maxCount) * 10),
    }
  })
})

// 처음엔 최신 구간(오른쪽 끝)이 보이게
const scrollEl = ref<HTMLElement>()
onMounted(() => {
  requestAnimationFrame(() => {
    if (scrollEl.value) scrollEl.value.scrollLeft = scrollEl.value.scrollWidth
  })
})

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}
</script>

<template>
  <section v-if="points.length" class="trail-path" aria-label="내가 걸어온 길">
    <div class="trail-path__head">
      <span class="trail-path__title">내가 걸어온 길</span>
      <span class="trail-path__total tnum">기록 {{ points.length }}개</span>
    </div>

    <div ref="scrollEl" class="trail-path__scroll scroll-x-hidden">
      <!-- 줌아웃: 월 점 -->
      <div v-if="zoomedOut" class="trail-path__track">
        <div v-for="dot in monthDots" :key="dot.label" class="trail-path__month">
          <div class="trail-path__dots">
            <button
              type="button"
              class="trail-path__dot"
              :style="{
                background: dot.color,
                backgroundOrigin: 'border-box',
                backgroundRepeat: 'no-repeat',
                width: `${dot.size}px`,
                height: `${dot.size}px`,
              }"
              :aria-label="`${dot.label} 기록 ${dot.count}개 · 평균 ${dot.avgLabel} — 해당 월로 이동`"
              @click="scrollToId(`month-${dot.label}`)"
            />
          </div>
          <span class="trail-path__month-label tnum">{{ dot.label.slice(2) }}</span>
        </div>
      </div>

      <!-- 줌인: 기록 점 -->
      <div v-else class="trail-path__track">
        <div
          v-for="group in monthGroups"
          :key="group.label"
          class="trail-path__month"
        >
          <div class="trail-path__dots">
            <button
              v-for="point in group.items"
              :key="point.id"
              type="button"
              class="trail-path__dot"
              :style="{
                background: getTrailStepColor(point.rating),
                backgroundOrigin: 'border-box',
                backgroundRepeat: 'no-repeat',
              }"
              :aria-label="`${group.label} ${getTrailStepLabel(point.rating)} 기록으로 이동`"
              @click="scrollToId(`log-${point.id}`)"
            />
          </div>
          <span class="trail-path__month-label tnum">{{ group.label.slice(2) }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.trail-path {
  padding: var(--space-3) var(--space-4) var(--space-3);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.trail-path__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}

.trail-path__title {
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.trail-path__total {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.trail-path__scroll {
  overflow-x: auto;
  margin: 0 calc(var(--space-2) * -1);
  padding: 0 var(--space-2);
}

/* 오래된 기록이 왼쪽 — 넉넉하면 폭 전체에 고르게 펼친다 */
.trail-path__track {
  position: relative;
  display: inline-flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  min-width: 100%;
}

/* 여정 선 — 점들 중앙을 가로지르는 길 */
.trail-path__track::before {
  content: '';
  position: absolute;
  left: var(--space-2);
  right: var(--space-2);
  top: 10px;
  height: 3px;
  border-radius: var(--radius-pill);
  background: var(--color-border-strong);
}

.trail-path__month {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}

.trail-path__dots {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 24px;
}

/* 점은 16px, 누르는 영역은 ::after로 넓힌다 */
.trail-path__dot {
  position: relative;
  width: 16px;
  height: 16px;
  padding: 0;
  border-radius: var(--radius-pill);
  border: none;
  box-shadow: 0 0 0 3px var(--color-surface);
  cursor: pointer;
  transition: transform var(--transition-fast);
}

.trail-path__dot::after {
  content: '';
  position: absolute;
  inset: -12px -6px;
}

.trail-path__dot:hover {
  transform: scale(1.2);
}

.trail-path__dot:focus-visible {
  outline: 2px solid var(--brand-500);
  outline-offset: 3px;
}

.trail-path__month-label {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  white-space: nowrap;
}

@media (min-width: 1024px) {
  .trail-path {
    padding: var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .trail-path__dot {
    transition: none;
  }
}
</style>
