<script setup lang="ts">
/**
 * 앱 셸 — direction.md §4·§5
 * - ≥1024px: 좌측 사이드 내비(내 기록·테마 찾기·프로필) + 채운 '리뷰 쓰기' + 하단 계정
 * - 화면에 자기 주요 행동이 보이면 리뷰 쓰기를 한 단계 낮춘다(shared/lib/shellCta)
 * - <1024px: 상단 헤더(로고 + 테마 찾기) + 하단 탭(내 기록 · 리뷰 쓰기 · 프로필)
 * - 로그아웃은 프로필의 계정 묶음에만 둔다(헤더 주요 자리에서 제거)
 * - 화면이 넓은 본문을 원하면 route.meta.wide = true (기본은 --content-max)
 */
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import {
  MapIcon,
  PencilSquareIcon,
  UserCircleIcon,
} from '@heroicons/vue/24/outline'
import { UserCircleIcon as UserCircleSolidIcon } from '@heroicons/vue/24/solid'
import logoUrl from '@/app/assets/logo.png'
import { useSessionStore } from '@/app/stores/session'
import AppToast from '@/shared/ui/AppToast.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import IconButton from '@/shared/ui/IconButton.vue'
import TrailIcon from '@/shared/ui/TrailIcon.vue'
import PwaUpdatePrompt from '@/shared/ui/PwaUpdatePrompt.vue'
import { shellCtaYielded } from '@/shared/lib/shellCta'

const route = useRoute()
const session = useSessionStore()

/**
 * 몰입형 작성/수정 화면: 하단 글로벌 탭바를 숨긴다.
 * 작성 중에는 '리뷰 쓰기' 탭이 중복이고, 폼의 sticky 저장 버튼과 하단을 두고 겹치기 때문.
 */
const isImmersive = computed(
  () => route.name === 'review-create' || route.name === 'review-edit',
)
const isWide = computed(() => route.meta.wide === true)

const isHome = computed(() => route.name === 'review-list' || route.name === 'review-detail')
const isSearch = computed(() => route.name === 'room-search')
const isProfile = computed(() => route.name === 'profile')

const accountName = computed(() => {
  const user = session.user
  if (!user) return ''
  return user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.email ?? ''
})
const accountLetter = computed(() => accountName.value.charAt(0).toUpperCase() || '?')
</script>

