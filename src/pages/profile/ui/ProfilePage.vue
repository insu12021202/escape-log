<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRightStartOnRectangleIcon, ChevronRightIcon, MapIcon } from '@heroicons/vue/24/outline'
import { useSessionStore } from '@/app/stores/session'
import { fetchReviews } from '@/entities/review/api'
import { fetchAllRooms } from '@/entities/room/api'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import StatsDashboard from '@/features/stats-dashboard/ui/StatsDashboard.vue'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import SkeletonBlock from '@/shared/ui/SkeletonBlock.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import { useYieldShellCta } from '@/shared/lib/shellCta'
import { CONFIRM } from '@/shared/lib/messages'

const session = useSessionStore()
const router = useRouter()

const showLogoutDialog = ref(false)

const reviews = ref<Review[]>([])
const rooms = ref<Record<string, Room>>({})
const statsLoading = ref(true)
const statsError = ref(false)

const myReviews = computed(() =>
  reviews.value.filter((r) => r.userId === session.user?.id),
)

// 빈·에러 상태의 다음 행동이 보이면 셸 리뷰 쓰기를 낮춘다
useYieldShellCta(() => !statsLoading.value && (statsError.value || !myReviews.value.length))

async function load() {
  statsLoading.value = true
  statsError.value = false
  try {
    const [allReviews, allRooms] = await Promise.all([fetchReviews(), fetchAllRooms()])
    reviews.value = allReviews
    rooms.value = Object.fromEntries(allRooms.map((r) => [r.id, r]))
  } catch (e) {
    console.error('통계 데이터 로드 실패', e)
    statsError.value = true
  } finally {
    statsLoading.value = false
  }
}

onMounted(load)

// 이름이 없으면 이메일 @ 앞부분을 제목으로, 전체 이메일은 보조 줄로
const email = computed(() => session.user?.email ?? '')
const displayName = computed(() => {
  const user = session.user
  if (!user) return ''
  return user.user_metadata?.full_name ?? user.user_metadata?.name ?? email.value.split('@')[0] ?? ''
})

const avatarLetter = computed(() => displayName.value.charAt(0).toUpperCase() || '?')

async function handleSignOut() {
  showLogoutDialog.value = false
  await session.signOut()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="profile-page">
    <!-- 나 -->
    <header class="profile-page__user">
      <div class="profile-page__avatar" aria-hidden="true">{{ avatarLetter }}</div>
      <div class="profile-page__who">
        <h1 class="page-title profile-page__name">{{ displayName }}</h1>
        <p class="profile-page__sub tnum">
          <!-- 데스크톱은 사이드 내비 계정 영역에 이메일이 있어 머리에서는 뺀다 -->
          <span v-if="email" class="profile-page__email">{{ email }}</span>
          <template v-if="!statsLoading && !statsError">
            <span v-if="email" class="profile-page__email" aria-hidden="true"> · </span>리뷰 {{ myReviews.length }}개
          </template>
        </p>
      </div>
      <!-- 데스크톱: 계정 행동은 머리 오른쪽에 조용히(모바일은 아래 메뉴) -->
      <AppButton
        variant="secondary"
        size="sm"
        class="profile-page__logout-desktop"
        @click="showLogoutDialog = true"
      >
        <ArrowRightStartOnRectangleIcon class="profile-page__item-icon" aria-hidden="true" />
        로그아웃
      </AppButton>
    </header>

    <!-- 통계 -->
    <div v-if="statsLoading" class="profile-page__skeleton" aria-busy="true">
      <SkeletonBlock height="var(--skeleton-facts)" border-radius="var(--radius-lg)" />
      <SkeletonBlock height="var(--chart-height)" border-radius="var(--radius-lg)" />
    </div>
    <StateBlock v-else-if="statsError" kind="error" title="통계를 불러오지 못했어요" description="잠시 후 다시 시도해 주세요.">
      <AppButton @click="load">다시 시도</AppButton>
    </StateBlock>
    <StatsDashboard v-else-if="myReviews.length" :reviews="myReviews" :rooms="rooms" />
    <StateBlock
      v-else
      title="아직 통계가 없어요"
      description="리뷰를 남기면 길 분포와 성공률을 모아 보여 드려요."
    >
      <!-- 빈 상태의 다음 행동이 주인공. 셸 리뷰 쓰기는 낮춘다(direction §2-3, shellCta) -->
      <AppButton to="/review/new">첫 리뷰 작성하기</AppButton>
    </StateBlock>

    <!-- 메뉴 -->
    <nav class="profile-page__menu" aria-label="프로필 메뉴">
      <RouterLink to="/room/search" class="profile-page__item profile-page__item--mobile-only">
        <MapIcon class="profile-page__item-icon" aria-hidden="true" />
        <span class="profile-page__item-label">테마 찾기</span>
        <ChevronRightIcon class="profile-page__item-chevron" aria-hidden="true" />
      </RouterLink>
      <button type="button" class="profile-page__item profile-page__item--danger" @click="showLogoutDialog = true">
        <ArrowRightStartOnRectangleIcon class="profile-page__item-icon" aria-hidden="true" />
        <span class="profile-page__item-label">로그아웃</span>
      </button>
    </nav>

    <!-- 로그아웃 확인 -->
    <ConfirmDialog
      :visible="showLogoutDialog"
      :title="CONFIRM.logoutTitle"
      confirm-label="로그아웃"
      @confirm="handleSignOut"
      @cancel="showLogoutDialog = false"
    />
  </div>
</template>


<style scoped>
.profile-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.profile-page__user {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.profile-page__avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: var(--avatar-lg);
  height: var(--avatar-lg);
  border-radius: var(--radius-pill);
  background: var(--brand-500);
  color: var(--paper);
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
}

.profile-page__who {
  flex: 1;
  min-width: 0;
}

.profile-page__logout-desktop {
  display: none;
}

.profile-page__name {
  overflow-wrap: anywhere;
}

.profile-page__sub {
  margin-top: var(--space-1);
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.profile-page__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.profile-page__menu {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.profile-page__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--control-height-lg);
  padding: 0 var(--space-5);
  border: none;
  background: none;
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: background var(--transition-fast);
}

.profile-page__item + .profile-page__item {
  border-top: 1px solid var(--color-border);
}

.profile-page__item:hover {
  background: var(--color-sunken);
}

.profile-page__item--danger {
  color: var(--color-error);
}

.profile-page__item-icon {
  flex: none;
  width: var(--icon-sm);
  height: var(--icon-sm);
}

.profile-page__item-label {
  flex: 1;
}

/* 데스크톱은 사이드 내비에 테마 찾기가 있고 로그아웃은 머리에 있으므로 메뉴를 통째로 뺀다 */
@media (min-width: 1024px) {
  .profile-page__email {
    display: none;
  }

  .profile-page__menu {
    display: none;
  }

  .profile-page__logout-desktop {
    display: inline-flex;
  }
}

.profile-page__item-chevron {
  flex: none;
  width: var(--icon-sm);
  height: var(--icon-sm);
  color: var(--color-text-muted);
}

</style>
