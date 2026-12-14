<script setup lang="ts">
/**
 * 빈 상태·에러 상태 공용 블록 — "공감 한 줄 + 다음 행동"(ux-writing-guide §3).
 * 행동 버튼은 기본 slot(actions)에 AppButton으로 넣는다.
 */
import { ExclamationCircleIcon, MagnifyingGlassIcon } from '@heroicons/vue/24/outline'
import TrailIcon from './TrailIcon.vue'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    kind?: 'empty' | 'error' | 'search'
    title: string
    description?: string
    /** 페이지 전체를 채우는 상태(데스크톱에서 세로 중앙 배치) */
    fill?: boolean
  }>(),
  { kind: 'empty', description: '', fill: false },
)

const icon = computed(() =>
  props.kind === 'error' ? ExclamationCircleIcon : props.kind === 'search' ? MagnifyingGlassIcon : TrailIcon,
)
</script>

<template>
  <section
    class="state-block"
    :class="[`state-block--${kind}`, { 'state-block--fill': fill }]"
    :role="kind === 'error' ? 'alert' : undefined"
  >
    <span class="state-block__icon" aria-hidden="true">
      <slot name="icon"><component :is="icon" /></slot>
    </span>
    <h2 class="state-block__title">{{ title }}</h2>
    <p v-if="description" class="state-block__desc">{{ description }}</p>
    <div v-if="$slots.default" class="state-block__actions">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.state-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-2);
  padding: var(--space-10) var(--space-6);
  background: var(--color-surface);
  border-radius: var(--radius-lg);
}

.state-block--fill {
  min-height: min(60vh, 520px);
  justify-content: center;
}

.state-block__icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  margin-bottom: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--brand-50);
  color: var(--brand-500);
}

.state-block__icon :deep(svg) {
  width: 28px;
  height: 28px;
}

.state-block--error .state-block__icon {
  background: var(--color-error-bg);
  color: var(--color-error);
}

.state-block--search .state-block__icon {
  background: var(--color-sunken);
  color: var(--color-text-sub);
}

.state-block__title {
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.state-block__desc {
  max-width: 36ch;
  font-size: var(--text-md);
  color: var(--color-text-sub);
}

.state-block__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
  margin-top: var(--space-4);
}
</style>
