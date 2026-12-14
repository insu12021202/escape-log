<script setup lang="ts">
import { onMounted, onUnmounted, ref, toRef, useId, watch } from 'vue'
import { useFocusTrap } from '@/shared/lib/useFocusTrap'
import { COMMON } from '@/shared/lib/messages'
import AppButton from '@/shared/ui/AppButton.vue'

const props = withDefaults(
  defineProps<{
    visible: boolean
    title: string
    message?: string
    confirmLabel?: string
    cancelLabel?: string
    variant?: 'danger' | 'default'
  }>(),
  {
    message: '',
    confirmLabel: COMMON.confirm,
    cancelLabel: COMMON.cancel,
    variant: 'default',
  },
)

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

const cardRef = ref<HTMLElement | null>(null)
const baseId = useId()
const titleId = `${baseId}-title`
const messageId = `${baseId}-message`
useFocusTrap(cardRef, toRef(props, 'visible'))

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('cancel')
}

watch(
  () => props.visible,
  (v) => {
    if (v) document.addEventListener('keydown', onKeydown)
    else document.removeEventListener('keydown', onKeydown)
  },
)

onMounted(() => {
  if (props.visible) document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="confirm-dialog">
      <div v-if="visible" class="confirm-overlay" @click="emit('cancel')">
        <div
          ref="cardRef"
          class="confirm-card"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="message ? messageId : undefined"
          @click.stop
        >
          <h3 :id="titleId" class="confirm-card__title">{{ title }}</h3>
          <p v-if="message" :id="messageId" class="confirm-card__message">{{ message }}</p>
          <div class="confirm-card__actions">
            <AppButton variant="secondary" block @click="emit('cancel')">
              {{ cancelLabel }}
            </AppButton>
            <AppButton :variant="variant === 'danger' ? 'danger' : 'primary'" block @click="emit('confirm')">
              {{ confirmLabel }}
            </AppButton>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.confirm-overlay {
  position: fixed;
  inset: 0;
  z-index: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-5);
  background: var(--color-overlay);
}

.confirm-card {
  width: 100%;
  max-width: 360px;
  padding: var(--space-6) var(--space-5) var(--space-5);
  background: var(--color-surface);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-modal);
}

.confirm-card__title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.confirm-card__message {
  margin: 0;
  font-size: var(--text-md);
  line-height: var(--leading-normal);
  color: var(--color-text-sub);
}

.confirm-card__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
  margin-top: var(--space-6);
}








/* Transition */
.confirm-dialog-enter-active,
.confirm-dialog-leave-active {
  transition: opacity var(--duration-base) var(--ease-out);
}

.confirm-dialog-enter-active .confirm-card,
.confirm-dialog-leave-active .confirm-card {
  transition: transform var(--duration-base) var(--ease-out);
}

.confirm-dialog-enter-from,
.confirm-dialog-leave-to {
  opacity: 0;
}

.confirm-dialog-enter-from .confirm-card,
.confirm-dialog-leave-to .confirm-card {
  transform: translateY(8px) scale(0.98);
}
</style>
