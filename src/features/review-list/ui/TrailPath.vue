<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import type { JourneyPoint } from '@/entities/review/types'
import {
  TRAIL_META,
  countTrailGrades,
  getTrailShareColor,
  getTrailStepColor,
  getTrailStepLabel,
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

/* ── 줌아웃: 월 점 (등급 비율로 나눠 칠함 + 개수 비례 크기) ── */
const monthDots = computed(() => {
  const ratingsByMonth = new Map<string, number[]>()
  for (const point of journey.value) {
    const label = formatMonth(point.date)
    const list = ratingsByMonth.get(label) ?? []
    list.push(point.rating)
    ratingsByMonth.set(label, list)
  }
  const entries = [...ratingsByMonth.entries()]
  const maxCount = Math.max(...entries.map(([, ratings]) => ratings.length), 1)
  return entries.map(([label, ratings]) => {
    const counts = countTrailGrades(ratings)
    // 0개인 등급은 읽지 않는다
    const share = (['flower', 'grass', 'dirt'] as const)
      .filter((grade) => counts[grade] > 0)
      .map((grade) => `${TRAIL_META[grade].label} ${counts[grade]}개`)
      .join(', ')
    return {
      label,
      count: ratings.length,
      share,
      color: getTrailShareColor(counts),
      // 12px ~ 22px, 개수 비례
      size: 12 + Math.round((ratings.length / maxCount) * 10),
    }
  })
})

// 처음엔 최신 구간(오른쪽 끝)이 보이게.
// 넘칠 때는 월 단위 스냅을 켜서 쉬는 상태에서 왼쪽 첫 월이 반쯤 잘리지 않게 한다.
// (오른쪽 끝에 월 하나 폭의 여백을 둬, 끝 근처에 항상 월 경계 스냅 지점이 생긴다)
const scrollEl = ref<HTMLElement>()
const overflowing = ref(false)
const scrolledFromStart = ref(false)

function onScroll() {
  scrolledFromStart.value = (scrollEl.value?.scrollLeft ?? 0) > 1
}

onMounted(() => {
  requestAnimationFrame(async () => {
    const el = scrollEl.value
    if (!el) return
    overflowing.value = el.scrollWidth > el.clientWidth + 1
    if (!overflowing.value) return
    await nextTick()
    el.scrollLeft = el.scrollWidth
    onScroll()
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
      <span class="trail-path__total tnum">{{ points.length }}개</span>
    </div>

    <div
      ref="scrollEl"
      class="trail-path__scroll scroll-x-hidden"
      :class="{ 'is-scrolled': scrolledFromStart, 'is-overflow': overflowing }"
      @scroll.passive="onScroll"
    >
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
              :aria-label="`${dot.label} 기록 ${dot.count}개, ${dot.share}. 이 달 기록으로 이동`"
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
  display: none;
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

.trail-path__scroll.is-overflow {
  scroll-snap-type: x mandatory;
  scroll-padding-inline: var(--space-2);
}

.trail-path__scroll.is-overflow .trail-path__track {
  padding-right: var(--space-12);
}

/* 앞쪽 기록이 더 있다는 단서 — 왼쪽 가장자리를 흐린다 */
.trail-path__scroll.is-scrolled {
  -webkit-mask-image: linear-gradient(to right, transparent, #000 var(--space-2));
  mask-image: linear-gradient(to right, transparent, #000 var(--space-2));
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
  top: calc(var(--space-3) - 2px);
  height: var(--rail-w);
  border-radius: var(--radius-pill);
  background: var(--color-border-strong);
}

.trail-path__month {
  position: relative;
  scroll-snap-align: start;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}

.trail-path__dots {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-height: calc(var(--touch-min) - var(--space-5));
}

/* 점은 --node-size, 누르는 영역은 ::after로 넓힌다 */
.trail-path__dot {
  position: relative;
  width: var(--node-size);
  height: var(--node-size);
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
  inset: calc((var(--touch-min) - var(--node-size)) / -2);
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

  /* 모바일은 첫 기록을 위로 올리려 머리 줄을 숨기고(부제와 중복), 패널에서만 보인다 */
  .trail-path__head {
    display: flex;
  }
}

@media (prefers-reduced-motion: reduce) {
  .trail-path__dot {
    transition: none;
  }
}
</style>
