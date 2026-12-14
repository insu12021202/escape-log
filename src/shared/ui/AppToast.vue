<script setup lang="ts">
import { useToastStore } from '@/shared/model/toast'
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
} from '@heroicons/vue/24/outline'

const toast = useToastStore()
</script>

<template>
  <Teleport to="body">
    <Transition name="app-toast">
      <div
        v-if="toast.current"
        :key="toast.current.id"
        class="app-toast"
        :class="`app-toast--${toast.current.type}`"
        role="status"
        aria-live="polite"
      >
        <CheckCircleIcon v-if="toast.current.type === 'success'" class="app-toast__icon" />
        <ExclamationCircleIcon v-if="toast.current.type === 'error'" class="app-toast__icon" />
        <InformationCircleIcon v-if="toast.current.type === 'info'" class="app-toast__icon" />
        <span class="app-toast__message">{{ toast.current.message }}</span>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.app-toast {
  position: fixed;
  bottom: calc(var(--tabbar-height) + env(safe-area-inset-bottom, 0px) + var(--space-4));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--touch-min);
  padding: var(--space-3) var(--space-5);
  border-radius: var(--radius-pill);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
  pointer-events: none;
  z-index: 1000;
  box-shadow: var(--shadow-pop);
}

.app-toast--success {
  background: var(--color-success);
  color: var(--paper);
}

.app-toast--error {
  background: var(--color-error);
  color: var(--paper);
}

.app-toast--info {
  background: var(--ink-1000);
  color: var(--paper);
}

.app-toast__icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.app-toast__message {
  line-height: 1.3;
}

.app-toast-enter-active,
.app-toast-leave-active {
  transition: opacity var(--duration-base) var(--ease-out), transform var(--duration-base) var(--ease-out);
}

.app-toast-enter-from,
.app-toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(12px);
}

@media (min-width: 1024px) {
  .app-toast {
    bottom: var(--space-8);
  }
}
</style>
