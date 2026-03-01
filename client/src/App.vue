<script setup>
import { useDark } from '@vueuse/core'

// Initialize dark mode — defaults to true (dark)
const isDark = useDark({
  initialValue: 'dark',
})
</script>

<template>
  <div class="h-full flex flex-col">
    <router-view />
  </div>
</template>
