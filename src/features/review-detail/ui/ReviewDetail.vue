<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import AppBadge from '@/shared/ui/AppBadge.vue'
import TrailDots from '@/entities/review/ui/TrailDots.vue'
import SpeedBadge from '@/entities/review/ui/SpeedBadge.vue'
import {
  getTrailMeta,
  getTrailStepSoftColor,
  getTrailStepLabel,
  isLifeTheme,
  LIFE_THEME_LABEL,
} from '@/entities/review/lib/trail-grade'
import { getPhotoPublicUrl, getRoomPosterUrl } from '@/shared/api/storage'
import { makeSerial } from '@/shared/lib/serial'
import { formatFullDate, formatVisitedDate } from '@/shared/lib/date'
import { useFocusTrap } from '@/shared/lib/useFocusTrap'
import { hasRevealedSpoiler, markSpoilerRevealed } from '@/shared/lib/spoiler'

const props = defineProps<{
  review: Review
  room: Room
}>()

const trailMeta = computed(() => getTrailMeta(props.review.rating))
const trailLabel = computed(() =>
  isLifeTheme(props.review.rating, props.review.visitMeta.wouldRevisit)
    ? LIFE_THEME_LABEL
    : getTrailStepLabel(props.review.rating),
)
const lifeTheme = computed(() =>
  isLifeTheme(props.review.rating, props.review.visitMeta.wouldRevisit),
)

const SUB_METRIC_LABELS: Record<string, string> = {
  puzzleQuality: '퍼즐 퀄리티',
  storyDirection: '스토리/연출',
  setQuality: '장치/세트 퀄리티',
  horror: '공포도',
  puzzleDifficulty: '퍼즐 난이도',
  clearDifficulty: '클리어 난이도',
}

const VISIBILITY_LABEL: Record<string, string> = {
  group: '회원 공개',
  private: '나만 보기',
  link: '링크 공개',
}

// 스포일러 — 이전에 펼친 적 있는 리뷰는 자동 노출
const spoilerRevealed = ref(hasRevealedSpoiler(props.review.id))

function revealSpoiler() {
  spoilerRevealed.value = true
  markSpoilerRevealed(props.review.id)
}

const serial = computed(() => makeSerial(props.review.id))

