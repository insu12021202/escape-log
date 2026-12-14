<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { LockClosedIcon, XMarkIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/vue/24/outline'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import SpeedBadge from '@/entities/review/ui/SpeedBadge.vue'
import RoomPoster from '@/entities/room/ui/RoomPoster.vue'
import {
  TRAIL_STEPS,
  getTrailMeta,
  getTrailStepColor,
  normalizeRating,
  isLifeTheme,
  LIFE_THEME_LABEL,
} from '@/entities/review/lib/trail-grade'
import { getPhotoPublicUrl, getRoomPosterUrl } from '@/shared/api/storage'
import { formatFullDate, formatVisitedDate } from '@/shared/lib/date'
import { useFocusTrap } from '@/shared/lib/useFocusTrap'
import { hasRevealedSpoiler, markSpoilerRevealed } from '@/shared/lib/spoiler'

const props = defineProps<{
  review: Review
  room: Room
  /** 공유 링크로 보는 화면 — 공개 범위 표시를 숨긴다 */
  shared?: boolean
}>()

const step = computed(() => normalizeRating(props.review.rating))
const stepInfo = computed(() => TRAIL_STEPS.find((s) => s.value === step.value) ?? TRAIL_STEPS[0]!)
const trailMeta = computed(() => getTrailMeta(props.review.rating))
const lifeTheme = computed(() =>
  isLifeTheme(props.review.rating, props.review.visitMeta.wouldRevisit),
)

/** 세부 평가 — 품질은 막대 + 숫자, 성향은 낮음~높음 척도 (direction §6) */
const QUALITY_METRICS = [
  { key: 'puzzleQuality', label: '퍼즐' },
  { key: 'storyDirection', label: '스토리·연출' },
  { key: 'setQuality', label: '장치·세트' },
] as const

const TENDENCY_METRICS = [
  { key: 'horror', label: '공포도' },
  { key: 'puzzleDifficulty', label: '퍼즐 난이도' },
  { key: 'clearDifficulty', label: '클리어 난이도' },
] as const

const VISIBILITY_LABEL: Record<string, string> = {
  group: '회원 공개',
  private: '나만 보기',
  link: '링크 공개',
}

const place = computed(() =>
  [props.room.region, props.review.visitedAt ? formatVisitedDate(props.review.visitedAt) : '']
    .filter(Boolean)
    .join(' · '),
)

// 스포일러 — 이전에 펼친 적 있는 리뷰는 자동 노출
const spoilerRevealed = ref(hasRevealedSpoiler(props.review.id))

function revealSpoiler() {
  spoilerRevealed.value = true
  markSpoilerRevealed(props.review.id)
}

const spoilerLocked = computed(
  () => props.review.hasSpoiler && !spoilerRevealed.value,
)
const photoCount = computed(() => props.review.photos.length)

// 라이트박스
const lightboxPhotos = ref<string[]>([])
const lightboxIndex = ref<number | null>(null)
const lightboxRef = ref<HTMLElement | null>(null)
const lightboxOpen = computed(() => lightboxIndex.value !== null)

useFocusTrap(lightboxRef, lightboxOpen)

const lightboxUrl = computed(() =>
  lightboxIndex.value !== null
    ? getPhotoPublicUrl(lightboxPhotos.value[lightboxIndex.value]!)
    : null,
)

function openLightbox(photos: string[], index: number) {
  lightboxPhotos.value = photos
  lightboxIndex.value = index
  document.addEventListener('keydown', onKeydown)
  document.body.style.overflow = 'hidden'
}

function closeLightbox() {
  lightboxIndex.value = null
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
}

function prev() {
  if (lightboxIndex.value === null) return
  lightboxIndex.value =
    (lightboxIndex.value - 1 + lightboxPhotos.value.length) % lightboxPhotos.value.length
}

function next() {
  if (lightboxIndex.value === null) return
  lightboxIndex.value = (lightboxIndex.value + 1) % lightboxPhotos.value.length
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') closeLightbox()
  else if (e.key === 'ArrowLeft') prev()
  else if (e.key === 'ArrowRight') next()
}

onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <article class="review-detail">
    <!-- 왼쪽(데스크톱 sticky): 테마 → 등급 사다리 → 사실 → 행동 -->
    <div class="review-detail__summary">
      <header class="review-detail__hero">
        <!-- 포스터가 있으면 머리의 주인공: 왼쪽에 크게. 없거나 못 불러오면 글이 폭을 쓴다 -->
        <RoomPoster
          :src="room.posterPath ? getRoomPosterUrl(room.posterPath) : null"
          :alt="`${room.themeName} 포스터`"
          size="hero"
        />
        <div class="review-detail__hero-text">
          <div class="review-detail__vendor-row">
            <p class="review-detail__vendor">{{ room.vendorName }}</p>
            <div class="review-detail__tools"><slot name="tools" /></div>
          </div>
          <h1 class="review-detail__theme">{{ room.themeName }}</h1>
          <p v-if="place" class="review-detail__place tnum">{{ place }}</p>
        </div>
      </header>

      <!-- 등급 사다리: 5단계 길 중 이 기록의 칸만 색으로 -->
      <section class="review-detail__ladder" aria-label="재미 등급">
        <div class="review-detail__ladder-head">
          <span
            v-if="lifeTheme"
            class="review-detail__life"
            :style="{ background: trailMeta.strongToken }"
          >{{ LIFE_THEME_LABEL }}</span>
          <strong class="review-detail__grade" :style="{ color: trailMeta.strongToken }">
            {{ stepInfo.label }}
          </strong>
          <span class="review-detail__grade-hint">{{ stepInfo.hint }}</span>
        </div>
        <ol class="review-detail__steps">
          <li
            v-for="s in TRAIL_STEPS"
            :key="s.value"
            class="review-detail__step"
            :class="{ 'is-current': s.value === step }"
            :aria-current="s.value === step ? 'true' : undefined"
          >
            <span
              class="review-detail__step-bar"
              :style="{ background: getTrailStepColor(s.value) }"
            />
            <span class="review-detail__step-label">{{ s.label }}</span>
          </li>
        </ol>
      </section>

      <!-- 사실 2×2 -->
      <dl class="review-detail__facts">
        <div class="review-detail__fact">
          <dt>결과</dt>
          <dd>
            <span
              class="review-detail__outcome"
              :class="review.visitMeta.isSuccess ? 'is-success' : 'is-fail'"
            >{{ review.visitMeta.isSuccess ? '성공' : '실패' }}</span>
            <SpeedBadge
              :remaining-minutes="review.visitMeta.remainingMinutes"
              :is-success="review.visitMeta.isSuccess"
            />
          </dd>
        </div>
        <div class="review-detail__fact">
          <dt>남은 시간</dt>
          <dd class="tnum">
            {{ review.visitMeta.remainingMinutes !== null ? `${review.visitMeta.remainingMinutes}분` : '—' }}
          </dd>
        </div>
        <div class="review-detail__fact">
          <dt>인원</dt>
          <dd class="tnum">{{ review.visitMeta.headcount }}명</dd>
        </div>
        <div class="review-detail__fact">
          <dt>재방문</dt>
          <dd>{{ review.visitMeta.wouldRevisit ? '다시 갈래요' : '안 갈래요' }}</dd>
        </div>
      </dl>

      <div v-if="$slots.actions" class="review-detail__actions">
        <slot name="actions" />
      </div>
    </div>

    <!-- 오른쪽: 한줄평 → 후기 → 세부 평가 → 태그 → 사진 → 작성 정보 -->
    <div class="review-detail__story">
      <!-- 한줄평 — 오른쪽 열의 정점. 카드 없이 바탕 위 큰 인용 -->
      <blockquote v-if="!spoilerLocked" class="review-detail__quote">{{ review.summary }}</blockquote>

      <section v-if="spoilerLocked" class="review-detail__plain">
        <h2 class="review-detail__heading">한줄평 · 후기</h2>
        <div class="review-detail__spoiler scratch">
          <LockClosedIcon class="review-detail__spoiler-icon" aria-hidden="true" />
          <p class="review-detail__spoiler-text">스포일러가 있어 가려 두었어요</p>
          <button type="button" class="review-detail__spoiler-btn" @click="revealSpoiler">
            내용 보기
          </button>
        </div>
      </section>
      <section v-else-if="review.body" class="review-detail__plain">
        <h2 class="review-detail__heading">후기</h2>
        <p class="review-detail__body">{{ review.body }}</p>
      </section>

      <section class="review-detail__block">
        <h2 class="review-detail__heading">세부 평가</h2>
        <div class="review-detail__metric-groups">
          <div>
            <h3 class="review-detail__subheading">완성도</h3>
            <ul class="review-detail__quality">
              <li v-for="m in QUALITY_METRICS" :key="m.key" class="review-detail__quality-row">
                <span class="review-detail__metric-label">{{ m.label }}</span>
                <span class="review-detail__quality-track" aria-hidden="true">
                  <span
                    class="review-detail__quality-fill"
                    :style="{ width: (review.subMetrics[m.key] / 5) * 100 + '%' }"
                  />
                </span>
                <span class="review-detail__quality-value tnum">
                  {{ review.subMetrics[m.key].toFixed(1) }}<span class="sr-only"> / 5</span>
                </span>
              </li>
            </ul>
          </div>
          <div>
            <div class="review-detail__subheading-row">
              <h3 class="review-detail__subheading">성향</h3>
              <span class="review-detail__scale-ends" aria-hidden="true">
                <span>낮음</span><span>높음</span>
              </span>
            </div>
            <ul class="review-detail__tendency">
              <li v-for="m in TENDENCY_METRICS" :key="m.key" class="review-detail__tendency-row">
                <span class="review-detail__metric-label">{{ m.label }}</span>
                <span
                  class="review-detail__scale"
                  role="img"
                  :aria-label="`${m.label} 5단계 중 ${Math.round(review.subMetrics[m.key])}`"
                >
                  <span
                    v-for="n in 5"
                    :key="n"
                    class="review-detail__scale-dot"
                    :class="{ 'is-on': n <= Math.round(review.subMetrics[m.key]) }"
                  />
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>


      <section v-if="review.photos.length" class="review-detail__block">
        <h2 class="review-detail__heading">사진 <span class="tnum">{{ photoCount }}</span></h2>
        <div class="review-detail__photos">
          <button
            v-for="(path, i) in review.photos"
            :key="i"
            type="button"
            class="review-detail__photo-btn"
            :aria-label="`사진 ${i + 1} 크게 보기`"
            @click="openLightbox(review.photos, i)"
          >
            <img :src="getPhotoPublicUrl(path)" :alt="`사진 ${i + 1}`" class="review-detail__photo" />
          </button>
        </div>
      </section>

      <div v-if="review.visitMeta.genreTags.length" class="review-detail__tags" aria-label="장르">
        <span v-for="tag in review.visitMeta.genreTags" :key="tag" class="review-detail__tag">
          {{ tag }}
        </span>
      </div>

      <footer class="review-detail__footer">
        <RouterLink
          v-if="review.authorName"
          :to="`/author/${review.userId}`"
          class="review-detail__author"
        >
          {{ review.authorName }}
        </RouterLink>
        <span v-if="!shared" class="review-detail__visibility">
          {{ VISIBILITY_LABEL[review.visibility] ?? review.visibility }}
        </span>
        <span v-if="formatFullDate(review.createdAt)" class="review-detail__date tnum">
          {{ formatFullDate(review.createdAt) }} 작성
        </span>
      </footer>
    </div>

    <!-- 라이트박스 -->
    <Teleport to="body">
      <div
        v-if="lightboxUrl"
        ref="lightboxRef"
        class="lightbox"
        role="dialog"
        aria-modal="true"
        aria-label="사진 크게 보기"
        @click="closeLightbox"
      >
        <img :src="lightboxUrl" class="lightbox__img" alt="사진 크게 보기" @click.stop />
        <button class="lightbox__close" aria-label="닫기" @click="closeLightbox">
          <XMarkIcon aria-hidden="true" />
        </button>
        <template v-if="lightboxPhotos.length > 1">
          <button class="lightbox__nav lightbox__nav--prev" aria-label="이전 사진" @click.stop="prev">
            <ChevronLeftIcon aria-hidden="true" />
          </button>
          <button class="lightbox__nav lightbox__nav--next" aria-label="다음 사진" @click.stop="next">
            <ChevronRightIcon aria-hidden="true" />
          </button>
          <span class="lightbox__counter tnum">
            {{ (lightboxIndex ?? 0) + 1 }} / {{ lightboxPhotos.length }}
          </span>
        </template>
      </div>
    </Teleport>
  </article>
</template>

<style scoped>
.review-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.review-detail__summary,
.review-detail__story {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

/* ── 테마 ── */
.review-detail__hero {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
}

.review-detail__hero-text {
  flex: 1;
  min-width: 0;
}

.review-detail__vendor-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: var(--touch-min);
  margin-top: calc(var(--space-2) * -1);
}

.review-detail__vendor {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
}

.review-detail__theme {
  margin-top: var(--space-1);
  font-size: var(--text-3xl);
  font-weight: var(--weight-heavy);
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.review-detail__place {
  margin-top: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

/* 포스터가 있으면 지점·테마명·장소를 한 묶음으로 포스터 밑선에 붙이고,
   더보기만 머리 오른쪽 위 모서리에 따로 둔다. 글이 더보기 밑으로 들어가지 않게 위 여백을 남긴다 */
.review-detail__hero:has(.room-poster) {
  position: relative;
  align-items: stretch;
}

.review-detail__hero:has(.room-poster) .review-detail__hero-text {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding-top: var(--touch-min);
}

/* 더보기가 없는 화면(공유 받은 화면)은 위 여백을 두지 않는다 */
.review-detail__hero:has(.room-poster):has(.review-detail__tools:empty) .review-detail__hero-text {
  padding-top: 0;
}

/* 포스터 옆 좁은 글 칸 — 긴 테마명은 줄 길이를 고르게 */
.review-detail__hero:has(.room-poster) .review-detail__theme {
  text-wrap: balance;
}

.review-detail__hero:has(.room-poster) .review-detail__vendor-row {
  min-height: 0;
  margin-top: 0;
}

.review-detail__hero:has(.room-poster) .review-detail__tools {
  position: absolute;
  top: 0;
  right: 0;
}

/* ── 등급 사다리 ── */
.review-detail__ladder {
  padding: var(--space-5);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.review-detail__ladder-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.review-detail__life {
  align-self: center;
  display: inline-flex;
  align-items: center;
  height: var(--badge-height-md);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  color: var(--paper);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
}

.review-detail__grade {
  font-size: var(--text-2xl);
  font-weight: var(--weight-heavy);
  letter-spacing: var(--tracking-tight);
}

.review-detail__grade-hint {
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.review-detail__steps {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--space-1);
  list-style: none;
}

.review-detail__step {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.review-detail__step-bar {
  height: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
}

.review-detail__step:not(.is-current) .review-detail__step-bar {
  opacity: var(--trail-dim-opacity);
}

.review-detail__step-label {
  font-size: var(--text-xs);
  text-align: center;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.review-detail__step.is-current .review-detail__step-label {
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

/* ── 사실 2×2 ── */
.review-detail__facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--color-border);
}

.review-detail__fact {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3) var(--space-4);
  background: var(--color-surface);
}

.review-detail__fact dt {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.review-detail__fact dd {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.review-detail__outcome.is-success {
  color: var(--color-success);
}

.review-detail__outcome.is-fail {
  color: var(--color-error);
}

.review-detail__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

/* ── 서술 ── */
.review-detail__block {
  padding: var(--space-5);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.review-detail__plain {
  padding: 0;
}

.review-detail__heading {
  margin-bottom: var(--space-3);
  font-size: var(--text-base);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.review-detail__subheading {
  margin-bottom: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-muted);
}

/* 한줄평 — 인용 부호는 왼쪽 선으로, 들여쓰기는 블록 전체에 */
.review-detail__quote {
  padding: var(--space-2) 0 var(--space-2) var(--space-5);
  border-left: var(--space-1) solid var(--brand-500);
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-snug, 1.4);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
  white-space: pre-line;
}

/* 스포일러 — 어두운 면은 유지하되 한 줄 높이로 낮춘다 */
.review-detail__spoiler {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
  border-radius: var(--radius-lg);
}

.review-detail__spoiler-icon {
  flex: none;
  width: var(--icon-sm);
  height: var(--icon-sm);
  color: color-mix(in srgb, var(--paper) 80%, transparent);
}

.review-detail__spoiler-text {
  flex: 1;
  font-size: var(--text-sm);
  color: var(--paper);
}

.review-detail__spoiler-btn {
  flex: none;
  min-height: var(--touch-min);
  padding: 0 var(--space-4);
  border: none;
  border-radius: var(--control-radius);
  background: var(--paper);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  cursor: pointer;
}

.review-detail__body {
  font-size: var(--text-base);
  line-height: var(--leading-relaxed, 1.7);
  color: var(--color-text);
  white-space: pre-line;
}

/* ── 세부 평가 ── */
.review-detail__metric-groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.review-detail__quality,
.review-detail__tendency {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  list-style: none;
}

.review-detail__quality-row {
  display: grid;
  grid-template-columns: var(--metric-label-width) 1fr var(--space-10);
  align-items: center;
  gap: var(--space-3);
}

.review-detail__metric-label {
  font-size: var(--text-md);
  color: var(--color-text);
}

.review-detail__quality-track {
  height: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
  overflow: hidden;
}

.review-detail__quality-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--brand-500);
}

.review-detail__quality-value {
  text-align: right;
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}

.review-detail__tendency-row {
  display: grid;
  grid-template-columns: var(--metric-label-width) 1fr;
  align-items: center;
  gap: var(--space-3);
}

.review-detail__subheading-row {
  display: grid;
  grid-template-columns: var(--metric-label-width) 1fr;
  gap: var(--space-3);
  align-items: baseline;
}

.review-detail__scale {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--space-1);
}

.review-detail__scale-dot {
  height: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
}

.review-detail__scale-dot.is-on {
  background: var(--ink-700);
}

.review-detail__scale-ends {
  grid-column: 2;
  display: flex;
  justify-content: space-between;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

/* ── 장르·사진 ── */
.review-detail__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.review-detail__tag {
  display: inline-flex;
  align-items: center;
  height: var(--badge-height-md);
  padding: 0 var(--space-3);
  border-radius: var(--radius-pill);
  background: var(--color-sunken);
  font-size: var(--text-sm);
  color: var(--color-text-sub);
}

.review-detail__photos {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-2);
}

.review-detail__photo-btn {
  padding: 0;
  border: none;
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--color-sunken);
  cursor: zoom-in;
}

.review-detail__photo {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

/* ── 작성 정보 ── */
.review-detail__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  padding: 0;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.review-detail__author {
  display: inline-flex;
  align-items: center;
  min-height: var(--touch-min);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.review-detail__date {
  margin-left: auto;
}

/* ── 라이트박스 ── */
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--ink-1000) 94%, transparent);
}

.lightbox__img {
  max-width: 92vw;
  max-height: 84vh;
  object-fit: contain;
  border-radius: var(--radius-sm);
}

.lightbox__close,
.lightbox__nav {
  position: absolute;
  display: grid;
  place-items: center;
  width: var(--touch-min);
  height: var(--touch-min);
  padding: var(--space-2);
  border: none;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--paper) 12%, transparent);
  color: var(--paper);
  cursor: pointer;
}

