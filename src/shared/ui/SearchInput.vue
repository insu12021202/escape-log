<script setup lang="ts">
/** 목록 좁히기용 검색 입력 — 돋보기 + 48px 입력. 화면 이동용 '테마 찾기'와는 다른 역할 */
import { ref } from 'vue'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import IconButton from '@/shared/ui/IconButton.vue'

defineProps<{
  placeholder?: string
  /** 스크린리더용 접근명 */
  label: string
}>()

const model = defineModel<string>({ required: true })

const fieldRef = ref<HTMLInputElement | null>(null)

/** 지우고 나면 다시 입력할 자리로 돌려보낸다 */
function clear() {
  model.value = ''
  fieldRef.value?.focus()
}
</script>

<template>
  <div class="search-input">
    <MagnifyingGlassIcon class="search-input__icon" aria-hidden="true" />
    <input
      ref="fieldRef"
      v-model="model"
      class="search-input__field"
      :class="{ 'search-input__field--clearable': model }"
      type="search"
      :aria-label="label"
      :placeholder="placeholder"
    />
    <!-- 브라우저 기본 지우기 버튼은 꺼 두고(브라우저마다 모양이 다르다) 앱 아이콘 버튼으로 받는다 -->
    <IconButton v-if="model" class="search-input__clear" label="검색어 지우기" @click="clear">
      <XMarkIcon />
    </IconButton>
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

/* 글자가 지우기 버튼 아래로 숨지 않게 — 버튼이 있을 때만 오른쪽을 비운다 */
.search-input__field--clearable {
  padding-right: var(--space-12);
}

.search-input__field::placeholder {
  color: var(--color-text-muted);
}

.search-input__field:focus {
  outline: none;
  border-color: var(--brand-500);
  box-shadow: var(--control-focus-ring);
}

/* 브라우저 기본 지우기 버튼 끄기 (Chrome/Edge/Safari) */
.search-input__field::-webkit-search-cancel-button,
.search-input__field::-webkit-search-decoration {
  appearance: none;
  display: none;
}

.search-input__clear {
  position: absolute;
  top: 50%;
  right: var(--space-1);
  transform: translateY(-50%);
  color: var(--color-text-muted);
}

.search-input .search-input__clear :deep(svg) {
  width: var(--icon-sm);
  height: var(--icon-sm);
}
</style>
