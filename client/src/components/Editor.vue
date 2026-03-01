<script setup>
import { watch, shallowRef } from 'vue'
import { VueMonacoEditor } from '@guolao/vue-monaco-editor'
import { useDark } from '@vueuse/core'

const props = defineProps({
  modelValue: { type: String, default: '' },
  language: { type: String, default: 'javascript' },
  options: { type: Object, default: () => ({}) },
  isRemoteUpdate: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'change', 'mount', 'cursorChange'])

const isDark = useDark()
const editorRef = shallowRef(null)
const monacoRef = shallowRef(null)

function handleChange(value) {
  // This fires for ALL changes including programmatic applyEdits.
  // Only emit for local user input, not remote patches.
  if (props.isRemoteUpdate) return

  emit('update:modelValue', value)
  emit('change', value)
}

function handleMount(editor, monaco) {
  editorRef.value = editor
  monacoRef.value = monaco
  emit('mount', { editor, monaco })

  // Listen for cursor position changes
  editor.onDidChangeCursorPosition((e) => {
    // Only emit cursor changes caused by local user actions,
    // not programmatic edits from remote patches
    if (props.isRemoteUpdate) return

    const position = editor.getPosition()
    if (position) {
      emit('cursorChange', {
        line: position.lineNumber,
        col: position.column,
      })
    }
  })
}

// When modelValue changes from remote patch, apply edits surgically
// instead of using setValue() — this preserves the local cursor position
watch(() => props.modelValue, (newVal) => {
  const editor = editorRef.value
  const monaco = monacoRef.value
  if (!editor || !monaco) return

  const model = editor.getModel()
  if (!model) return

  const currentValue = model.getValue()
  if (newVal === currentValue) return

  // Use executeEdits to replace the full range — this is what Monaco
  // uses internally and it properly adjusts cursors/selections
  // Unlike setValue(), it doesn't reset the undo stack or cursor
  const fullRange = model.getFullModelRange()

  // Push an undo stop so the remote edit is a distinct undo step
  editor.pushUndoStop()

  editor.executeEdits('remote-sync', [{
    range: fullRange,
    text: newVal,
    forceMoveMarkers: false,
  }])

  editor.pushUndoStop()
})
</script>

<template>
  <VueMonacoEditor
    :value="modelValue"
    :language="language"
    :theme="isDark ? 'vs-dark' : 'vs'"
    :options="options"
    @change="handleChange"
    @mount="handleMount"
    class="h-full w-full"
  />
</template>
