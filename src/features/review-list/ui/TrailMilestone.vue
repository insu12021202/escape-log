<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, type ComponentPublicInstance } from 'vue'
import SpeedBadge from '@/entities/review/ui/SpeedBadge.vue'
import RoomPoster from '@/entities/room/ui/RoomPoster.vue'
import { formatVisitedDate } from '@/shared/lib/date'
import { hasRevealedSpoiler, markSpoilerRevealed } from '@/shared/lib/spoiler'
import {
  getTrailMeta,
  getTrailStepColor,
  getTrailStepRailColor,
  getTrailStepLabel,
  isLifeTheme,
  LIFE_THEME_LABEL,
} from '@/entities/review/lib/trail-grade'

const props = defineProps<{
  reviewId: string
  index: number
  rating: number
  summary: string
  vendorName: string
  themeName: string
  region: string
  isSuccess: boolean
  wouldRevisit: boolean
  visitedAt?: string | null
  remainingMinutes?: number | null
  hasSpoiler?: boolean
  posterUrl?: string | null
}>()

const meta = computed(() => getTrailMeta(props.rating))
const lifeTheme = computed(() => isLifeTheme(props.rating, props.wouldRevisit))
const gradeLabel = computed(() => (lifeTheme.value ? LIFE_THEME_LABEL : getTrailStepLabel(props.rating)))

const revealed = ref(hasRevealedSpoiler(props.reviewId))
function reveal() {
  revealed.value = true
  markSpoilerRevealed(props.reviewId)
}

const place = computed(() => [props.vendorName, props.region].filter(Boolean).join(' · '))

const outcome = computed(() => {
  if (!props.isSuccess) return ''
  return props.remainingMinutes != null ? `성공 · ${props.remainingMinutes}분 남김` : '성공'
})

// 스크롤 진입 시 한 번만 나타난다 (reduce-motion이면 즉시 표시).
const root = ref<ComponentPublicInstance | null>(null)
const visible = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  const el = root.value?.$el as HTMLElement | undefined
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduce || !el || typeof IntersectionObserver === 'undefined') {
    visible.value = true
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visible.value = true
          observer?.disconnect()
        }
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
  )
  observer.observe(el)
})

onBeforeUnmount(() => observer?.disconnect())

// 화면 진입 batch가 한꺼번에 안 뜨도록 짧게 계단식 지연.
const revealDelay = computed(() => `${(props.index % 6) * 45}ms`)
</script>

<template>
  <RouterLink
    ref="root"
    :id="`log-${reviewId}`"
    :to="`/review/${reviewId}`"
    class="trail-milestone"
    :class="{ 'trail-milestone--visible': visible }"
    :style="{
      transitionDelay: visible ? revealDelay : '0ms',
      '--segment': getTrailStepRailColor(rating),
      '--node': getTrailStepColor(rating),
    }"
  >
    <!-- 레일 구간(이 기록의 등급 색) + 노드(등급만) -->
    <span class="trail-milestone__rail" aria-hidden="true">
      <span class="trail-milestone__node" />
    </span>

    <!-- 배치는 grid 영역으로: 모바일은 포스터가 머리·메타 옆, 데스크톱은 한줄평까지 옆.
         날짜는 결과와 같은 메타 줄에 둬 포스터 유무와 상관없이 같은 자리에서 읽힌다 -->
    <div class="trail-milestone__card">
      <div class="trail-milestone__heading">
        <div class="trail-milestone__head">
          <!-- 노드·레일이 이미 등급 색을 말하므로 여기서는 이름만(인생테마는 특별형이라 칩) -->
          <span
            v-if="lifeTheme"
            class="trail-milestone__life"
            :style="{ background: meta.strongToken }"
          >{{ LIFE_THEME_LABEL }}</span>
          <span v-else class="trail-milestone__grade">{{ gradeLabel }}</span>
          <span v-if="!isSuccess" class="trail-milestone__fail">실패</span>
          <SpeedBadge :remaining-minutes="remainingMinutes" :is-success="isSuccess" />
        </div>

        <h3 class="trail-milestone__theme">{{ themeName }}</h3>
        <p v-if="place" class="trail-milestone__place">{{ place }}</p>
      </div>

      <p v-if="outcome || visitedAt" class="trail-milestone__meta tnum">
        <span v-if="outcome">{{ outcome }}</span>
        <span v-if="outcome && visitedAt" aria-hidden="true"> · </span>
        <time v-if="visitedAt" :datetime="visitedAt">{{ formatVisitedDate(visitedAt) }}</time>
      </p>

      <RoomPoster :src="posterUrl" :alt="`${themeName} 포스터`" class="trail-milestone__poster" />

      <div v-if="hasSpoiler && !revealed" class="trail-milestone__spoiler">
        <span>스포일러가 있어요</span>
        <button type="button" class="trail-milestone__spoiler-btn" @click.prevent.stop="reveal">
          한줄평 보기
        </button>
      </div>
      <p v-else-if="summary" class="trail-milestone__summary">{{ summary }}</p>
    </div>
  </RouterLink>
