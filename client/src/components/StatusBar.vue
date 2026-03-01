<script setup>
import { defineProps, computed } from 'vue'
import { useClipboard, useTimeAgo } from '@vueuse/core'

const props = defineProps({
  isConnected: { type: Boolean, default: false },
  peerCount: { type: Number, default: 1 },
  line: { type: Number, default: 1 },
  col: { type: Number, default: 1 },
  language: { type: String, default: 'javascript' },
  sessionId: { type: String, default: '' },
  createdAt: { type: Number, default: null },
})

const emit = defineEmits(['languageClick'])

const { copy, copied } = useClipboard()

const sessionIdShort = computed(() => {
  return props.sessionId ? props.sessionId.slice(-6) : ''
})

function copySessionId() {
  copy(props.sessionId)
}

// Session expiry — 24h from creation
const expiresAt = computed(() => {
  if (!props.createdAt) return null
  return new Date(props.createdAt + 86400000)
})

const expiryTimeAgo = useTimeAgo(expiresAt)

const connectionStatus = computed(() => {
  if (props.isConnected) return { color: 'bg-emerald-500', label: 'Connected' }
  return { color: 'bg-red-500', label: 'Disconnected' }
})
</script>

<template>
  <div class="h-7 flex items-center justify-between px-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 shrink-0 select-none">
    <!-- Left side -->
    <div class="flex items-center gap-3">
      <!-- Connection status -->
      <div class="flex items-center gap-1.5" :title="connectionStatus.label">
        <span class="w-2 h-2 rounded-full" :class="connectionStatus.color"></span>
        <span>{{ connectionStatus.label }}</span>
      </div>

      <!-- Peer count -->
      <div class="flex items-center gap-1">
        <span>&#128101;</span>
        <span>{{ peerCount }} connected</span>
      </div>
    </div>

    <!-- Right side -->
    <div class="flex items-center gap-3">
      <!-- Cursor position -->
      <span>Ln {{ line }}, Col {{ col }}</span>

      <!-- Language -->
      <button
        @click="$emit('languageClick')"
        class="hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
      >
        {{ language }}
      </button>

      <!-- Session ID -->
      <button
        @click="copySessionId"
        class="flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
        :title="copied ? 'Copied!' : 'Copy session ID'"
      >
        <span class="font-mono">{{ sessionIdShort }}</span>
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
      </button>

      <!-- Session expiry -->
      <span v-if="expiresAt" class="text-slate-400 dark:text-slate-500">
        Expires {{ expiryTimeAgo }}
      </span>
    </div>
  </div>
</template>
