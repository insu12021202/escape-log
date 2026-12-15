<script setup lang="ts">
import { ref } from 'vue'
import { XMarkIcon, PhotoIcon } from '@heroicons/vue/24/outline'
import { getRoomPosterUrl } from '@/shared/api/storage'

const props = defineProps<{
  modelValue: File | null
  existingPath?: string | null
  disabled?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [file: File | null] }>()

const MAX_BYTES = 5 * 1024 * 1024 // 5MB
const fileInput = ref<HTMLInputElement | null>(null)
const sizeError = ref('')

function openPicker() {
  if (props.disabled) return
  fileInput.value?.click()
}

function acceptFile(file: File): boolean {
  sizeError.value = ''
  if (!file.type.startsWith('image/')) return false
  if (file.size > MAX_BYTES) {
    sizeError.value = '사진은 5MB까지 올릴 수 있어요'
    return false
  }
  emit('update:modelValue', file)
  return true
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (!input.files?.[0]) return
  acceptFile(input.files[0])
  input.value = ''
}

function onPaste(e: ClipboardEvent) {
  if (props.disabled) return
  const items = e.clipboardData?.items
  if (!items) return
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) {
        e.preventDefault()
        acceptFile(file)
      }
      return
    }
  }
}

function remove() {
  if (props.disabled) return
  emit('update:modelValue', null)
}

function getPreviewUrl(file: File): string {
  return URL.createObjectURL(file)
}
</script>

<template>
  <div class="poster-picker" tabindex="0" @paste="onPaste">
    <!-- 기존 포스터 (편집 모드) -->
    <div v-if="existingPath && !modelValue" class="poster-picker__thumb poster-picker__thumb--existing">
      <img :src="getRoomPosterUrl(existingPath)" alt="현재 포스터" class="poster-picker__img" />
    </div>

    <!-- 새로 선택한 포스터 -->
    <div v-else-if="modelValue" class="poster-picker__thumb">
      <img :src="getPreviewUrl(modelValue)" alt="포스터 미리보기" class="poster-picker__img" />
      <button
        type="button"
        class="poster-picker__remove"
        aria-label="선택한 포스터 빼기"
        :disabled="disabled"
        @click="remove"
      >
        <span class="poster-picker__remove-dot">
          <XMarkIcon class="poster-picker__remove-icon" aria-hidden="true" />
        </span>
      </button>
    </div>

    <!-- 추가 버튼 -->
    <button
      v-else
      type="button"
      class="poster-picker__add"
      :disabled="disabled"
      @click="openPicker"
    >
      <PhotoIcon class="poster-picker__add-icon" />
      <span>포스터</span>
      <span class="poster-picker__hint">Ctrl+V</span>
    </button>

    <p v-if="sizeError" class="poster-picker__error">{{ sizeError }}</p>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      class="poster-picker__hidden"
      @change="onFileChange"
    />
  </div>
</template>

<style scoped>
.poster-picker__thumb {
  position: relative;
  width: var(--poster-width-sm);
  aspect-ratio: 2 / 3;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.poster-picker__thumb--existing {
  opacity: 0.85;
}

.poster-picker__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 누름 영역은 44px, 보이는 원은 24px(썸네일을 가리지 않게) */
.poster-picker__remove {
  position: absolute;
  top: 0;
  right: 0;
  width: var(--touch-min);
  height: var(--touch-min);
  background: none;
  color: var(--paper);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding: var(--space-1);
}

.poster-picker__remove-dot {
  width: var(--icon-md);
  height: var(--icon-md);
  border-radius: 50%;
  background: color-mix(in srgb, var(--ink-1000) 64%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
}

.poster-picker__remove:focus-visible {
  outline: none;
}

.poster-picker__remove:focus-visible .poster-picker__remove-dot {
  outline: 2px solid var(--paper);
  outline-offset: 1px;
}

.poster-picker__remove:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.poster-picker__remove-icon {
  width: var(--icon-xs);
  height: var(--icon-xs);
}

.poster-picker__add {
  width: var(--poster-width-sm);
  aspect-ratio: 2 / 3;
  border: 1.5px dashed var(--color-control-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  color: var(--color-text-sub);
}

.poster-picker__add:hover:not(:disabled) {
  border-color: var(--brand-500);
  color: var(--brand-500);
}

.poster-picker__add:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 키보드 포커스 표시 — Ctrl+V 붙여넣기 영역이 포커스됐음을 알 수 있게.
   마우스 클릭(:focus)엔 안 나오고 키보드 이동(:focus-visible)에만. */
.poster-picker:focus-visible {
  outline: 2px solid var(--brand-500);
  outline-offset: 2px;
  border-radius: var(--radius-md);
}

.poster-picker__add-icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}

.poster-picker__hint {
  font-size: var(--text-xs);
  font-weight: var(--weight-regular);
  color: var(--color-text-muted);
}

/* 붙여넣기 단축키 힌트는 키보드가 있는 기기에서만 */
@media (hover: none), (pointer: coarse) {
  .poster-picker__hint {
    display: none;
  }
}

.poster-picker__hidden {
  display: none;
}

.poster-picker__error {
  font-size: var(--text-sm);
  color: var(--color-error);
  margin-top: var(--space-1);
}
</style>
