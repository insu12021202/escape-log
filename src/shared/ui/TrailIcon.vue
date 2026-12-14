<script setup lang="ts">
/** 굽은 길 아이콘 — 내 기록 내비·빈 상태 공용 (길이 등뼈, direction 원칙 1) */
withDefaults(defineProps<{ filled?: boolean }>(), { filled: false })
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M8 21c0-3.5 9-3.5 9-7.5S8 9 8 6" />
    <circle cx="8" cy="3.8" r="1.8" :fill="filled ? 'currentColor' : 'none'" />
  </svg>
</template>
