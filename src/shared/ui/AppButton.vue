<script setup lang="ts">
/**
 * 공용 버튼 — 화면당 primary는 하나(direction.md 원칙 3).
 * to가 있으면 RouterLink, href가 있으면 a, 아니면 button으로 그린다.
 */
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'md' | 'lg' | 'sm'
    block?: boolean
    loading?: boolean
    disabled?: boolean
    type?: 'button' | 'submit'
    to?: RouteLocationRaw
    href?: string
  }>(),
  { variant: 'primary', size: 'md', block: false, loading: false, disabled: false, type: 'button' },
)

const tag = computed(() => (props.to ? RouterLink : props.href ? 'a' : 'button'))
const isDisabled = computed(() => props.disabled || props.loading)
</script>

<template>
  <component
    :is="tag"
    :to="to"
    :href="href"
    :type="tag === 'button' ? type : undefined"
    :disabled="tag === 'button' ? isDisabled : undefined"
    :aria-disabled="tag !== 'button' && isDisabled ? 'true' : undefined"
    :aria-busy="loading || undefined"
    class="app-btn"
    :class="[`app-btn--${variant}`, `app-btn--${size}`, { 'app-btn--block': block, 'app-btn--loading': loading }]"
  >
    <span v-if="loading" class="app-btn__spinner" aria-hidden="true" />
    <span class="app-btn__content"><slot /></span>
  </component>
</template>

<style scoped>
.app-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--touch-min);
  padding: 0 var(--space-5);
  border: 1px solid transparent;
  border-radius: var(--control-radius);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background var(--transition-fast), color var(--transition-fast),
    border-color var(--transition-fast), transform var(--transition-fast);
}

.app-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.app-btn:disabled,
.app-btn[aria-disabled='true'] {
  cursor: not-allowed;
  background: var(--color-sunken);
  color: var(--color-text-muted);
  border-color: transparent;
}

.app-btn--md {
  height: var(--control-height);
}

.app-btn--lg {
  height: var(--control-height-lg);
  font-size: var(--text-base);
}

.app-btn--sm {
  height: var(--control-height-sm);
  min-height: var(--control-height-sm);
  padding: 0 var(--space-4);
  font-size: var(--text-sm);
}

.app-btn--block {
  display: flex;
  width: 100%;
}

.app-btn--primary {
  background: var(--brand-500);
  color: var(--color-text-on-brand);
}

.app-btn--primary:hover:not(:disabled) {
  background: var(--brand-600);
}

.app-btn--secondary {
  background: var(--color-surface);
  color: var(--color-text);
  border-color: var(--color-border-strong);
}

.app-btn--secondary:hover:not(:disabled) {
  background: var(--color-bg);
}

.app-btn--ghost {
  background: transparent;
  color: var(--color-text-sub);
}

.app-btn--ghost:hover:not(:disabled) {
  background: var(--color-sunken);
  color: var(--color-text);
}

.app-btn--danger {
  background: var(--color-error);
  color: var(--paper);
}

.app-btn--danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--color-error) 88%, black);
}

.app-btn--loading .app-btn__content {
  opacity: 0;
}

.app-btn__spinner {
  position: absolute;
  width: 18px;
  height: 18px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: app-btn-spin 0.7s linear infinite;
}

.app-btn__content {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

@keyframes app-btn-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
