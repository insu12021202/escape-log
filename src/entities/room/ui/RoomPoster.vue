<script setup lang="ts">
import { ref, watch } from 'vue'

/**
 * 테마 포스터 — 방탈출 기록의 핵심 시각 요소.
 * 불러오지 못하면 아무것도 그리지 않는다(목록·상세는 글이 폭을 쓴다).
 * placeholder를 주면(테마 찾기처럼 행 정렬이 필요한 곳) "포스터 없음"으로 읽히는 글자 칸을 그린다 —
 * 로딩 골격과 헷갈리지 않게 회색 면이 아니라 표면색 + 실선(점선은 '올리기' 영역으로 읽혀 쓰지 않는다). 부모는 `:has(.room-poster)`로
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
  background: var(--color-surface);
  font-size: var(--text-xl);
  font-weight: var(--weight-heavy);
  color: var(--color-text-muted);
}

/* 빈 칸 테두리는 표면 위에서도 보이게 한 단계 진하게 */
.room-poster--empty::after {
  box-shadow: inset 0 0 0 1px var(--color-border-strong);
}

.room-poster--sm {
  /* 행 정렬을 맞추는 쪽(테마 찾기)이 --row-poster로 폭을 정한다 */
  width: var(--row-poster, var(--thumb-width-sm));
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
  .room-poster--thumb {
    width: var(--thumb-width-lg);
  }

  .room-poster--hero {
    width: var(--poster-width-lg);
  }
}
</style>
