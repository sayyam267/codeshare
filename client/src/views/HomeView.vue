<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { generateSessionId } from '../utils/sessionId.js'

const router = useRouter()

onMounted(() => {
  const id = generateSessionId()
  router.replace(`/s/${id}`)
})
</script>

<template>
  <div class="h-full flex items-center justify-center bg-slate-950 dark:bg-slate-950">
    <div class="text-slate-400 text-lg">Creating new session...</div>
  </div>
</template>
