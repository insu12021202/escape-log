<script setup lang="ts">
import { ref, watch } from 'vue'

/**
 * 테마 포스터 — 방탈출 기록의 핵심 시각 요소.
 * 불러오지 못하면 아무것도 그리지 않는다(빈 회색 자리 금지). placeholder를 주면 그 글자 칸을 대신 그린다. 부모는 `:has(.room-poster)`로
 * 포스터 유무에 따른 배치를 정한다.
 */
const props = withDefaults(
  defineProps<{
    src?: string | null
    alt: string
    /** sm = 테마 찾기 행, thumb = 목록 카드, hero = 상세 머리 */
    size?: 'sm' | 'thumb' | 'hero'
    /** 포스터가 없을 때 대신 보일 글자(테마 첫 글자 등). 없으면 아무것도 그리지 않는다 */
    placeholder?: string
  }>(),
  { src: null, size: 'thumb', placeholder: '' },
)

const failed = ref(false)
watch(
  () => props.src,
  () => {
    failed.value = false
  },
)
</script>

<template>
  <div v-if="src && !failed" class="room-poster" :class="`room-poster--${size}`">
    <img
      :src="src"
      :alt="alt"
      :loading="size === 'hero' ? 'eager' : 'lazy'"
      @error="failed = true"
    />
  </div>
  <span
    v-else-if="placeholder"
    class="room-poster room-poster--empty"
    :class="`room-poster--${size}`"
    aria-hidden="true"
  >{{ placeholder }}</span>
</template>

<style scoped>
.room-poster {
  position: relative;
  flex: none;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  background: var(--color-sunken);
}

/* 밝은 포스터도 흰 카드와 경계가 보이게 안쪽 테두리 */
.room-poster::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--poster-edge);
  pointer-events: none;
}

.room-poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.room-poster--empty {
  display: grid;
  place-items: center;
  background: var(--color-sunken);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  color: var(--color-text-sub);
}

.room-poster--sm {
  width: var(--thumb-width-sm);
  border-radius: var(--radius-xs);
}

.room-poster--thumb {
  width: var(--thumb-width);
  border-radius: var(--radius-sm);
}

.room-poster--hero {
  width: var(--poster-width);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-poster);
}

@media (min-width: 1024px) {
  .room-poster--sm {
    width: var(--thumb-width-sm-lg);
  }

  .room-poster--thumb {
    width: var(--thumb-width-lg);
  }

  .room-poster--hero {
    width: var(--poster-width-lg);
  }
}
</style>
