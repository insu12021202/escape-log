<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/widgets/layout/ui/AppLayout.vue'
import PublicLayout from '@/widgets/layout/ui/PublicLayout.vue'
import { useSessionStore } from '@/app/stores/session'

const session = useSessionStore()
const route = useRoute()
onMounted(() => session.init())
</script>

<template>
  <PublicLayout v-if="route.meta.public" />
  <AppLayout v-else />
</template>
