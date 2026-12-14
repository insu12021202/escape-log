<script setup lang="ts">
import { ref } from 'vue'
import { XMarkIcon, PhotoIcon } from '@heroicons/vue/24/outline'
import { getPhotoPublicUrl } from '@/shared/api/storage'
import { compressImage } from '@/shared/lib/compressImage'

const props = defineProps<{
  /** 새로 선택한 로컬 파일들 */
  modelValue: File[]
  /** 이미 저장된 사진 경로들 (편집 모드) */
  existingPaths?: string[]
  /** true면 파일 추가/제거 불가 (업로드 진행 중 등) */
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [files: File[]]
  'remove-existing': [path: string]
}>()

const MAX_PHOTOS = 3
// 원본 업로드 한도 — 모바일 4-5MB 사진까지 허용 후 클라이언트 압축.
const MAX_BYTES = 12 * 1024 * 1024

const fileInput = ref<HTMLInputElement | null>(null)
const sizeError = ref('')
const compressing = ref(false)

function openPicker() {
  if (props.disabled || compressing.value) return
  fileInput.value?.click()
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (!input.files) return

  sizeError.value = ''
  const newFiles = Array.from(input.files)

  const oversized = newFiles.filter((f) => f.size > MAX_BYTES)
  if (oversized.length > 0) {
    sizeError.value = `사진은 한 장당 12MB까지 올릴 수 있어요 (${oversized.map((f) => f.name).join(', ')})`
    input.value = ''
    return
  }

  compressing.value = true
  try {
    const compressed = await Promise.all(newFiles.map((f) => compressImage(f)))
    const existingCount = props.existingPaths?.length ?? 0
    const combined = [...props.modelValue, ...compressed].slice(0, MAX_PHOTOS - existingCount)
    emit('update:modelValue', combined)
  } finally {
    compressing.value = false
    input.value = ''
  }
}

function removeNewFile(index: number) {
  if (props.disabled) return
  emit('update:modelValue', props.modelValue.filter((_, i) => i !== index))
}

function removeExisting(path: string) {
  if (props.disabled) return
  emit('remove-existing', path)
}

function getPreviewUrl(file: File): string {
  return URL.createObjectURL(file)
}

const existingCount = () => props.existingPaths?.length ?? 0
const totalCount = () => existingCount() + props.modelValue.length
const canAddMore = () => !props.disabled && totalCount() < MAX_PHOTOS
</script>

<template>
  <div class="photo-uploader">
    <div class="photo-uploader__grid">
      <!-- 기존 사진 (편집 모드) -->
      <div
        v-for="(path, i) in existingPaths"
        :key="`existing-${i}`"
        class="photo-uploader__thumb"
      >
        <img :src="getPhotoPublicUrl(path)" :alt="`기존 사진 ${i + 1}`" class="photo-uploader__img" />
        <button
          type="button"
          class="photo-uploader__remove"
          :disabled="disabled"
          @click="removeExisting(path)"
        >
          <XMarkIcon class="photo-uploader__remove-icon" />
        </button>
      </div>

      <!-- 새로 선택한 사진 -->
      <div
        v-for="(file, i) in modelValue"
        :key="`new-${i}`"
        class="photo-uploader__thumb"
      >
        <img :src="getPreviewUrl(file)" :alt="`사진 ${i + 1}`" class="photo-uploader__img" />
        <button
          type="button"
          class="photo-uploader__remove"
          :disabled="disabled"
          @click="removeNewFile(i)"
        >
          <XMarkIcon class="photo-uploader__remove-icon" />
        </button>
      </div>

      <!-- 추가 버튼 -->
      <button
        v-if="canAddMore()"
        type="button"
        class="photo-uploader__add"
        :disabled="compressing"
        @click="openPicker"
      >
        <PhotoIcon class="photo-uploader__add-icon" />
        <span>
          {{ compressing ? '압축 중…' : totalCount() === 0 ? '사진 추가' : '추가' }}
        </span>
      </button>
    </div>

    <p v-if="sizeError" class="photo-uploader__error" role="alert">{{ sizeError }}</p>
    <p class="photo-uploader__hint">최대 {{ MAX_PHOTOS }}장 · 업로드 전 자동 압축</p>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      multiple
      class="photo-uploader__hidden"
      @change="onFileChange"
    />
  </div>
</template>

<style scoped>
.photo-uploader__grid {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.photo-uploader__thumb {
  position: relative;
  width: var(--photo-thumb);
  height: var(--photo-thumb);
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--color-control-border);
}

.photo-uploader__thumb--existing {
  opacity: 0.85;
}

.photo-uploader__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 누르는 영역은 44px(모서리 칸 전체), 보이는 원은 작게 */
.photo-uploader__remove {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  width: var(--touch-min);
  height: var(--touch-min);
  padding: var(--space-1);
  border: none;
  background: none;
  color: var(--paper);
  cursor: pointer;
}

.photo-uploader__remove:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.photo-uploader__remove-icon {
  width: var(--icon-md);
  height: var(--icon-md);
  padding: var(--space-1);
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--ink-1000) 60%, transparent);
}

.photo-uploader__add {
  width: var(--photo-thumb);
  height: var(--photo-thumb);
  border: var(--border-strong-w) dashed var(--color-control-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.photo-uploader__add:hover {
  border-color: var(--brand-500);
  color: var(--brand-500);
}

.photo-uploader__add-icon {
  width: var(--icon-md);
  height: var(--icon-md);
}

.photo-uploader__hidden {
  display: none;
}

.photo-uploader__error {
  font-size: var(--text-sm);
  color: var(--color-error);
  margin-top: var(--space-1);
}

.photo-uploader__hint {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  margin-top: var(--space-1);
}
</style>
