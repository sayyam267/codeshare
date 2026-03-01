import { ref, onUnmounted } from 'vue'
import { io } from 'socket.io-client'
import { useEventListener } from '@vueuse/core'

// Singleton socket instance — shared across the app
let _socket = null

function getSocket() {
  if (_socket) return _socket

  const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined
  _socket = io(socketUrl, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  })

  return _socket
}

export function useSocket() {
  const socket = getSocket()

  const isConnected = ref(socket.connected)
  const peerCount = ref(1)

  function onConnect() {
    isConnected.value = true
  }

  function onDisconnect() {
    isConnected.value = false
  }

  function onPeerCount({ count }) {
    peerCount.value = count
  }

  socket.on('connect', onConnect)
  socket.on('disconnect', onDisconnect)
  socket.on('peer-count', onPeerCount)

  // Emit leave-session on window unload
  useEventListener(window, 'beforeunload', () => {
    socket.emit('leave-session')
  })

  function joinSession(sessionId, peerId, username) {
    socket.emit('join-session', { sessionId, peerId, username })
  }

  function emitCodeChange(patch, version) {
    socket.emit('code-change', { patch, version })
  }

  function emitCursorMove(line, col, peerId) {
    socket.emit('cursor-move', { line, col, peerId })
  }

  function emitLanguageChange(language) {
    socket.emit('language-change', { language })
  }

  function emitNameChange(username) {
    socket.emit('name-change', { username })
  }

  onUnmounted(() => {
    socket.off('connect', onConnect)
    socket.off('disconnect', onDisconnect)
    socket.off('peer-count', onPeerCount)
    socket.emit('leave-session')
  })

  return {
    socket,
    isConnected,
    peerCount,
    joinSession,
    emitCodeChange,
    emitCursorMove,
    emitLanguageChange,
    emitNameChange,
  }
}
