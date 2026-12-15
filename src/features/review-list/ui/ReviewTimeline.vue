<script setup lang="ts">
import { computed } from 'vue'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import TrailMilestone from '@/features/review-list/ui/TrailMilestone.vue'
import { getRoomPosterUrl } from '@/shared/api/storage'
import { formatMonth } from '@/shared/lib/date'

const props = withDefaults(
  defineProps<{
    reviews: Review[]
    rooms: Record<string, Room>
    /** 월 구분 표지 표시 — 날짜순이 아닌 정렬(꽃길순 등)에서는 끈다 */
    groupByMonth?: boolean
  }>(),
  { groupByMonth: true },
)

interface TimelineItem {
  review: Review
  room: Room
  /** 진입 애니메이션 stagger용 전역 인덱스 */
  index: number
}

// 룸 정보가 있는 리뷰만 마일스톤으로. (목록 화면과 동일 규칙)
const items = computed(() =>
  props.reviews
    .map((review) => ({ review, room: props.rooms[review.roomId] }))
    .filter((it): it is { review: Review; room: Room } => !!it.room),
)

/** 방문일이 없는 기록 묶음 — 최신순에서 맨 뒤에 모인다 (F1) */
const NO_VISIT = 'none'

/** "2026.05" → "2026년 5월" — 레일 위 월 표지 */
function monthLabel(month: string): string {
  if (month === NO_VISIT) return '방문일 없음'
  const [y, m] = month.split('.')
  return `${y}년 ${Number(m)}월`
}

/** 월 단위 섹션 — groupByMonth가 꺼지면 단일 섹션 */
const sections = computed(() => {
  const out: Array<{ label: string | null; items: TimelineItem[] }> = []
  items.value.forEach(({ review, room }, index) => {
    const label = props.groupByMonth
      ? review.visitedAt
        ? formatMonth(review.visitedAt)
        : NO_VISIT
      : null
    const last = out[out.length - 1]
    if (last && last.label === label) last.items.push({ review, room, index })
    else out.push({ label, items: [{ review, room, index }] })
  })
  return out
})
</script>

<template>
  <!-- 레일은 목록 전체를 한 줄로 관통한다. 월 표지는 레일 위에 얹힌다. -->
  <div class="review-timeline">
    <template v-for="(section, si) in sections" :key="section.label ?? si">
      <div
        v-if="section.label"
        :id="`month-${section.label}`"
        class="review-timeline__month"
      >
        <span class="review-timeline__month-label tnum">{{ monthLabel(section.label) }}</span>
      </div>
      <TrailMilestone
        v-for="{ review, room, index } in section.items"
        :key="review.id"
        :index="index"
        :review-id="review.id"
        :rating="review.rating"
        :summary="review.summary"
        :vendor-name="room.vendorName"
        :theme-name="room.themeName"
        :region="room.region"
        :is-success="review.visitMeta.isSuccess"
        :would-revisit="review.visitMeta.wouldRevisit"
        :visited-at="review.visitedAt"
        :remaining-minutes="review.visitMeta.remainingMinutes"
        :has-spoiler="review.hasSpoiler"
        :poster-url="room.posterPath ? getRoomPosterUrl(room.posterPath) : null"
      />
    </template>
  </div>
</template>

<style scoped>
.review-timeline {
  position: relative;
  display: flex;
  flex-direction: column;
}

/* 바탕 레일 — 첫 표지부터 마지막 기록까지 끊기지 않는다 */
.review-timeline::before {
  content: '';
  position: absolute;
  top: var(--space-3);
  bottom: var(--space-8);
  left: calc(var(--rail-x) - var(--rail-w) / 2);
  width: var(--rail-w);
  border-radius: var(--radius-pill);
  background: var(--color-border-strong);
}

/* ── 월 표지: 레일 위에 얹힌 라벨 ── */
.review-timeline__month {
  position: relative;
  z-index: 1;
  padding: var(--space-2) 0 var(--space-3);
}

.review-timeline__month-label {
  display: inline-flex;
  align-items: center;
  height: var(--marker-height);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-bg);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  color: var(--color-text-sub);
}
</style>