<template>
  <div class="app-layout">
    <!-- 데스크톱 사이드 내비 -->
    <aside class="app-side" aria-label="주 메뉴">
      <RouterLink to="/" class="app-side__logo" aria-label="내 기록으로">
        <img :src="logoUrl" alt="방탈출 리뷰 로고" class="app-logo" />
      </RouterLink>

      <nav class="app-side__nav">
        <RouterLink to="/" class="app-side__link" :class="{ 'is-active': isHome }" :aria-current="isHome ? 'page' : undefined">
          <TrailIcon class="app-side__icon" :filled="isHome" />
          내 기록
        </RouterLink>
        <RouterLink to="/room/search" class="app-side__link" :class="{ 'is-active': isSearch }" :aria-current="isSearch ? 'page' : undefined">
          <MapIcon class="app-side__icon" aria-hidden="true" />
          테마 찾기
        </RouterLink>
        <RouterLink to="/profile" class="app-side__link" :class="{ 'is-active': isProfile }" :aria-current="isProfile ? 'page' : undefined">
          <UserCircleIcon class="app-side__icon" aria-hidden="true" />
          프로필
        </RouterLink>
      </nav>

      <AppButton
        v-if="!isImmersive"
        to="/review/new"
        :variant="shellCtaYielded ? 'secondary' : 'primary'"
        block
        class="app-side__write"
      >
        <PencilSquareIcon class="app-side__write-icon" aria-hidden="true" />
        리뷰 쓰기
      </AppButton>

      <RouterLink v-if="accountName" to="/profile" class="app-side__account">
        <span class="app-side__avatar" aria-hidden="true">{{ accountLetter }}</span>
        <span class="app-side__account-name">{{ accountName }}</span>
      </RouterLink>
    </aside>

    <div class="app-body">
      <!-- 모바일 헤더 -->
      <header class="app-header">
        <RouterLink to="/" class="app-header__logo" aria-label="내 기록으로">
          <img :src="logoUrl" alt="방탈출 리뷰 로고" class="app-logo" />
        </RouterLink>
        <IconButton
          v-if="!isImmersive"
          label="테마 찾기"
          to="/room/search"
          :tone="isSearch ? 'brand' : 'default'"
          :aria-current="isSearch ? 'page' : undefined"
        >
          <MapIcon />
        </IconButton>
      </header>

      <main
        class="app-main"
        :class="{ 'app-main--immersive': isImmersive, 'app-main--wide': isWide }"
      >
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </main>
    </div>

    <!-- 모바일 하단 탭 -->
    <nav v-if="!isImmersive" class="app-tab-bar" aria-label="하단 메뉴">
      <RouterLink to="/" class="app-tab" :class="{ 'is-active': isHome }" :aria-current="isHome ? 'page' : undefined">
        <TrailIcon class="app-tab__icon" :filled="isHome" />
        <span class="app-tab__label">내 기록</span>
      </RouterLink>
      <RouterLink to="/review/new" class="app-tab-write" :class="{ 'is-quiet': shellCtaYielded }">
        <PencilSquareIcon class="app-tab-write__icon" aria-hidden="true" />
        리뷰 쓰기
      </RouterLink>
      <RouterLink to="/profile" class="app-tab" :class="{ 'is-active': isProfile }" :aria-current="isProfile ? 'page' : undefined">
        <UserCircleSolidIcon v-if="isProfile" class="app-tab__icon" aria-hidden="true" />
        <UserCircleIcon v-else class="app-tab__icon" aria-hidden="true" />
        <span class="app-tab__label">프로필</span>
      </RouterLink>
    </nav>

    <!-- 전역 토스트 -->
    <AppToast />

    <!-- PWA 업데이트 안내 -->
    <PwaUpdatePrompt />
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
}

.app-logo {
  display: block;
  height: var(--logo-height);
  width: auto;
}

/* ── 사이드 내비 (데스크톱 전용) ── */
.app-side {
  display: none;
}

/* ── 모바일 헤더 ── */
.app-header {
  position: sticky;
  top: 0;
  z-index: var(--z-bar);
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: calc(var(--header-height) + env(safe-area-inset-top, 0px));
  padding-top: env(safe-area-inset-top, 0px);
  padding-left: calc(var(--page-gutter) + env(safe-area-inset-left, 0px));
  padding-right: calc(var(--space-2) + env(safe-area-inset-right, 0px));
  background: var(--color-bg);
}

.app-header__logo {
  display: flex;
  align-items: center;
  min-height: var(--touch-min);
}

/* ── 메인 ── */
.app-main {
  width: 100%;
  max-width: calc(var(--content-max) + var(--page-gutter) * 2);
  margin: 0 auto;
  padding: var(--space-2) var(--page-gutter);
  padding-left: calc(var(--page-gutter) + env(safe-area-inset-left, 0px));
  padding-right: calc(var(--page-gutter) + env(safe-area-inset-right, 0px));
  /* 하단 탭바 높이 + safe-area 만큼 여백 확보 */
  padding-bottom: calc(var(--tabbar-height) + env(safe-area-inset-bottom, 0px) + var(--space-8));
}

/* 몰입형(작성/수정): 탭바가 없으므로 과도한 하단 여백 제거 → sticky 저장 버튼이 화면 끝에 붙음 */
.app-main--immersive {
  /* 몰입 화면은 하단 바가 safe-area까지 스스로 채운다 */
  padding-bottom: 0;
}

