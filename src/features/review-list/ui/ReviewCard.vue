<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue'
import SpeedBadge from '@/entities/review/ui/SpeedBadge.vue'
import RoomPoster from '@/entities/room/ui/RoomPoster.vue'
import { formatVisitedDate } from '@/shared/lib/date'
import { hasRevealedSpoiler, markSpoilerRevealed } from '@/shared/lib/spoiler'
import {
  getTrailMeta,
  getTrailStepRailColor,
  getTrailStepSoftColor,
  getTrailStepLabel,
  isLifeTheme,
  LIFE_THEME_LABEL,
} from '@/entities/review/lib/trail-grade'

const props = defineProps<{
  rating: number
  summary: string
  vendorName: string
  themeName: string
  region: string
  isSuccess: boolean
  wouldRevisit: boolean
  genreTags: string[]
  authorName?: string | null
  visitedAt?: string | null
  remainingMinutes?: number | null
  hasSpoiler?: boolean
  posterUrl?: string | null
}>()

const trailMeta = computed(() => getTrailMeta(props.rating))
const lifeTheme = computed(() => isLifeTheme(props.rating, props.wouldRevisit))
const gradeLabel = computed(() => (lifeTheme.value ? LIFE_THEME_LABEL : getTrailStepLabel(props.rating)))

const attrs = useAttrs()
const reviewId = computed(() => (attrs['data-id'] as string | undefined) ?? '')
const revealed = ref(hasRevealedSpoiler(reviewId.value))

function reveal() {
  revealed.value = true
  markSpoilerRevealed(reviewId.value)
}

const place = computed(() => [props.vendorName, props.region].filter(Boolean).join(' · '))

const outcome = computed(() => {
  if (!props.isSuccess) return ''
  return props.remainingMinutes != null ? `성공 · ${props.remainingMinutes}분 남김` : '성공'
})

const visibleTags = computed(() => props.genreTags.slice(0, 3))
const extraTagCount = computed(() => Math.max(0, props.genreTags.length - 3))
</script>

<template>
  <!-- 전체 탭 행 — 왼쪽 등급 막대로 훑어보고, 내용 구조는 내 기록 항목과 같다 -->
  <RouterLink
    :to="`/review/${$attrs['data-id']}`"
    class="review-card"
    :style="{ '--grade-bar': getTrailStepRailColor(rating) }"
  >
    <!-- 배치는 grid 영역으로: 모바일은 포스터가 머리·메타 옆, 데스크톱은 한줄평까지 옆.
         날짜는 결과와 같은 메타 줄에 둬 포스터 유무와 상관없이 같은 자리에서 읽힌다 -->
    <div class="review-card__heading">
      <div class="review-card__head">
        <span
          class="review-card__grade"
          :style="{
            color: lifeTheme ? 'var(--paper)' : trailMeta.strongToken,
            background: lifeTheme ? trailMeta.strongToken : getTrailStepSoftColor(rating),
          }"
        >{{ gradeLabel }}</span>
        <span v-if="!isSuccess" class="review-card__fail">실패</span>
        <SpeedBadge :remaining-minutes="remainingMinutes" :is-success="isSuccess" />
      </div>

      <h3 class="review-card__theme">{{ themeName }}</h3>
      <p class="review-card__place">
        {{ place }}<template v-if="authorName">
          <span aria-hidden="true"> · </span>{{ authorName }}</template>
      </p>
    </div>

    <p v-if="outcome || visitedAt" class="review-card__meta tnum">
      <span v-if="outcome">{{ outcome }}</span>
      <span v-if="outcome && visitedAt" aria-hidden="true"> · </span>
      <time v-if="visitedAt" :datetime="visitedAt">{{ formatVisitedDate(visitedAt) }}</time>
    </p>

    <RoomPoster :src="posterUrl" :alt="`${themeName} 포스터`" class="review-card__poster" />

    <div v-if="hasSpoiler && !revealed" class="review-card__spoiler">
      <span>스포일러가 있어요</span>
      <button type="button" class="review-card__spoiler-btn" @click.prevent.stop="reveal">
        한줄평 보기
      </button>
    </div>
    <p v-else-if="summary" class="review-card__summary">{{ summary }}</p>

    <div v-if="visibleTags.length" class="review-card__foot">
      <span v-for="tag in visibleTags" :key="tag" class="review-card__tag">{{ tag }}</span>
      <span v-if="extraTagCount > 0" class="review-card__tag">+{{ extraTagCount }}</span>
    </div>
  </RouterLink>
</template>

<style scoped>
.review-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto 1fr auto auto;
  grid-template-areas:
    'heading poster'
    'meta    poster'
    'summary summary'
    'foot    foot';
  padding: var(--space-4) var(--space-4) var(--space-4) var(--space-5);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  text-decoration: none;
  color: inherit;
  overflow: hidden;
  transition: box-shadow var(--transition-fast);
}

/* 등급 막대 — 카드 모서리를 피한 곧은 막대. 경계 단계는 위·아래 반반 */
.review-card::before {
  content: '';
  position: absolute;
  top: var(--space-4);
  bottom: var(--space-4);
  left: var(--space-2);
  width: var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--grade-bar);
}

.review-card:hover {
  box-shadow: var(--shadow-card-hover);
}

.review-card:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--brand-500);
}

.review-card:has(.room-poster) {
  column-gap: var(--space-4);
}

.review-card__heading {
  grid-area: heading;
  min-width: 0;
}

.review-card__poster {
  grid-area: poster;
  align-self: start;
}

/* 메타(결과·날짜)는 포스터 밑선에 붙여 머리 아래 빈 띠를 채운다 */
.review-card__meta {
  grid-area: meta;
  align-self: end;
  margin-top: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-sub);
}

.review-card__summary,
.review-card__spoiler {
  grid-area: summary;
}

.review-card__foot {
  grid-area: foot;
}

.review-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.review-card__grade,
.review-card__fail {
  display: inline-flex;
  align-items: center;
  height: var(--badge-height-sm);
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}

.review-card__fail {
  background: var(--color-error-bg);
  color: var(--color-error);
}


.review-card__theme {
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.review-card__place {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-text-sub);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.review-card__summary {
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

/* 스포일러 — 가벼운 안내 한 줄 + 보기 버튼 */
.review-card__spoiler {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.review-card__spoiler-btn {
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

.review-card__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-3);
}


.review-card__tag {
  display: inline-flex;
  align-items: center;
  height: var(--badge-height-sm);
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
  font-size: var(--text-xs);
  color: var(--color-text-sub);
}

@media (min-width: 1024px) {
  .review-card {
    padding: var(--space-5) var(--space-5) var(--space-5) var(--space-6);
  }

  .review-card__theme {
    font-size: var(--text-xl);
  }

  /* 데스크톱은 폭이 넉넉해 한줄평까지 포스터 옆에 — 남는 높이는 한줄평 칸이 받는다 */
  .review-card {
    grid-template-rows: auto auto 1fr auto;
    grid-template-areas:
      'heading poster'
      'meta    poster'
      'summary poster'
      'foot    foot';
  }

  .review-card__meta {
    align-self: start;
  }
}
</style>
