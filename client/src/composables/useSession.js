import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useTitle } from '@vueuse/core'
import { getSessionUrl } from '../utils/sessionId.js'

export function useSession() {
  const route = useRoute()
  const sessionId = ref(route.params.sessionId)
  const isOwner = ref(false)
  const createdAt = ref(null)

  const sessionUrl = computed(() => getSessionUrl(sessionId.value))

  // Set page title
  useTitle(computed(() => `CodeShare — ${sessionId.value}`))

  function setOwner(value) {
    isOwner.value = value
  }

  function setCreatedAt(timestamp) {
    createdAt.value = timestamp
  }

  return {
    sessionId,
    sessionUrl,
    isOwner,
    createdAt,
    setOwner,
    setCreatedAt,
  }
}
