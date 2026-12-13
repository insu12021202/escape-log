<script setup lang="ts">
import { ref } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'

const { needRefresh, updateServiceWorker } = useRegisterSW()

const dismissed = ref(false)

function update() {
  updateServiceWorker()
}

function dismiss() {
  dismissed.value = true
  needRefresh.value = false
}
</script>

<template>
  <Transition name="pwa-prompt">
    <div v-if="needRefresh && !dismissed" class="pwa-prompt">
      <span class="pwa-prompt__text">새 버전이 나왔어요</span>
      <div class="pwa-prompt__actions">
        <button class="pwa-prompt__btn pwa-prompt__btn--update" @click="update">
          업데이트
        </button>
        <button class="pwa-prompt__btn pwa-prompt__btn--dismiss" @click="dismiss">
          나중에
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.pwa-prompt {
  position: fixed;
  bottom: calc(var(--tabbar-height) + env(safe-area-inset-bottom, 0px) + var(--space-4));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-pop);
  z-index: 900;
  max-width: calc(100vw - var(--space-8));
}

.pwa-prompt__text {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  white-space: nowrap;
}

.pwa-prompt__actions {
  display: flex;
  gap: var(--space-1);
}

.pwa-prompt__btn {
  min-height: var(--touch-min);
  padding: 0 var(--space-4);
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  border: none;
  cursor: pointer;
  white-space: nowrap;
  transition: background var(--transition-fast);
}

.pwa-prompt__btn--update {
  background: var(--color-primary);
  color: var(--color-text-on-brand);
}

.pwa-prompt__btn--update:hover {
  background: var(--color-primary-dark);
}

.pwa-prompt__btn--dismiss {
  background: transparent;
  color: var(--color-text-sub);
}

.pwa-prompt__btn--dismiss:hover {
  background: var(--color-bg-subtle);
}

.pwa-prompt-enter-active,
.pwa-prompt-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.pwa-prompt-enter-from,
.pwa-prompt-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(12px);
}

@media (min-width: 640px) {
  .pwa-prompt {
    bottom: 32px;
  }
}
</style>
