<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, type Component } from 'vue'
import { EllipsisHorizontalIcon } from '@heroicons/vue/24/outline'
import IconButton from '@/shared/ui/IconButton.vue'

/**
 * 더보기 메뉴 — 파괴적·드문 행동(삭제, 포스터 바꾸기 등)을 주 행동 줄에서 내린다.
 * direction §2.3 "파괴적 행동은 더보기 안으로"의 공용 구현.
 * 키보드: 열면 첫 항목에 포커스, ↑↓·Home·End로 이동, Esc는 닫고 버튼으로 복귀, Tab은 닫음.
 * 아래 공간이 모자라면(하단 탭 바 포함) 위로 연다.
 */
export interface MoreMenuItem {
  key: string
  label: string
  icon?: Component
  danger?: boolean
}

defineProps<{
  /** 버튼 접근 이름 (예: "괴록 더보기") */
  label: string
  items: MoreMenuItem[]
}>()

const emit = defineEmits<{ select: [key: string] }>()

const open = ref(false)
const dropUp = ref(false)
const root = ref<HTMLElement | null>(null)
const list = ref<HTMLElement | null>(null)

function itemEls(): HTMLElement[] {
  return list.value ? [...list.value.querySelectorAll<HTMLElement>('[role="menuitem"]')] : []
}

function focusTrigger() {
  root.value?.querySelector<HTMLElement>('button')?.focus()
}

async function show() {
  dropUp.value = false
  open.value = true
  await nextTick()
  // 연 뒤 실제 높이로 판단 — 아래 공간(모바일은 하단 탭 바 제외)이 모자라면 위로 연다
  const menu = list.value?.getBoundingClientRect()
  if (menu) {
    // 데스크톱은 CSS에서 --tabbar-height가 0
    const tabbar =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tabbar-height')) || 0
    dropUp.value = menu.bottom > window.innerHeight - tabbar
  }
  itemEls()[0]?.focus()
}

function close(returnFocus = false) {
  open.value = false
  if (returnFocus) focusTrigger()
}

function toggle() {
  if (open.value) close()
  else show()
}

function choose(key: string) {
  close(true)
  emit('select', key)
}

function onListKey(e: KeyboardEvent) {
  const els = itemEls()
  const i = els.indexOf(document.activeElement as HTMLElement)
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    els[(i + 1) % els.length]?.focus()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    els[(i - 1 + els.length) % els.length]?.focus()
  } else if (e.key === 'Home') {
    e.preventDefault()
    els[0]?.focus()
  } else if (e.key === 'End') {
    e.preventDefault()
    els[els.length - 1]?.focus()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    close(true)
  } else if (e.key === 'Tab') {
    close()
  }
}

function onDocClick(e: MouseEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) close()
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <div ref="root" class="more-menu">
    <IconButton :label="label" :aria-expanded="open" aria-haspopup="menu" @click="toggle">
      <EllipsisHorizontalIcon />
    </IconButton>
    <div
      v-if="open"
      ref="list"
      class="more-menu__list"
      :class="{ 'more-menu__list--up': dropUp }"
      role="menu"
      :aria-label="label"
      @keydown="onListKey"
    >
      <button
        v-for="item in items"
        :key="item.key"
        type="button"
        role="menuitem"
        tabindex="-1"
        class="more-menu__item"
        :class="{ 'more-menu__item--danger': item.danger }"
        @click="choose(item.key)"
      >
        <component :is="item.icon" v-if="item.icon" class="more-menu__icon" aria-hidden="true" />
        {{ item.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.more-menu {
  position: relative;
  flex: none;
}

.more-menu__list {
  position: absolute;
  top: calc(100% + var(--space-1));
  right: 0;
  z-index: var(--z-popover);
  min-width: var(--menu-min-width);
  padding: var(--space-1);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-pop);
}

.more-menu__list--up {
  top: auto;
  bottom: calc(100% + var(--space-1));
}

.more-menu__item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: var(--touch-min);
  padding: 0 var(--space-3);
  border: none;
  border-radius: var(--radius-sm);
  background: none;
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  white-space: nowrap;
  cursor: pointer;
}

.more-menu__item:hover {
  background: var(--color-sunken);
}

/* 키보드 포커스 — 배경만으로는 대비가 모자라 브랜드색 안쪽 테두리를 더한다 */
.more-menu__item:focus-visible {
  outline: none;
  background: var(--color-sunken);
  box-shadow: inset 0 0 0 2px var(--brand-500);
}

.more-menu__item--danger {
  color: var(--color-error);
}

.more-menu__icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}
</style>
