<script setup lang="ts">
/** 약관·개인정보 공용 문서 틀 — 뒤로, 제목, 개정일, 데스크톱 목차 + 본문 */
import { nextTick, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ArrowLeftIcon } from "@heroicons/vue/24/outline";

defineProps<{
  title: string;
  updated: string;
}>();

const router = useRouter();
const bodyRef = ref<HTMLElement | null>(null);
const toc = ref<Array<{ id: string; label: string }>>([]);

// 본문의 조항 제목(h2)으로 목차를 만든다 — 데스크톱에서만 보인다
onMounted(async () => {
  await nextTick();
  const heads =
    bodyRef.value?.querySelectorAll<HTMLElement>(".policy__section h2") ?? [];
  toc.value = Array.from(heads).map((h, i) => {
    h.id = h.id || `policy-section-${i + 1}`;
    return { id: h.id, label: h.textContent?.trim() ?? "" };
  });
});
</script>

<template>
  <div class="policy">
    <button type="button" class="policy__back" @click="router.back()">
      <ArrowLeftIcon class="policy__back-icon" aria-hidden="true" /> 돌아가기
    </button>

    <div class="policy__layout">
      <nav v-if="toc.length" class="policy__toc" aria-label="목차">
        <a
          v-for="t in toc"
          :key="t.id"
          :href="`#${t.id}`"
          class="policy__toc-link"
          >{{ t.label }}</a
        >
      </nav>

      <article ref="bodyRef" class="policy__body">
        <h1 class="page-title">{{ title }}</h1>
        <p class="policy__updated tnum">최종 개정일 {{ updated }}</p>
        <slot />
      </article>
    </div>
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

/* 데스크톱: 왼쪽 sticky 목차 + 오른쪽 문서 */
@media (min-width: 1024px) {
  .policy__layout {
    display: grid;
    grid-template-columns: var(--wizard-steps-width) minmax(
        0,
        var(--doc-width)
      );
    gap: var(--space-12);
    align-items: start;
  }

  .policy__toc {
    position: sticky;
    top: var(--space-8);
    order: -1;
    display: flex;
    flex-direction: column;
    padding-top: var(--space-16);
  }

  .policy__toc-link {
    display: flex;
    align-items: center;
    min-height: var(--touch-min);
    padding: 0 var(--space-3);
    margin-left: calc(var(--space-3) * -1);
    border-radius: var(--control-radius);
    font-size: var(--text-sm);
    color: var(--color-text-sub);
    text-decoration: none;
  }

  .policy__toc-link:hover {
    background: var(--color-sunken);
    color: var(--color-text);
  }
}
</style>
