<script setup lang="ts">
import { computed } from 'vue'

type Kind = 'default' | 'success' | 'error' | 'primary' | 'soft' | 'outline' | 'ink'

const props = withDefaults(
  defineProps<{
    kind?: Kind
    size?: 'sm' | 'md'
    mono?: boolean
  }>(),
  { kind: 'default', size: 'md', mono: false },
)

const styles = computed(() => {
  switch (props.kind) {
    case 'success':
      return { background: 'var(--color-success-bg)', color: 'var(--color-success)', border: 'transparent' }
    case 'error':
      return { background: 'var(--color-error-bg)', color: 'var(--color-error)', border: 'transparent' }
    case 'primary':
      return { background: 'var(--brand-500)', color: 'var(--color-text-on-brand)', border: 'transparent' }
    case 'outline':
      return { background: 'transparent', color: 'var(--ink-700)', border: 'var(--color-border-strong)' }
    case 'ink':
      return { background: 'var(--ink-1000)', color: 'var(--paper)', border: 'transparent' }
    case 'soft':
    case 'default':
    default:
      return { background: 'var(--color-sunken)', color: 'var(--ink-800)', border: 'transparent' }
  }
})
</script>

<template>
  <span
    class="app-badge"
    :class="[`app-badge--${size}`, { 'app-badge--mono': mono }]"
    :style="{
      backgroundColor: styles.background,
      color: styles.color,
      borderColor: styles.border,
    }"
  >
    <slot />
  </span>
</template>

<style scoped>
.app-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-pill);
  border: 1px solid transparent;
  font-weight: var(--weight-bold);
  line-height: 1;
  white-space: nowrap;
}

.app-badge--sm {
  height: var(--badge-height-sm);
  padding: 0 var(--space-2);
  font-size: var(--text-xs);
}

.app-badge--md {
  height: var(--badge-height-md);
  padding: 0 var(--space-3);
  font-size: var(--text-sm);
}

.app-badge--mono {
  font-variant-numeric: tabular-nums;
}
</style>
