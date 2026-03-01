<script setup>
import { defineProps, defineEmits, ref } from 'vue'
import { useClipboard, onKeyStroke } from '@vueuse/core'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  url: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const { copy, copied } = useClipboard()
const inputRef = ref(null)

function close() {
  emit('update:modelValue', false)
}

function handleCopy() {
  // Try navigator.clipboard first, fall back to execCommand
  if (navigator.clipboard) {
    copy(props.url)
  } else {
    // Fallback for HTTP contexts
    const input = inputRef.value
    if (input) {
      input.select()
      document.execCommand('copy')
    }
  }
}

function handleBackdropClick(e) {
  if (e.target === e.currentTarget) {
    close()
  }
}

// Close on Escape key
onKeyStroke('Escape', () => {
  if (props.modelValue) {
    close()
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-all duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-all duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="modelValue"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        @click="handleBackdropClick"
      >
        <Transition
          enter-active-class="transition-all duration-200 ease-out"
          enter-from-class="opacity-0 scale-95 translate-y-2"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition-all duration-150 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-95 translate-y-2"
        >
          <div
            v-if="modelValue"
            class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg shadow-2xl p-6 w-full max-w-md mx-4"
          >
            <!-- Header -->
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Share this session</h2>
              <button
                @click="close"
                class="text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            <!-- Description -->
            <p class="text-sm text-slate-500 dark:text-slate-400 mb-4">
              Anyone with this link can view and edit code in real-time.
            </p>

            <!-- URL input + copy button -->
            <div class="flex gap-2">
              <input
                ref="inputRef"
                :value="url"
                readonly
                class="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded px-3 py-2 text-sm text-slate-800 dark:text-slate-200 font-mono outline-none focus:border-blue-500"
                @focus="$event.target.select()"
              />
              <button
                @click="handleCopy"
                class="px-4 py-2 text-sm font-medium rounded transition-all duration-200"
                :class="copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'"
              >
                {{ copied ? '&#10003; Copied!' : 'Copy' }}
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>