// 포스터 로드 실패 시 깨진 이미지 대신 숨김 (텍스트만 노출)
const posterFailed = ref(false)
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
    <!-- 다크 hero 카드 -->
    <header class="review-detail__hero dot-bg">
      <div class="review-detail__hero-top">
        <span class="review-detail__hero-label">리뷰 기록</span>
        <span class="review-detail__hero-serial mono">{{ serial }}</span>
      </div>

      <div class="review-detail__hero-cols">
        <div class="review-detail__hero-text">
          <p class="review-detail__hero-vendor">{{ room.vendorName }}</p>
          <h2 class="review-detail__hero-theme">{{ room.themeName }}</h2>
          <span class="review-detail__hero-region">{{ room.region }}</span>
        </div>
        <img
          v-if="room.posterPath && !posterFailed"
          :src="getRoomPosterUrl(room.posterPath)"
          :alt="`${room.themeName} 포스터`"
          class="review-detail__hero-poster"
          @error="posterFailed = true"
        />
      </div>

      <div class="review-detail__hero-result">
        <div class="review-detail__hero-rating">
          <span
            class="review-detail__hero-grade"
            :class="{ 'review-detail__hero-grade--life': lifeTheme }"
            :style="{
              color: lifeTheme ? 'var(--paper)' : trailMeta.strongToken,
              background: lifeTheme
                ? trailMeta.strongToken
                : getTrailStepSoftColor(review.rating),
            }"
          >{{ trailLabel }}</span>
          <TrailDots :rating="review.rating" size="md" />
        </div>
        <div class="review-detail__hero-status">
          <SpeedBadge
            :remaining-minutes="review.visitMeta.remainingMinutes"
            :is-success="review.visitMeta.isSuccess"
          />
          <AppBadge :kind="review.visitMeta.isSuccess ? 'success' : 'error'" size="md">
            {{ review.visitMeta.isSuccess ? '성공' : '실패' }}
          </AppBadge>
        </div>
      </div>
    </header>

    <!-- 한줄평 카드 -->
    <div class="review-detail__summary-card">
      <div v-if="spoilerLocked" class="review-detail__scratch-veil scratch">
        <div class="review-detail__scratch-label">
          <span class="review-detail__scratch-eyebrow">스포일러</span>
          <p>가려진 내용이에요</p>
          <button type="button" @click="revealSpoiler">내용 보기</button>
        </div>
      </div>
      <p v-else class="review-detail__summary-text">{{ review.summary }}</p>
    </div>

    <!-- 보조 지표 -->
    <section class="review-detail__section">
      <span class="review-detail__section-title">세부 평가</span>
      <div class="review-detail__metrics">
        <div
          v-for="(value, key) in review.subMetrics"
          :key="key"
          class="review-detail__metric"
        >
          <div class="review-detail__metric-row">
            <span class="review-detail__metric-label">
              {{ SUB_METRIC_LABELS[key] ?? key }}
            </span>
            <span class="review-detail__metric-value mono tnum">
              {{ value.toFixed(1) }}
            </span>
          </div>
          <div class="review-detail__metric-track">
            <div
              class="review-detail__metric-fill"
              :style="{ width: (value / 5) * 100 + '%' }"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- 방문 정보 -->
    <section class="review-detail__section">
      <span class="review-detail__section-title">방문 정보</span>
      <div class="review-detail__meta-grid">
        <div class="review-detail__meta-cell">
          <span class="review-detail__meta-cell-label">인원</span>
          <span class="review-detail__meta-cell-value">
            {{ review.visitMeta.headcount }}명
          </span>
        </div>
        <div
          v-if="review.visitMeta.remainingMinutes !== null"
          class="review-detail__meta-cell"
        >
          <span class="review-detail__meta-cell-label">남은 시간</span>
          <span class="review-detail__meta-cell-value">
            {{ review.visitMeta.remainingMinutes }}분
          </span>
        </div>
        <div class="review-detail__meta-cell">
          <span class="review-detail__meta-cell-label">재방문</span>
          <span class="review-detail__meta-cell-value">
            {{ review.visitMeta.wouldRevisit ? '다시 갈래요' : '안 갈래요' }}
          </span>
        </div>
        <div v-if="review.visitedAt" class="review-detail__meta-cell">
          <span class="review-detail__meta-cell-label">방문일</span>
          <span class="review-detail__meta-cell-value mono tnum">
            {{ formatVisitedDate(review.visitedAt) }}
          </span>
        </div>
      </div>

      <div v-if="review.visitMeta.genreTags.length" class="review-detail__tag-block">
        <span class="review-detail__tag-title">태그</span>
        <div class="review-detail__tags">
          <span
            v-for="tag in review.visitMeta.genreTags"
            :key="tag"
            class="review-detail__tag"
          >{{ tag }}</span>
        </div>
      </div>
    </section>

    <!-- 본문 -->
    <section v-if="review.body" class="review-detail__section">
      <span class="review-detail__section-title">후기</span>
      <div v-if="spoilerLocked" class="review-detail__scratch-veil scratch">
        <div class="review-detail__scratch-label">
          <span class="review-detail__scratch-eyebrow">스포일러</span>
          <p>가려진 내용이에요</p>
          <button type="button" @click="revealSpoiler">내용 보기</button>
        </div>
      </div>
      <p v-else class="review-detail__body">{{ review.body }}</p>
    </section>

    <!-- 사진 -->
    <section v-if="review.photos.length" class="review-detail__section">
      <span class="review-detail__section-title">
        사진 {{ photoCount }}
      </span>
      <div class="review-detail__photos">
        <img
          v-for="(path, i) in review.photos"
          :key="i"
          :src="getPhotoPublicUrl(path)"
          :alt="`사진 ${i + 1}`"
          class="review-detail__photo"
          @click="openLightbox(review.photos, i)"
        />
      </div>
    </section>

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
        <img
          :src="lightboxUrl"
          class="lightbox__img"
          alt="사진 크게 보기"
          @click.stop
        />
        <button class="lightbox__close mono" aria-label="닫기" @click="closeLightbox">✕</button>
        <template v-if="lightboxPhotos.length > 1">
          <button class="lightbox__nav lightbox__nav--prev" aria-label="이전 사진" @click.stop="prev">‹</button>
          <button class="lightbox__nav lightbox__nav--next" aria-label="다음 사진" @click.stop="next">›</button>
          <span class="lightbox__counter mono tnum">
            {{ (lightboxIndex ?? 0) + 1 }} / {{ lightboxPhotos.length }}
          </span>
        </template>
      </div>
    </Teleport>

    <!-- 메타 푸터 -->
    <footer class="review-detail__footer">
      <div class="review-detail__footer-left">
        <RouterLink
          v-if="review.authorName"
          :to="`/author/${review.userId}`"
          class="review-detail__author"
        >
          {{ review.authorName }}
        </RouterLink>
        <AppBadge kind="soft" size="sm">
          {{ VISIBILITY_LABEL[review.visibility] ?? review.visibility }}
        </AppBadge>
      </div>
      <span v-if="formatFullDate(review.createdAt)" class="review-detail__date mono tnum">
        {{ formatFullDate(review.createdAt) }}
      </span>
    </footer>
  </article>
