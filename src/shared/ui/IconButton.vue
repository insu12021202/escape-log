<script setup lang="ts">
/**
 * 아이콘 전용 버튼 — 보이는 크기와 무관하게 터치 영역 44px.
 * 접근 이름(label)은 필수: 아이콘만 있는 버튼은 스크린리더가 읽을 이름이 없다.
 */
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

const props = withDefaults(
  defineProps<{
    label: string
    tone?: 'default' | 'danger' | 'brand'
    to?: RouteLocationRaw
    disabled?: boolean
  }>(),
  { tone: 'default', disabled: false },
)

const tag = computed(() => (props.to ? RouterLink : 'button'))
</script>

<template>
  <component
    :is="tag"
    :to="to"
    :type="tag === 'button' ? 'button' : undefined"
    :disabled="tag === 'button' ? disabled : undefined"
    class="icon-btn"
    :class="`icon-btn--${tone}`"
    :aria-label="label"
    :title="label"
  >
    <slot />
  </component>
</template>

<style scoped>
.icon-btn {
  display: inline-grid;
  place-items: center;
  width: var(--touch-min);
  height: var(--touch-min);
  flex: none;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-text-sub);
  text-decoration: none;
  cursor: pointer;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.icon-btn :deep(svg) {
  width: var(--icon-md);
  height: var(--icon-md);
}

.icon-btn:hover:not(:disabled) {
  background: var(--color-sunken);
  color: var(--color-text);
}

.icon-btn--danger:hover:not(:disabled) {
  background: var(--color-error-bg);
  color: var(--color-error);
}

.icon-btn--brand {
  color: var(--brand-500);
}

.icon-btn:disabled {
  cursor: not-allowed;
  color: var(--ink-300);
}
</style>
