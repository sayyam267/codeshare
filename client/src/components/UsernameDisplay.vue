<script setup>
import { ref, nextTick } from 'vue'

const props = defineProps({
  username: { type: String, required: true },
  isEditing: { type: Boolean, default: false },
  editValue: { type: String, default: '' },
})

const emit = defineEmits(['startEdit', 'confirm', 'cancel', 'update:editValue'])

const inputRef = ref(null)

async function handleStartEdit() {
  emit('startEdit')
  await nextTick()
  inputRef.value?.focus()
  inputRef.value?.select()
}

function handleKeydown(e) {
  if (e.key === 'Enter') {
    emit('confirm')
  } else if (e.key === 'Escape') {
    emit('cancel')
  }
}
</script>

<template>
  <div class="flex items-center gap-1.5 h-7">
    <!-- View mode: name label + edit icon -->
    <template v-if="!isEditing">
      <span class="text-xs font-medium text-slate-600 dark:text-slate-300 truncate max-w-[120px]">
        {{ username }}
      </span>
      <button
        @click="handleStartEdit"
        class="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
        title="Edit name"
      >
        <!-- Pencil icon -->
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
          <path d="m15 5 4 4"/>
        </svg>
      </button>
    </template>

    <!-- Edit mode: input + tick/cross icons -->
    <template v-else>
      <input
        ref="inputRef"
        :value="editValue"
        @input="$emit('update:editValue', $event.target.value)"
        @keydown="handleKeydown"
        maxlength="20"
        class="w-[120px] h-6 px-1.5 text-xs bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 rounded outline-none focus:border-blue-500 transition-colors"
        placeholder="Your name..."
      />
      <!-- Confirm (tick) -->
      <button
        @click="$emit('confirm')"
        class="p-0.5 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/30 text-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        title="Save"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      </button>
      <!-- Cancel (cross) -->
      <button
        @click="$emit('cancel')"
        class="p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-red-400 hover:text-red-500 dark:hover:text-red-400 dark:hover:text-red-300 transition-colors"
        title="Cancel"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </template>
  </div>
</template>
