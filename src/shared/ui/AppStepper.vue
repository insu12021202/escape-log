<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    unit?: string
  }>(),
  { min: 0, max: 99 },
)

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const isMin = computed(() => props.modelValue <= props.min)
const isMax = computed(() => props.modelValue >= props.max)

function dec() {
  if (isMin.value) return
  emit('update:modelValue', props.modelValue - 1)
}

function inc() {
  if (isMax.value) return
  emit('update:modelValue', props.modelValue + 1)
}
</script>

<template>
  <div class="app-stepper">
    <button
      type="button"
      class="app-stepper__btn"
      :disabled="isMin"
      aria-label="감소"
      @click="dec"
    >
      −
    </button>
    <div class="app-stepper__value" aria-live="polite" aria-atomic="true">
      <span class="app-stepper__num mono">{{ modelValue }}</span>
      <span v-if="unit" class="app-stepper__unit">{{ unit }}</span>
    </div>
    <button
      type="button"
      class="app-stepper__btn"
      :disabled="isMax"
      aria-label="증가"
      @click="inc"
    >
      +
    </button>
  </div>
</template>

<style scoped>
.app-stepper {
  display: inline-flex;
  align-items: stretch;
  height: var(--control-height);
  border: 1px solid var(--color-control-border);
  border-radius: var(--control-radius);
  background: var(--color-surface);
  overflow: hidden;
}

.app-stepper__btn {
  width: var(--control-height);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--color-text);
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  line-height: 1;
  cursor: pointer;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.app-stepper__btn:hover:not(:disabled) {
  background: var(--color-sunken);
}

.app-stepper__btn:disabled {
  color: var(--ink-300);
  cursor: not-allowed;
}

.app-stepper__value {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  padding: 0 var(--space-3);
  min-width: 64px;
  line-height: 1;
}

.app-stepper__num {
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.app-stepper__unit {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
</style>
