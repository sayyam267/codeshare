<script setup>
import { defineProps, computed } from 'vue'
import { useTimeAgo } from '@vueuse/core'

const props = defineProps({
  createdAt: { type: Number, default: null },
})

// Session expires 24h after creation
const expiresAt = computed(() => {
  if (!props.createdAt) return null
  return new Date(props.createdAt + 86400000)
})

const timeAgo = useTimeAgo(expiresAt)

// Show warning if less than 1 hour remaining
const showWarning = computed(() => {
  if (!props.createdAt) return false
  const remaining = (props.createdAt + 86400000) - Date.now()
  return remaining < 60 * 60 * 1000 && remaining > 0
})
</script>

<template>
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    enter-from-class="opacity-0 -translate-y-full"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 -translate-y-full"
  >
    <div
      v-if="showWarning"
      class="bg-amber-600/90 text-white text-xs text-center py-1.5 px-4 shrink-0"
    >
      This session expires {{ timeAgo }}. Fork it to keep your code.
    </div>
  </Transition>
</template>
