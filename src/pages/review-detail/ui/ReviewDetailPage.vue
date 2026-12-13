<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchReviewById, enableSharing, deleteReview } from '@/entities/review/api'
import { searchRooms } from '@/entities/room/api'
import { supabase } from '@/shared/api/supabase'
import { shareReviewViaKakao } from '@/shared/lib/kakao'
import {
  getTrailStepLabel,
  isLifeTheme,
  LIFE_THEME_LABEL,
} from '@/entities/review/lib/trail-grade'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import {
  ArrowLeftIcon,
  EllipsisHorizontalIcon,
  PencilSquareIcon,
  ShareIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'
import ReviewDetail from '@/features/review-detail/ui/ReviewDetail.vue'
import SkeletonBlock from '@/shared/ui/SkeletonBlock.vue'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import IconButton from '@/shared/ui/IconButton.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import { useToastStore } from '@/shared/model/toast'
import { COMMON, CONFIRM, ERRORS, TOAST } from '@/shared/lib/messages'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()

const review = ref<Review | null>(null)
const room = ref<Room | null>(null)
const loading = ref(true)
const fetchError = ref(false)
const currentUserId = ref<string | null>(null)

const sharing = ref(false)

const showDeleteDialog = ref(false)
const deleting = ref(false)

// 더보기 메뉴 — 파괴적 행동(삭제)을 주 행동 줄에서 내린다
const moreOpen = ref(false)
const moreRef = ref<HTMLElement | null>(null)

function onDocClick(e: MouseEvent) {
  if (moreOpen.value && moreRef.value && !moreRef.value.contains(e.target as Node)) {
    moreOpen.value = false
  }
}

function onDocKey(e: KeyboardEvent) {
  if (e.key === 'Escape') moreOpen.value = false
}

function openDelete() {
  moreOpen.value = false
  showDeleteDialog.value = true
}

async function handleShare() {
  if (!review.value || !room.value || sharing.value) return
  sharing.value = true
  try {
    const token = await enableSharing(review.value.id)
    review.value = { ...review.value, shareToken: token, visibility: 'link' }

    const r = review.value
    const gradeLabel = isLifeTheme(r.rating, r.visitMeta.wouldRevisit)
      ? LIFE_THEME_LABEL
      : getTrailStepLabel(r.rating)

    const result = await shareReviewViaKakao({
      token,
      vendorName: room.value.vendorName,
      themeName: room.value.themeName,
      gradeLabel,
      summary: r.summary,
      isSuccess: r.visitMeta.isSuccess,
    })

    if (result === 'copied') toast.info(TOAST.linkCopied)
    else if (result === 'failed') toast.error(ERRORS.share)
  } catch {
    toast.error(ERRORS.share)
  } finally {
    sharing.value = false
  }
}

async function handleDelete() {
  if (!review.value || deleting.value) return
  deleting.value = true
  try {
    await deleteReview(review.value.id, review.value.photos)
    showDeleteDialog.value = false
    router.push('/')
  } catch {
    toast.error(TOAST.reviewDeleteFailed)
    deleting.value = false
  }
}

const isOwner = () =>
  review.value && currentUserId.value && review.value.userId === currentUserId.value

async function load() {
  loading.value = true
  fetchError.value = false
  try {
    const id = route.params.id as string
    const [data, { data: { user } }] = await Promise.all([
      fetchReviewById(id),
      supabase.auth.getUser(),
    ])
    if (!data) return
    review.value = data
    currentUserId.value = user?.id ?? null

    const allRooms = await searchRooms('')
    room.value = allRooms.find((r) => r.id === data.roomId) ?? null
  } catch (e) {
    fetchError.value = true
    console.error(e)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onDocKey)
  load()
})

onUnmounted(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onDocKey)
})
</script>

