<script setup>
import { useDark, useToggle } from '@vueuse/core'
import { useRouter } from 'vue-router'
import { generateSessionId } from '../utils/sessionId.js'
import UsernameDisplay from './UsernameDisplay.vue'

const props = defineProps({
  language: { type: String, default: 'javascript' },
  content: { type: String, default: '' },
  username: { type: String, default: '' },
  isEditingName: { type: Boolean, default: false },
  editNameValue: { type: String, default: '' },
})

const emit = defineEmits([
  'update:language',
  'share',
  'fork',
  'startEditName',
  'confirmName',
  'cancelName',
  'update:editNameValue',
])

const isDark = useDark()
const toggleDark = useToggle(isDark)
const router = useRouter()

const languages = [
  'javascript', 'typescript', 'python', 'java', 'c', 'cpp', 'csharp',
  'go', 'rust', 'swift', 'kotlin', 'ruby', 'php', 'html', 'css', 'scss',
  'json', 'yaml', 'markdown', 'sql', 'shell', 'dockerfile', 'xml',
  'vue', 'graphql', 'plaintext',
]

function handleLanguageChange(e) {
  emit('update:language', e.target.value)
}

function handleFork() {
  emit('fork')
}

function handleNewSession() {
  const id = generateSessionId()
  router.push(`/s/${id}`)
}
</script>

<template>
  <div class="h-12 flex items-center justify-between px-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 shrink-0">
    <!-- Left side -->
    <div class="flex items-center gap-4">
      <!-- Logo -->
      <button
        @click="handleNewSession"
        class="flex items-center gap-1.5 font-mono font-bold text-slate-900 dark:text-slate-100 hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
      >
        <span class="text-lg">&#9889;</span>
        <span class="text-sm tracking-wide">CodeShare</span>
      </button>

      <!-- Separator -->
      <div class="w-px h-5 bg-slate-200 dark:bg-slate-700"></div>

      <!-- Username display -->
      <UsernameDisplay
        :username="username"
        :isEditing="isEditingName"
        :editValue="editNameValue"
        @startEdit="$emit('startEditName')"
        @confirm="$emit('confirmName')"
        @cancel="$emit('cancelName')"
        @update:editValue="$emit('update:editNameValue', $event)"
      />

      <!-- Separator -->
      <div class="w-px h-5 bg-slate-200 dark:bg-slate-700"></div>

      <!-- Language selector -->
      <select
        :value="language"
        @change="handleLanguageChange"
        class="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs border border-slate-300 dark:border-slate-600 rounded px-2 py-1 outline-none focus:border-blue-500 cursor-pointer"
      >
        <option v-for="lang in languages" :key="lang" :value="lang">
          {{ lang }}
        </option>
      </select>
    </div>

    <!-- Right side -->
    <div class="flex items-center gap-2">
      <!-- Theme toggle -->
      <button
        @click="toggleDark()"
        class="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
        :title="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
      >
        <!-- Sun icon (shown in dark mode) -->
        <svg v-if="isDark" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="5"/>
          <line x1="12" y1="1" x2="12" y2="3"/>
          <line x1="12" y1="21" x2="12" y2="23"/>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
          <line x1="1" y1="12" x2="3" y2="12"/>
          <line x1="21" y1="12" x2="23" y2="12"/>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </svg>
        <!-- Moon icon (shown in light mode) -->
        <svg v-else xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      </button>

      <!-- Fork button -->
      <button
        @click="handleFork"
        class="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded transition-colors"
      >
        <span>&#9095;</span>
        <span>Fork</span>
      </button>

      <!-- Share button -->
      <button
        @click="$emit('share')"
        class="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="18" cy="5" r="3"/>
          <circle cx="6" cy="12" r="3"/>
          <circle cx="18" cy="19" r="3"/>
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
        </svg>
        <span>Share</span>
      </button>
    </div>
  </div>
</template>
