<script setup lang="ts">
/** 약관·개인정보 공용 문서 틀 — 뒤로, 제목, 개정일, 데스크톱 목차 + 본문 */
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ArrowLeftIcon } from "@heroicons/vue/24/outline";

defineProps<{
  title: string;
  updated: string;
}>();

const router = useRouter();
const bodyRef = ref<HTMLElement | null>(null);
const toc = ref<Array<{ id: string; label: string }>>([]);
const activeId = ref("");

// 본문의 조항 제목(h2)으로 목차를 만든다 — 데스크톱에서만 보인다
onMounted(async () => {
  await nextTick();
  const heads =
    bodyRef.value?.querySelectorAll<HTMLElement>(".policy__section h2") ?? [];
  toc.value = Array.from(heads).map((h, i) => {
    h.id = h.id || `policy-section-${i + 1}`;
    return { id: h.id, label: h.textContent?.trim() ?? "" };
  });
  activeId.value = toc.value[0]?.id ?? "";

  window.addEventListener("scroll", updateActive, { passive: true });
  updateActive();
});

// 지금 읽는 조항 — 화면 위 30% 선을 지난 마지막 조항 제목. 바닥에 닿으면 마지막 조항.
function updateActive() {
  const heads = toc.value
    .map((t) => document.getElementById(t.id))
    .filter((h): h is HTMLElement => !!h);
  if (!heads.length) return;
  const atBottom =
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 2;
  if (atBottom) {
    activeId.value = heads[heads.length - 1]!.id;
    return;
  }
  const line = window.innerHeight * 0.3;
  let current = heads[0]!.id;
  for (const h of heads) {
    if (h.getBoundingClientRect().top <= line) current = h.id;
  }
  activeId.value = current;
}

onBeforeUnmount(() => window.removeEventListener("scroll", updateActive));
</script>

<template>
  <div class="policy">
    <nav
      v-if="toc.length"
      class="policy__toc"
      aria-labelledby="policy-toc-title"
    >
      <p id="policy-toc-title" class="policy__toc-title">목차</p>
      <ol class="policy__toc-list">
        <li v-for="t in toc" :key="t.id">
          <a
            :href="`#${t.id}`"
            class="policy__toc-link"
            :class="{ 'is-current': activeId === t.id }"
            :aria-current="activeId === t.id ? 'location' : undefined"
            @click="activeId = t.id"
            >{{ t.label }}</a
          >
        </li>
      </ol>
    </nav>

    <article ref="bodyRef" class="policy__body">
      <button type="button" class="policy__back" @click="router.back()">
        <ArrowLeftIcon class="policy__back-icon" aria-hidden="true" /> 돌아가기
      </button>
      <h1 class="page-title">{{ title }}</h1>
      <p class="policy__updated tnum">최종 개정일 {{ updated }}</p>
      <slot />
    </article>
  </div>
</template>

<style scoped>
.policy__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--touch-min);
  margin: 0 0 var(--space-2) calc(var(--space-2) * -1);
  padding: 0 var(--space-3) 0 var(--space-2);
  border: none;
  border-radius: var(--control-radius);
  background: none;
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
  cursor: pointer;
  transition:
    background var(--transition-fast),
    color var(--transition-fast);
}

.policy__back:hover {
  background: var(--color-sunken);
  color: var(--color-text);
}

.policy__back-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}

.policy__toc {
  display: none;
}

.policy__body {
  max-width: var(--doc-width);
}

.policy__updated {
  margin-top: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

/* 본문(슬롯) — 조항 제목 lg, 본문 md·넉넉한 줄 간격 */
.policy__body :slotted(.policy__section) {
  margin-top: var(--space-10);
}

.policy__body :slotted(.policy__section h2) {
  margin-bottom: var(--space-3);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  line-height: var(--leading-snug);
  color: var(--color-text);
  scroll-margin-top: calc(var(--shell-offset-top) + var(--space-4));
}

.policy__body :slotted(.policy__section p),
.policy__body :slotted(.policy__section li) {
  font-size: var(--text-md);
  line-height: var(--leading-relaxed);
  color: var(--color-text-sub);
}

.policy__body :slotted(.policy__section p + ul) {
  margin-top: var(--space-3);
}

.policy__body :slotted(.policy__note a) {
  color: var(--brand-600);
  text-decoration: underline;
  text-underline-offset: var(--underline-offset);
}

.policy__body :slotted(.policy__section ul) {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-left: var(--space-5);
}

.policy__body :slotted(.policy__section li::marker) {
  color: var(--color-text-muted);
}

.policy__body :slotted(.policy__note) {
  margin-top: var(--space-10);
  padding: var(--space-4) var(--space-5);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--color-text-sub);
}

/* 데스크톱: 왼쪽 sticky 목차(레일 + 현재 조항 표지) + 오른쪽 문서 */
@media (min-width: 1024px) {
  .policy {
    display: grid;
    grid-template-columns: var(--doc-toc-width) minmax(0, var(--doc-width));
    gap: var(--space-12);
    align-items: start;
  }

  .policy__toc {
    position: sticky;
    top: var(--space-8);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .policy__toc-title {
    display: flex;
    align-items: center;
    min-height: var(--touch-min);
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
    color: var(--color-text-muted);
  }

  /* 조항을 잇는 레일 — 목록 레일과 같은 굵기 */
  .policy__toc-list {
    position: relative;
    display: flex;
    flex-direction: column;
    list-style: none;
  }

  .policy__toc-list::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: var(--rail-w);
    border-radius: var(--radius-pill);
    background: var(--color-border-strong);
  }

  .policy__toc-link {
    position: relative;
    display: flex;
    align-items: center;
    min-height: var(--touch-min);
    padding: 0 var(--space-3) 0 var(--space-5);
    border-radius: var(--control-radius);
    font-size: var(--text-sm);
    color: var(--color-text-sub);
    text-decoration: none;
    transition:
      color var(--transition-fast),
      background var(--transition-fast);
  }

  .policy__toc-link:hover {
    background: var(--color-sunken);
    color: var(--color-text);
  }

  /* 지금 읽는 조항: 레일 위 브랜드 표지 + 굵은 글자 */
  .policy__toc-link.is-current {
    font-weight: var(--weight-semibold);
    color: var(--color-text);
  }

  /* 조항마다 레일 위 노드 — 목록 타임라인의 레일+노드 문법. 현재 조항만 브랜드로 채운다 */
  .policy__toc-link::before {
    content: "";
    position: absolute;
    top: 50%;
    left: calc(var(--rail-w) / 2);
    width: var(--dot-sm);
    height: var(--dot-sm);
    border: 2px solid var(--color-border-strong);
    border-radius: var(--radius-pill);
    background: var(--color-bg);
    transform: translate(-50%, -50%);
  }

  .policy__toc-link.is-current::before {
    width: var(--dot-md);
    height: var(--dot-md);
    border-color: var(--brand-500);
    background: var(--brand-500);
  }
}
</style>