<template>
  <div class="review-detail-page">
    <div class="review-detail-page__nav">
      <RouterLink to="/" class="review-detail-page__back">
        <ArrowLeftIcon class="review-detail-page__back-icon" aria-hidden="true" /> 내 기록
      </RouterLink>
    </div>

    <!-- 로딩 — 요약(테마·등급·사실)과 서술 2단 골격 -->
    <div v-if="loading" class="review-detail-page__skeleton" aria-busy="true">
      <div class="review-detail-page__skeleton-col">
        <SkeletonBlock width="40%" height="16px" />
        <SkeletonBlock width="70%" height="32px" />
        <SkeletonBlock height="112px" border-radius="var(--radius-lg)" />
        <SkeletonBlock height="160px" border-radius="var(--radius-lg)" />
        <SkeletonBlock height="56px" border-radius="var(--control-radius)" />
      </div>
      <div class="review-detail-page__skeleton-col">
        <SkeletonBlock width="85%" height="28px" />
        <SkeletonBlock width="60%" height="28px" />
        <SkeletonBlock height="96px" />
        <SkeletonBlock height="200px" border-radius="var(--radius-lg)" />
      </div>
    </div>

    <StateBlock
      v-else-if="fetchError"
      kind="error"
      title="리뷰를 불러오지 못했어요"
      description="잠시 후 다시 시도해 주세요."
    >
      <AppButton @click="load">다시 시도</AppButton>
    </StateBlock>
    <ReviewDetail v-else-if="review && room" :review="review" :room="room">
      <!-- 더보기는 sticky 요약 안에 둬 스크롤해도 닿는다 -->
      <template v-if="isOwner()" #tools>
        <div ref="moreRef" class="review-detail-page__more">
          <IconButton
            label="더보기"
            :aria-expanded="moreOpen"
            aria-haspopup="menu"
            @click="moreOpen = !moreOpen"
          >
            <EllipsisHorizontalIcon />
          </IconButton>
          <div v-if="moreOpen" class="review-detail-page__menu" role="menu">
            <button
              type="button"
              role="menuitem"
              class="review-detail-page__menu-item review-detail-page__menu-item--danger"
              @click="openDelete"
            >
              <TrashIcon class="review-detail-page__menu-icon" aria-hidden="true" />
              리뷰 삭제
            </button>
          </div>
        </div>
      </template>
      <template v-if="isOwner()" #actions>
        <AppButton size="lg" block :loading="sharing" @click="handleShare">
          <ShareIcon class="review-detail-page__btn-icon" aria-hidden="true" />
          공유하기
        </AppButton>
        <AppButton variant="secondary" block :to="`/review/${review.id}/edit`">
          <PencilSquareIcon class="review-detail-page__btn-icon" aria-hidden="true" />
          수정하기
        </AppButton>
      </template>
    </ReviewDetail>
    <StateBlock
      v-else
      :title="ERRORS.reviewNotFound"
      description="삭제됐거나 볼 수 없는 리뷰예요."
    >
      <AppButton variant="secondary" to="/">내 기록으로</AppButton>
    </StateBlock>

    <!-- 삭제 확인 다이얼로그 -->
    <ConfirmDialog
      :visible="showDeleteDialog"
      :title="CONFIRM.deleteReviewTitle"
      :message="CONFIRM.deleteReviewMessage"
      :confirm-label="COMMON.delete"
      variant="danger"
      @confirm="handleDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>

<style scoped>
.review-detail-page__nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: var(--touch-min);
  margin-bottom: var(--space-3);
}

.review-detail-page__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--touch-min);
  margin-left: calc(var(--space-2) * -1);
  padding: 0 var(--space-3) 0 var(--space-2);
  border-radius: var(--control-radius);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
  text-decoration: none;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.review-detail-page__back:hover {
  background: var(--color-sunken);
  color: var(--color-text);
}

.review-detail-page__back-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}

.review-detail-page__more {
  position: relative;
  margin-right: calc(var(--space-2) * -1);
}

.review-detail-page__menu {
  position: absolute;
  top: calc(100% + var(--space-1));
  right: 0;
  z-index: 20;
  min-width: var(--menu-min-width);
  padding: var(--space-1);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-pop);
}

.review-detail-page__menu-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: var(--touch-min);
  padding: 0 var(--space-3);
  border: none;
  border-radius: var(--radius-sm);
  background: none;
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  cursor: pointer;
}

.review-detail-page__menu-item:hover {
  background: var(--color-sunken);
}

.review-detail-page__menu-item--danger {
  color: var(--color-error);
}

.review-detail-page__menu-icon,
.review-detail-page__btn-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}

.review-detail-page__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.review-detail-page__skeleton-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 1024px) {
  .review-detail-page__skeleton {
    display: grid;
    grid-template-columns: var(--detail-aside-width) minmax(0, 1fr);
    gap: var(--space-8);
  }
}
</style>
