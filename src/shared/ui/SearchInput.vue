<script setup lang="ts">
/** 목록 좁히기용 검색 입력 — 돋보기 + 48px 입력. 화면 이동용 '테마 찾기'와는 다른 역할 */
import { MagnifyingGlassIcon } from '@heroicons/vue/24/outline'

defineProps<{
  placeholder?: string
  /** 스크린리더용 접근명 */
  label: string
}>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <div class="search-input">
    <MagnifyingGlassIcon class="search-input__icon" aria-hidden="true" />
    <input
      v-model="model"
      class="search-input__field"
      type="search"
      :aria-label="label"
      :placeholder="placeholder"
    />
  </div>
</template>

<style scoped>
.search-input {
  position: relative;
  min-width: 0;
}

.search-input__icon {
  position: absolute;
  top: 50%;
  left: var(--space-4);
  width: var(--icon-sm);
  height: var(--icon-sm);
  transform: translateY(-50%);
  color: var(--color-text-muted);
  pointer-events: none;
}

.search-input__field {
  width: 100%;
  height: var(--control-height);
  padding: 0 var(--space-4) 0 var(--space-12);
  border: 1px solid var(--color-control-border);
  border-radius: var(--control-radius);
  background: var(--search-input-bg, var(--color-surface));
  font-size: var(--text-md);
  color: var(--color-text);
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.search-input__field::placeholder {
  color: var(--color-text-muted);
}

.search-input__field:focus {
  outline: none;
  border-color: var(--brand-500);
  box-shadow: var(--control-focus-ring);
}
</style>