</template>

<style scoped>
.review-detail {
  max-width: var(--content-max);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ── 밝은 hero ── */
.review-detail__hero {
  position: relative;
  background-color: var(--hero-bg);
  color: var(--hero-text);
  border: 1px solid var(--hero-line);
  border-radius: var(--radius-lg);
  padding: var(--space-6) var(--space-5) var(--space-5);
}

.review-detail__hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.review-detail__hero-label {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--hero-text-mute);
}

.review-detail__hero-serial {
  font-size: var(--text-xs);
  color: var(--hero-text-mute);
  letter-spacing: 0.08em;
}

.review-detail__hero-cols {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.review-detail__hero-text {
  flex: 1;
  min-width: 0;
}

.review-detail__hero-poster {
  flex-shrink: 0;
  width: 80px;
  height: 112px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  margin-top: var(--space-4);
  background: var(--hero-chip-bg);
}

.review-detail__hero-vendor {
  margin-top: var(--space-4);
  font-size: var(--text-sm);
  color: var(--hero-text-dim);
  letter-spacing: 0.02em;
}

.review-detail__hero-theme {
  margin-top: 2px;
  font-size: var(--text-2xl);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--hero-text);
}

.review-detail__hero-region {
  display: inline-block;
  margin-top: var(--space-3);
  padding: var(--space-1) var(--space-2);
  background: var(--hero-chip-bg);
  color: var(--hero-text);
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 500;
}

.review-detail__hero-result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--hero-line);
}

.review-detail__hero-status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.review-detail__hero-rating {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.review-detail__hero-grade {
  font-size: var(--text-sm);
  font-weight: 700;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  letter-spacing: -0.01em;
}

.review-detail__hero-grade--life {
}

/* ── 한줄평 카드 ── */
.review-detail__summary-card {
  position: relative;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-5) var(--space-5);
}

.review-detail__summary-card::before {
  content: '';
  position: absolute;
  top: 14px;
  bottom: 14px;
  left: 0;
  width: 4px;
  background: var(--brand-500);
  border-radius: 0 2px 2px 0;
}

.review-detail__summary-text {
  font-size: var(--text-lg);
  line-height: 1.55;
  color: var(--ink-1000);
  font-weight: 500;
}

.review-detail__summary-text::before {
  content: '“';
  font-size: var(--text-3xl);
  color: var(--ink-300);
  float: left;
  margin: calc(var(--space-1) * -1) var(--space-2) 0 calc(var(--space-1) * -1);
  line-height: 1;
}

/* ── 스크래치 베일 ── */
.review-detail__scratch-veil {
  min-height: 90px;
  border-radius: var(--radius-sm);
  padding: var(--space-5) var(--space-5);
  display: flex;
  align-items: center;
  justify-content: center;
}

.review-detail__scratch-label {
  text-align: center;
}

.review-detail__scratch-eyebrow {
  font-size: var(--text-xs);
  font-weight: 600;
  color: color-mix(in srgb, var(--paper) 60%, transparent);
}

.review-detail__scratch-label p {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--paper);
}

