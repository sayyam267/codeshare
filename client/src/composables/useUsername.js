import { ref, watch } from 'vue'
import { useLocalStorage } from '@vueuse/core'
import { generateRandomName } from '../utils/randomName.js'

export function useUsername() {
  // Persist username in localStorage. If none exists, generate a random one.
  const storedName = useLocalStorage('codeshare-username', '')

  if (!storedName.value) {
    storedName.value = generateRandomName()
  }

  const username = ref(storedName.value)
  const isEditing = ref(false)
  const editValue = ref('')

  // Keep localStorage in sync when username changes
  watch(username, (newVal) => {
    storedName.value = newVal
  })

  function startEditing() {
    editValue.value = username.value
    isEditing.value = true
  }

  function confirmEdit() {
    const trimmed = editValue.value.trim()
    if (trimmed) {
      username.value = trimmed
    }
    isEditing.value = false
  }

  function cancelEdit() {
    editValue.value = ''
    isEditing.value = false
  }

  return {
    username,
    isEditing,
    editValue,
    startEditing,
    confirmEdit,
    cancelEdit,
  }
}