/* ── 하단 탭바 ── */
.app-tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: var(--z-bar);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  height: calc(var(--tabbar-height) + env(safe-area-inset-bottom, 0px));
  padding: 0 var(--space-4) env(safe-area-inset-bottom, 0px);
  padding-left: calc(var(--space-4) + env(safe-area-inset-left, 0px));
  padding-right: calc(var(--space-4) + env(safe-area-inset-right, 0px));
  background: color-mix(in srgb, var(--color-surface) 96%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid var(--color-border);
}

.app-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: var(--touch-min);
  text-decoration: none;
  color: var(--color-text-muted);
  transition: color var(--transition-fast);
}

.app-tab:hover {
  color: var(--color-text-sub);
}

.app-tab.is-active {
  color: var(--color-text);
}

.app-tab__icon {
  width: 24px;
  height: 24px;
}

.app-tab__label {
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
}

.app-tab-write {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--control-height);
  padding: 0 var(--space-5);
  border-radius: var(--radius-pill);
  background: var(--brand-500);
  color: var(--color-text-on-brand);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  text-decoration: none;
  box-shadow: var(--shadow-raised);
  transition: background var(--transition-fast), transform var(--transition-fast);
}

.app-tab-write:hover {
  background: var(--brand-600);
}

/* 화면에 자기 주요 행동이 있을 때: 테두리 버튼으로 한 단계 낮춘다 */
.app-tab-write.is-quiet {
  background: var(--color-surface);
  color: var(--color-primary);
  border: 1px solid var(--color-border-strong);
  box-shadow: none;
}

.app-tab-write.is-quiet:hover {
  background: var(--color-bg);
}

.app-tab-write:active {
  transform: scale(0.97);
}

.app-tab-write__icon {
  width: 20px;
  height: 20px;
}

/* ── 페이지 트랜지션 ── */
.page-enter-active,
.page-leave-active {
  transition: opacity var(--duration-fast) var(--ease-out), transform var(--duration-fast) var(--ease-out);
}

.page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.page-leave-to {
  opacity: 0;
}

/* ── 데스크톱: 사이드 내비 + 넓은 본문 ── */
@media (min-width: 1024px) {
  .app-layout {
    display: grid;
    grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  }

  .app-header,
  .app-tab-bar {
    display: none;
  }

  .app-side {
    position: sticky;
    top: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-6) var(--space-4);
    border-right: 1px solid var(--color-border);
  }

  .app-side__logo {
    display: flex;
    align-items: center;
    min-height: var(--touch-min);
    padding: 0 var(--space-3);
    margin-bottom: var(--space-5);
  }

  .app-side__nav {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .app-side__link {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: var(--touch-min);
    padding: 0 var(--space-3);
    border-radius: var(--radius-md);
    color: var(--color-text-sub);
    font-size: var(--text-md);
    font-weight: var(--weight-semibold);
    text-decoration: none;
    transition: background var(--transition-fast), color var(--transition-fast);
  }

  .app-side__link:hover {
    background: var(--color-sunken);
    color: var(--color-text);
  }

  .app-side__link.is-active {
    background: var(--brand-50);
    color: var(--brand-700);
  }

  .app-side__icon {
    width: var(--icon-sm);
    height: var(--icon-sm);
    flex: none;
  }

  .app-side__write {
    margin-top: var(--space-5);
  }

  .app-side__write-icon {
    width: 20px;
    height: 20px;
  }

  .app-side__account {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    margin-top: auto;
    min-height: var(--touch-min);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    color: var(--color-text-sub);
    font-size: var(--text-sm);
    text-decoration: none;
  }

  .app-side__account:hover {
    background: var(--color-sunken);
  }

  .app-side__avatar {
    display: grid;
    place-items: center;
    width: var(--avatar-sm);
    height: var(--avatar-sm);
    flex: none;
    border-radius: var(--radius-pill);
    background: var(--brand-50);
    color: var(--brand-600);
    font-weight: var(--weight-bold);
  }

  .app-side__account-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-main {
    padding-top: var(--space-10);
    padding-bottom: var(--space-12);
  }

  .app-main--wide {
    max-width: var(--content-wide);
  }
}
</style>
