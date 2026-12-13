<script setup lang="ts">
import { GENRE_TAGS } from '@/entities/review/lib/genre-tags'

defineProps<{
  modelValue: string[]
  customGenre: string | null
}>()

const emit = defineEmits<{
  'update:modelValue': [tags: string[]]
  'update:customGenre': [value: string | null]
}>()

function toggle(tag: string, current: string[]) {
  if (current.includes(tag)) {
    emit(
      'update:modelValue',
      current.filter((t) => t !== tag),
    )
  } else {
    emit('update:modelValue', [...current, tag])
  }
}

function onCustomInput(e: Event) {
  const value = (e.target as HTMLInputElement).value.trim()
  emit('update:customGenre', value || null)
}
</script>

<template>
  <fieldset class="genre-selector">
    <legend class="genre-selector__legend">장르 태그</legend>
    <div class="genre-selector__tags">
      <button
        v-for="tag in GENRE_TAGS"
        :key="tag"
        type="button"
        class="genre-selector__chip"
        :class="{ 'genre-selector__chip--active': modelValue.includes(tag) }"
        :aria-pressed="modelValue.includes(tag)"
        @click="toggle(tag, modelValue)"
      >
        {{ tag }}
      </button>
    </div>
    <input
      class="genre-selector__custom"
      type="text"
      placeholder="기타 장르 (직접 입력)"
      maxlength="20"
      :value="customGenre ?? ''"
      @input="onCustomInput"
    />
  </fieldset>
</template>

<style scoped>
.genre-selector {
  border: none;
  padding: 0;
  margin: 0;
}

.genre-selector__legend {
  font-weight: 600;
  font-size: var(--text-md);
  margin-bottom: var(--space-2);
}

.genre-selector__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.genre-selector__chip {
  position: relative;
  height: var(--chip-height);
  font-size: var(--text-sm);
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--ink-700);
  cursor: pointer;
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.genre-selector__chip::after {
  content: '';
  position: absolute;
  inset: calc((var(--touch-min) - var(--chip-height)) / -2) 0;
}

.genre-selector__chip--active {
  background: var(--color-selected-bg);
  border-color: var(--color-selected-border);
  color: var(--color-selected-text);
}

.genre-selector__custom {
  width: 100%;
  height: var(--control-height);
  padding: 0 var(--space-4);
  border: 1px solid var(--color-control-border);
  border-radius: var(--control-radius);
  background: var(--color-surface);
  font-size: var(--text-md);
  color: var(--ink-1000);
  box-sizing: border-box;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.genre-selector__custom::placeholder {
  color: var(--ink-400);
}

.genre-selector__custom:focus {
  outline: none;
  border-color: var(--brand-500);
  box-shadow: var(--control-focus-ring);
}
</style>