</template>

<style scoped>
.trail-milestone {
  --node-top: var(--space-5);
  position: relative;
  display: flex;
  gap: var(--space-3);
  border-radius: var(--radius-md);
  text-decoration: none;
  color: inherit;
  /* 진입 전 상태 */
  opacity: 0;
  transform: translateY(var(--space-2));
  transition: opacity 0.5s ease, transform 0.5s var(--ease-out);
}

.trail-milestone--visible {
  opacity: 1;
  transform: translateY(0);
}

/* ── 레일 + 노드 ── */
.trail-milestone__rail {
  position: relative;
  flex: none;
  width: calc(var(--rail-x) * 2);
}

/* 이 기록의 구간 — 노드에서 다음 항목 시작까지 등급 색 */
.trail-milestone__rail::before {
  content: '';
  position: absolute;
  top: calc(var(--node-top) + var(--node-size) / 2);
  bottom: calc(var(--node-top) * -1 - var(--node-size) / 2);
  left: calc(var(--rail-x) - var(--rail-w) / 2);
  width: var(--rail-w);
  background: var(--segment);
}

.trail-milestone:last-child .trail-milestone__rail::before {
  bottom: var(--space-6);
  border-radius: 0 0 var(--radius-pill) var(--radius-pill);
}

.trail-milestone__node {
  position: absolute;
  z-index: 1;
  top: var(--node-top);
  left: calc(var(--rail-x) - var(--node-size) / 2);
  width: var(--node-size);
  height: var(--node-size);
  border-radius: var(--radius-pill);
  background: var(--node);
  box-shadow: 0 0 0 var(--node-ring-w) var(--color-bg);
}

/* ── 기록 ── */
.trail-milestone__card {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    'heading poster'
    'meta    poster'
    'summary summary';
  margin-bottom: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  transition: box-shadow var(--transition-fast);
}

.trail-milestone:hover .trail-milestone__card {
  box-shadow: var(--shadow-card-hover);
}

.trail-milestone:focus-visible {
  outline: none;
}

.trail-milestone:focus-visible .trail-milestone__card {
  box-shadow: 0 0 0 2px var(--brand-500);
}

.trail-milestone__card:has(.room-poster) {
  column-gap: var(--space-4);
}

.trail-milestone__heading {
  grid-area: heading;
  min-width: 0;
}

.trail-milestone__poster {
  grid-area: poster;
  align-self: start;
}

/* 메타(결과·날짜)는 포스터 밑선에 붙여 머리 아래 빈 띠를 채운다 */
.trail-milestone__meta {
  grid-area: meta;
  align-self: end;
  margin-top: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-sub);
}

.trail-milestone__summary,
.trail-milestone__spoiler {
  grid-area: summary;
}

.trail-milestone__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.trail-milestone__grade {
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  color: var(--color-text-sub);
}

.trail-milestone__life {
  display: inline-flex;
  align-items: center;
  height: var(--badge-height-sm);
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  color: var(--paper);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}

.trail-milestone__fail {
  display: inline-flex;
  align-items: center;
  height: var(--badge-height-sm);
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--color-error-bg);
  color: var(--color-error);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}


.trail-milestone__theme {
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.trail-milestone__place {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-text-sub);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.trail-milestone__summary {
  margin-top: var(--space-2);
  font-size: var(--text-md);
  line-height: var(--leading-normal);
  color: var(--color-text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.trail-milestone__spoiler {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.trail-milestone__spoiler-btn {
  min-height: var(--touch-min);
  margin-block: calc((var(--touch-min) - 1.5em) / -2);
  padding: 0 var(--space-2);
  border: none;
  background: none;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--brand-600);
  text-decoration: underline;
  text-underline-offset: var(--underline-offset);
  cursor: pointer;
}

@media (min-width: 1024px) {
  .trail-milestone__card {
    padding: var(--space-5);
  }

  .trail-milestone__theme {
    font-size: var(--text-xl);
  }

  /* 데스크톱은 폭이 넉넉해 한줄평까지 포스터 옆에 — 남는 높이는 한줄평 칸이 받는다 */
  .trail-milestone__card {
    grid-template-rows: auto auto 1fr;
    grid-template-areas:
      'heading poster'
      'meta    poster'
      'summary poster';
  }

  .trail-milestone__meta {
    align-self: start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .trail-milestone {
    transition: none;
  }
}
</style>
