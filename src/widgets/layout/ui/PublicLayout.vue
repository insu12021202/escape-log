<script setup lang="ts">
/**
 * 공개 화면(로그인·이용약관·개인정보 처리방침) 공용 껍데기 — direction.md §4
 * 앱 셸(AppLayout)을 거치지 않던 public 라우트에 여백·로고·바닥글을 준다.
 */
import { computed } from "vue";
import { RouterLink, RouterView, useRoute } from "vue-router";
import logoUrl from "@/app/assets/logo.png";

const route = useRoute();
// 목차가 붙는 문서 화면은 데스크톱에서 넓은 폭을 쓴다 (route.meta.wide)
const isWide = computed(() => route.meta.wide === true);
</script>

<template>
  <div class="public-layout" :class="{ 'public-layout--wide': isWide }">
    <header class="public-layout__header">
      <RouterLink
        to="/"
        class="public-layout__logo"
        aria-label="방탈출 리뷰 기록장 처음으로"
      >
        <img
          :src="logoUrl"
          alt="방탈출 리뷰 로고"
          class="public-layout__logo-img"
        />
      </RouterLink>
    </header>

    <main class="public-layout__main">
      <RouterView />
    </main>

    <footer class="public-layout__footer">
      <nav class="public-layout__links" aria-label="정책 문서">
        <RouterLink to="/terms">이용약관</RouterLink>
        <RouterLink to="/privacy">개인정보 처리방침</RouterLink>
      </nav>
      <p class="public-layout__copy">방탈출 리뷰 기록장</p>
    </footer>
  </div>
</template>

<style scoped>
.public-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.public-layout__header,
.public-layout__main,
.public-layout__footer {
  box-sizing: border-box;
  width: 100%;
  max-width: calc(var(--content-max) + var(--page-gutter) * 2);
  margin-inline: auto;
}

.public-layout--wide .public-layout__header,
.public-layout--wide .public-layout__main,
.public-layout--wide .public-layout__footer {
  max-width: calc(var(--doc-shell) + var(--page-gutter) * 2);
}

.public-layout__header {
  display: flex;
  align-items: center;
  height: calc(var(--header-height) + env(safe-area-inset-top, 0px));
  padding-top: env(safe-area-inset-top, 0px);
  padding-left: calc(var(--page-gutter) + env(safe-area-inset-left, 0px));
  padding-right: calc(var(--page-gutter) + env(safe-area-inset-right, 0px));
}

.public-layout__logo {
  display: flex;
  align-items: center;
  min-height: var(--touch-min);
}

.public-layout__logo-img {
  display: block;
  height: var(--logo-height);
  width: auto;
}

.public-layout__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: var(--space-4)
    calc(var(--page-gutter) + env(safe-area-inset-right, 0px)) var(--space-10)
    calc(var(--page-gutter) + env(safe-area-inset-left, 0px));
}

.public-layout__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-5) var(--page-gutter)
    calc(var(--space-5) + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--color-border);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.public-layout__links {
  display: flex;
  gap: var(--space-1);
}

.public-layout__links a {
  display: inline-flex;
  align-items: center;
  min-height: var(--touch-min);
  padding: 0 var(--space-2);
  margin-left: calc(var(--space-2) * -1);
  margin-right: var(--space-2);
  color: var(--color-text-sub);
  font-weight: var(--weight-semibold);
  text-decoration: none;
  border-radius: var(--radius-sm);
}

.public-layout__links a:hover {
  color: var(--color-text);
  background: var(--color-sunken);
}

.public-layout__links a.router-link-exact-active {
  color: var(--color-text);
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: var(--underline-offset);
}
</style>