.review-detail__scratch-label button {
  margin-top: var(--space-3);
  padding: var(--space-2) var(--space-4);
  background: var(--paper);
  color: var(--ink-1000);
  border: none;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
  transition: opacity var(--transition-fast);
}

.review-detail__scratch-label button:hover {
  opacity: 0.9;
}

/* ── 섹션 ── */
.review-detail__section {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-5) var(--space-5) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.review-detail__section-title {
  margin-bottom: var(--space-1);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--ink-600);
}

/* ── 보조 지표 (horizontal bars) ── */
.review-detail__metrics {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
}

.review-detail__metric-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.review-detail__metric-label {
  font-size: var(--text-xs);
  font-weight: 500;
  color: var(--ink-600);
}

.review-detail__metric-value {
  font-size: var(--text-xs);
  color: var(--ink-900);
}

.review-detail__metric-track {
  margin-top: var(--space-2);
  height: 4px;
  background: var(--ink-150);
  border-radius: var(--radius-xs);
  overflow: hidden;
}

.review-detail__metric-fill {
  height: 100%;
  background: var(--brand-500);
  border-radius: var(--radius-xs);
  transition: width var(--transition-base);
}

/* ── 방문 메타 그리드 ── */
.review-detail__meta-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-3);
}

.review-detail__meta-cell {
  background: var(--ink-50);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-sm);
  padding: var(--space-3) var(--space-4);
  display: flex;
  flex-direction: column;
}

.review-detail__meta-cell-label {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--ink-500);
}

.review-detail__meta-cell-value {
  margin-top: var(--space-1);
  font-size: var(--text-lg);
  font-weight: 700;
  color: var(--ink-1000);
}

.review-detail__tag-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.review-detail__tag-title {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--ink-500);
}

.review-detail__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.review-detail__tag {
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--ink-700);
  font-size: var(--text-xs);
  white-space: nowrap;
}

/* ── 본문 ── */
.review-detail__body {
  font-size: var(--text-md);
  line-height: 1.75;
  color: var(--ink-800);
  white-space: pre-wrap;
  padding: 0 2px;
}

/* ── 사진 ── */
.review-detail__photos {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-2);
}

.review-detail__photo {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: transform 0.18s, opacity 0.18s;
}

.review-detail__photo:hover {
  opacity: 1;
  transform: scale(1.01);
}

/* ── 라이트박스 ── */
.lightbox {
  position: fixed;
  inset: 0;
  background: color-mix(in srgb, var(--ink-1000) 94%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.lightbox__img {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  border-radius: var(--radius-xs);
}

.lightbox__close {
  position: fixed;
  top: calc(16px + env(safe-area-inset-top, 0px));
  right: calc(20px + env(safe-area-inset-right, 0px));
  background: none;
  border: none;
  color: var(--paper);
  font-size: var(--text-2xl);
  cursor: pointer;
  line-height: 1;
  padding: var(--space-1) var(--space-2);
  opacity: 0.85;
}

.lightbox__close:hover {
  opacity: 1;
}

.lightbox__nav {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  background: color-mix(in srgb, var(--paper) 12%, transparent);
  border: none;
  color: var(--paper);
  font-size: var(--text-4xl);
  line-height: 1;
  padding: var(--space-3) var(--space-4);
  cursor: pointer;
  border-radius: var(--radius-sm);
  transition: background var(--transition-fast);
}

.lightbox__nav:hover {
  background: color-mix(in srgb, var(--paper) 22%, transparent);
}

.lightbox__nav--prev {
  left: 12px;
}

.lightbox__nav--next {
  right: 12px;
}

.lightbox__counter {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  color: color-mix(in srgb, var(--paper) 75%, transparent);
  font-size: var(--text-sm);
  letter-spacing: 0.04em;
}

/* ── 푸터 ── */
.review-detail__footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  background: transparent;
}

.review-detail__footer-left {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.review-detail__author {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--ink-700);
  text-decoration: none;
  transition: color var(--transition-fast);
}

.review-detail__author:hover {
  color: var(--brand-500);
  text-decoration: underline;
}

.review-detail__date {
  font-size: var(--text-xs);
  color: var(--ink-500);
  letter-spacing: 0.02em;
}
</style>
