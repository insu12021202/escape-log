import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useSessionStore } from '@/app/stores/session'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/login/ui/LoginPage.vue'),
    meta: { public: true },
  },
  {
    path: '/',
    name: 'review-list',
    component: () => import('@/pages/review-list/ui/ReviewListPage.vue'),
    // 데스크톱에서 본문 + 우측 요약·필터 패널 (direction §5)
    meta: { wide: true },
  },
  {
    path: '/review/new',
    name: 'review-create',
    component: () => import('@/pages/review-create/ui/ReviewCreatePage.vue'),
    // 데스크톱 본문 시작선을 다른 앱 셸 화면과 맞춘다(단계 목록 + 입력 2단)
    meta: { wide: true },
  },
  {
    path: '/review/:id',
    name: 'review-detail',
    component: () => import('@/pages/review-detail/ui/ReviewDetailPage.vue'),
    props: true,
    meta: { wide: true },
  },
  {
    path: '/review/:id/edit',
    name: 'review-edit',
    component: () => import('@/pages/review-edit/ui/ReviewEditPage.vue'),
    props: true,
    meta: { wide: true },
  },
  {
    path: '/room/search',
    name: 'room-search',
    component: () => import('@/pages/room-search/ui/RoomSearchPage.vue'),
    meta: { wide: true },
  },
  {
    path: '/share/:token',
    name: 'shared-review',
    component: () => import('@/pages/shared-review/ui/SharedReviewPage.vue'),
    props: true,
    meta: { wide: true },
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('@/pages/profile/ui/ProfilePage.vue'),
    meta: { wide: true },
  },
  {
    path: '/terms',
    name: 'terms',
    component: () => import('@/pages/policy/ui/TermsPage.vue'),
    meta: { public: true, wide: true },
  },
  {
    path: '/privacy',
    name: 'privacy',
    component: () => import('@/pages/policy/ui/PrivacyPage.vue'),
    meta: { public: true, wide: true },
  },
  {
    path: '/author/:id',
    name: 'author',
    component: () => import('@/pages/author/ui/AuthorPage.vue'),
    meta: { wide: true },
    props: true,
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  },
})

// 비로그인 시 /login으로 리다이렉트, 로그인 상태에서 /login 접근 시 홈으로  Spec: §5
router.beforeEach(async (to) => {
  const session = useSessionStore()
  if (!session.ready) await session.init()

  if (to.name === 'login' && session.user) return { name: 'review-list' }
  if (to.meta.public) return true
  if (!session.user) {
    // 원래 가려던 경로를 쿼리로 보존 — 로그인 후 그 곳으로 복귀
    return { name: 'login', query: { redirect: to.fullPath } }
  }
})
