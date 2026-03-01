import { ref } from 'vue'

export function usePeers() {
  const cursors = ref([])
  const myPeerId = ref('')

  function setMyPeerId(id) {
    myPeerId.value = id
  }

  function updateCursors(newCursors) {
    // Filter out own cursor, store the rest for future use
    cursors.value = newCursors.filter(c => c.peerId !== myPeerId.value)
  }

  return {
    cursors,
    myPeerId,
    setMyPeerId,
    updateCursors,
  }
}