.lightbox__close:hover,
.lightbox__nav:hover {
  background: color-mix(in srgb, var(--paper) 22%, transparent);
}

.lightbox__close {
  top: calc(var(--space-4) + env(safe-area-inset-top, 0px));
  right: var(--space-4);
}

.lightbox__nav {
  top: 50%;
  transform: translateY(-50%);
}

.lightbox__nav--prev {
  left: var(--space-4);
}

.lightbox__nav--next {
  right: var(--space-4);
}

.lightbox__counter {
  position: absolute;
  bottom: calc(var(--space-6) + env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--text-sm);
  color: color-mix(in srgb, var(--paper) 75%, transparent);
}

/* ── 데스크톱: 좌 sticky 요약 + 우 서술 ── */
@media (min-width: 1024px) {
  .review-detail {
    display: grid;
    grid-template-columns: var(--detail-aside-width) minmax(0, 1fr);
    gap: var(--space-8);
    align-items: start;
  }

  .review-detail__summary {
    position: sticky;
    top: var(--space-8);
  }

  .review-detail__theme {
    font-size: var(--text-4xl);
  }

  .review-detail__block {
    padding: var(--space-6);
  }

  .review-detail__quote {
    font-size: var(--text-2xl);
  }

  .review-detail__metric-groups {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-12);
  }
}
</style>
