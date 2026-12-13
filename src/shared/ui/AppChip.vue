<script setup lang="ts">
withDefaults(
  defineProps<{
    active?: boolean
    disabled?: boolean
  }>(),
  { active: false, disabled: false },
)

const emit = defineEmits<{
  click: []
}>()

function onClick() {
  emit('click')
}
</script>

<template>
  <button
    type="button"
    class="app-chip"
    :class="{ 'app-chip--active': active }"
    :disabled="disabled"
    :aria-pressed="active"
    @click="onClick"
  >
    <slot />
  </button>
</template>

<style scoped>
/* 토글 칩 — 보이는 높이 36px, 터치 영역 44px(::after) */
.app-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  height: var(--chip-height);
  padding: 0 var(--space-4);
  border-radius: var(--radius-pill);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text-sub);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
  cursor: pointer;
  transition: background var(--transition-fast), color var(--transition-fast),
    border-color var(--transition-fast);
}

.app-chip::after {
  content: '';
  position: absolute;
  inset: -4px 0;
}

.app-chip:hover:not(:disabled) {
  border-color: var(--color-control-border);
  color: var(--color-text);
}

.app-chip:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.app-chip--active,
.app-chip--active:hover:not(:disabled) {
  background: var(--color-selected-bg);
  border-color: var(--color-selected-border);
  color: var(--color-selected-text);
}
</style>
