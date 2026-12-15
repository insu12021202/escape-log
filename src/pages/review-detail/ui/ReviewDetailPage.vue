<script setup lang="ts">
import { ref, onMounted } from 'vue'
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
  PencilSquareIcon,
  ShareIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'
import ReviewDetail from '@/features/review-detail/ui/ReviewDetail.vue'
import SkeletonBlock from '@/shared/ui/SkeletonBlock.vue'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import MoreMenu, { type MoreMenuItem } from '@/shared/ui/MoreMenu.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import { useYieldShellCta } from '@/shared/lib/shellCta'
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

// 더보기 메뉴 — 수정·삭제는 여기로. 주 행동 줄은 '공유하기' 하나만 남겨
// 모바일 첫 화면에 한줄평이 들어오게 한다
const MORE_MENU: MoreMenuItem[] = [
  { key: 'edit', label: '리뷰 수정', icon: PencilSquareIcon },
  { key: 'delete', label: '리뷰 삭제', icon: TrashIcon, danger: true },
]

function onMoreSelect(key: string) {
  if (!review.value) return
  if (key === 'edit') router.push(`/review/${review.value.id}/edit`)
  else if (key === 'delete') showDeleteDialog.value = true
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

// 공유하기·다시 시도가 이 화면의 주요 행동이라 셸 리뷰 쓰기를 낮춘다
// 로딩 중에도 양보해요: 대부분 내 리뷰라 불러온 뒤 셸 버튼이 채움→테두리로 바뀌는 깜빡임을 막아요
useYieldShellCta(() => loading.value || fetchError.value || (!!room.value && !!isOwner()))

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
  load()
})
</script>

<template>
  <div class="review-detail-page">
    <div class="review-detail-page__nav">
      <RouterLink to="/" class="review-detail-page__back">
        <ArrowLeftIcon class="review-detail-page__back-icon" aria-hidden="true" /> 내 기록
      </RouterLink>
    </div>

    <!-- 로딩 — 실제 머리(포스터 + 지점·테마)와 같은 구조의 골격, 서술은 오른쪽 열 -->
    <div v-if="loading" class="review-detail-page__skeleton" aria-busy="true">
      <div class="review-detail-page__skeleton-col">
        <div class="review-detail-page__skeleton-hero">
          <SkeletonBlock class="review-detail-page__skeleton-poster" width="var(--skeleton-poster)" height="auto" border-radius="var(--radius-md)" />
          <div class="review-detail-page__skeleton-col review-detail-page__skeleton-title">
            <SkeletonBlock width="70%" height="var(--text-md)" />
            <SkeletonBlock width="50%" height="var(--text-3xl)" />
            <SkeletonBlock width="40%" height="var(--text-sm)" />
          </div>
        </div>
        <SkeletonBlock height="var(--skeleton-card)" border-radius="var(--radius-lg)" />
        <SkeletonBlock height="var(--skeleton-card)" border-radius="var(--radius-lg)" />
        <SkeletonBlock height="var(--control-height-lg)" border-radius="var(--control-radius)" />
      </div>
      <div class="review-detail-page__skeleton-col">
        <SkeletonBlock width="85%" height="var(--text-2xl)" />
        <SkeletonBlock width="60%" height="var(--text-2xl)" />
        <!-- 후기 제목 + 본문 줄 -->
        <SkeletonBlock width="20%" height="var(--text-md)" />
        <SkeletonBlock height="var(--text-md)" />
        <SkeletonBlock width="80%" height="var(--text-md)" />
        <SkeletonBlock height="var(--skeleton-card)" border-radius="var(--radius-lg)" />
      </div>
    </div>

    <StateBlock
      v-else-if="fetchError"
      kind="error"
      title="리뷰를 불러오지 못했어요"
      :description="ERRORS.retryLater"
    >
      <AppButton @click="load">다시 시도</AppButton>
    </StateBlock>
    <ReviewDetail v-else-if="review && room" :review="review" :room="room">
      <!-- 더보기는 sticky 요약 안에 둬 스크롤해도 닿는다 -->
      <template v-if="isOwner()" #tools>
        <div class="review-detail-page__more">
          <MoreMenu label="더보기" :items="MORE_MENU" @select="onMoreSelect" />
        </div>
      </template>
      <template v-if="isOwner()" #actions>
        <AppButton size="lg" block :loading="sharing" @click="handleShare">
          <ShareIcon class="review-detail-page__btn-icon" aria-hidden="true" />
          공유하기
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

.review-detail-page__skeleton-hero {
  display: flex;
  align-items: flex-end;
  gap: var(--space-4);
}

.review-detail-page__skeleton-poster {
  --skeleton-poster: var(--poster-width);
  flex: none;
  aspect-ratio: 2 / 3;
}

.review-detail-page__skeleton-title {
  flex: 1;
}

@media (min-width: 1024px) {
  .review-detail-page__skeleton-poster {
    --skeleton-poster: var(--poster-width-lg);
  }

  .review-detail-page__skeleton {
    display: grid;
    grid-template-columns: var(--detail-aside-width) minmax(0, 1fr);
    gap: var(--space-8);
  }
}
</style>
