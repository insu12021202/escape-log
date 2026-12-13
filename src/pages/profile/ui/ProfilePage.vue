<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { MagnifyingGlassIcon } from '@heroicons/vue/24/outline'
import { useSessionStore } from '@/app/stores/session'
import { fetchReviews } from '@/entities/review/api'
import { fetchAllRooms } from '@/entities/room/api'
import type { Review } from '@/entities/review/types'
import type { Room } from '@/entities/room/types'
import StatsDashboard from '@/features/stats-dashboard/ui/StatsDashboard.vue'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import { CONFIRM } from '@/shared/lib/messages'

const session = useSessionStore()
const router = useRouter()

const showLogoutDialog = ref(false)

const reviews = ref<Review[]>([])
const rooms = ref<Record<string, Room>>({})
const statsLoading = ref(true)

const myReviews = computed(() =>
  reviews.value.filter((r) => r.userId === session.user?.id),
)

onMounted(async () => {
  try {
    const [allReviews, allRooms] = await Promise.all([fetchReviews(), fetchAllRooms()])
    reviews.value = allReviews
    rooms.value = Object.fromEntries(allRooms.map((r) => [r.id, r]))
  } catch (e) {
    console.error('통계 데이터 로드 실패', e)
  } finally {
    statsLoading.value = false
  }
})

const displayName = computed(() => {
  const user = session.user
  if (!user) return ''
  return user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.email ?? ''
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
    <!-- 유저 정보 -->
    <div class="profile-page__user">
      <div class="profile-page__avatar">{{ avatarLetter }}</div>
      <p class="profile-page__name">{{ displayName }}</p>
    </div>

    <!-- 통계 대시보드 -->
    <StatsDashboard v-if="!statsLoading" :reviews="myReviews" :rooms="rooms" />

    <!-- 링크 목록 -->
    <div class="profile-page__section">
      <RouterLink to="/room/search" class="profile-page__item">
        <MagnifyingGlassIcon class="profile-page__item-icon" />
        <span>테마 검색</span>
      </RouterLink>
    </div>

    <!-- 로그아웃 -->
    <div class="profile-page__section">
      <button class="profile-page__item profile-page__item--danger" @click="showLogoutDialog = true">
        로그아웃
      </button>
    </div>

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
  flex-direction: column;
  align-items: center;
  padding: var(--space-8) 0 var(--space-2);
  gap: var(--space-3);
}

.profile-page__avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: var(--color-primary);
  color: var(--paper);
  font-size: var(--text-3xl);
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.profile-page__name {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--color-text);
}

.profile-page__section {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.profile-page__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-4) var(--space-5);
  font-size: var(--text-md);
  font-weight: 500;
  color: var(--color-text);
  text-decoration: none;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
  transition: background var(--transition-fast);
}

.profile-page__item:hover {
  background: var(--color-bg);
}

.profile-page__item--danger {
  color: var(--color-error);
}

.profile-page__item-icon {
  width: 20px;
  height: 20px;
  color: var(--color-text-sub);
  flex-shrink: 0;
}
</style>
