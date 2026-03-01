<script setup>
import { ref, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useThrottleFn } from '@vueuse/core'
import { useSession } from '../composables/useSession.js'
import { useSocket } from '../composables/useSocket.js'
import { useEditor } from '../composables/useEditor.js'
import { usePeers } from '../composables/usePeers.js'
import { useUsername } from '../composables/useUsername.js'
import { generateSessionId } from '../utils/sessionId.js'
import Editor from '../components/Editor.vue'
import Toolbar from '../components/Toolbar.vue'
import StatusBar from '../components/StatusBar.vue'
import ShareModal from '../components/ShareModal.vue'
import SessionExpiry from '../components/SessionExpiry.vue'

const route = useRoute()
const router = useRouter()

// Composables
const { sessionId, sessionUrl, isOwner, createdAt, setOwner, setCreatedAt } = useSession()
const {
  socket,
  isConnected,
  peerCount,
  joinSession,
  emitCodeChange,
  emitCursorMove,
  emitLanguageChange,
  emitNameChange,
} = useSocket()

const {
  content,
  language,
  version,
  isRemoteUpdate,
  editorOptions,
  editorInstance,
  monacoInstance,
  handleEditorMount: editorMountHandler,
  setContent,
  generatePatch,
  applyRemotePatch,
  hydrateFromServer,
  setLanguage,
  autoDetectLanguage,
} = useEditor()

const { cursors, setMyPeerId, updateCursors } = usePeers()
const {
  username,
  isEditing: isEditingName,
  editValue: editNameValue,
  startEditing: startEditingName,
  confirmEdit: confirmEditName,
  cancelEdit: cancelEditName,
} = useUsername()

// Local state
const showShareModal = ref(false)
const cursorLine = ref(1)
const cursorCol = ref(1)
const peerId = ref(generateSessionId()) // unique per-tab peer ID

// Fork state
let forkContent = null
let forkLanguage = null

// Set up peer ID
setMyPeerId(peerId.value)

// Throttled cursor emit
const throttledCursorEmit = useThrottleFn((line, col) => {
  emitCursorMove(line, col, peerId.value)
}, 50)

// --- Username edit handlers ---

function handleStartEditName() {
  startEditingName()
}

function handleConfirmName() {
  confirmEditName()
  // Notify server of the name change so other peers see it
  emitNameChange(username.value)
}

function handleCancelName() {
  cancelEditName()
}

// --- Socket event handlers (named functions for cleanup) ---

function onConnect() {
  joinSession(sessionId.value, peerId.value, username.value)
}

function onSessionState({ content: serverContent, language: serverLang, version: serverVersion }) {
  if (forkContent !== null) {
    hydrateFromServer(forkContent, forkLanguage || serverLang, serverVersion)
    const savedContent = forkContent
    forkContent = null
    forkLanguage = null
    setTimeout(() => {
      const patch = generatePatch(savedContent)
      if (patch) {
        version.value++
        emitCodeChange(patch, version.value)
      }
    }, 100)
  } else {
    hydrateFromServer(serverContent, serverLang, serverVersion)
  }
  setCreatedAt(Date.now())
}

function onCodeUpdate({ patch, version: newVersion, fromPeerId }) {
  applyRemotePatch(patch)
  version.value = newVersion
}

function onCursorsUpdate({ cursors: newCursors }) {
  updateCursors(newCursors)
}

function onLangUpdate({ language: newLang }) {
  setLanguage(newLang, false)
}

// Register socket listeners
socket.on('connect', onConnect)
socket.on('session-state', onSessionState)
socket.on('code-update', onCodeUpdate)
socket.on('cursors-update', onCursorsUpdate)
socket.on('lang-update', onLangUpdate)

// Clean up socket listeners on unmount
onUnmounted(() => {
  socket.off('connect', onConnect)
  socket.off('session-state', onSessionState)
  socket.off('code-update', onCodeUpdate)
  socket.off('cursors-update', onCursorsUpdate)
  socket.off('lang-update', onLangUpdate)
})

// --- Watch for route param changes (fork navigates to new /s/:id) ---
watch(() => route.params.sessionId, (newSessionId, oldSessionId) => {
  if (newSessionId && newSessionId !== oldSessionId) {
    sessionId.value = newSessionId
    joinSession(newSessionId, peerId.value, username.value)
  }
})

// --- Editor event handlers ---

function handleEditorChange(newContent) {
  content.value = newContent

  const patch = generatePatch(newContent)
  if (patch) {
    version.value++
    emitCodeChange(patch, version.value)
  }

  autoDetectLanguage(newContent)
}

function handleEditorMounted({ editor, monaco }) {
  editorMountHandler(editor, monaco)
}

function handleCursorChange({ line, col }) {
  cursorLine.value = line
  cursorCol.value = col
  throttledCursorEmit(line, col)
}

// --- Toolbar handlers ---

function handleLanguageChange(lang) {
  setLanguage(lang, true)
  emitLanguageChange(lang)
}

function handleFork() {
  const newId = generateSessionId()
  forkContent = content.value
  forkLanguage = language.value
  router.push(`/s/${newId}`)
}

// If already connected, join immediately
if (socket.connected) {
  joinSession(sessionId.value, peerId.value, username.value)
}
</script>

<template>
  <div class="h-full flex flex-col bg-slate-50 dark:bg-slate-950">
    <!-- Session expiry warning -->
    <SessionExpiry :createdAt="createdAt" />

    <!-- Toolbar -->
    <Toolbar
      :language="language"
      :content="content"
      :username="username"
      :isEditingName="isEditingName"
      :editNameValue="editNameValue"
      @update:language="handleLanguageChange"
      @share="showShareModal = true"
      @fork="handleFork"
      @startEditName="handleStartEditName"
      @confirmName="handleConfirmName"
      @cancelName="handleCancelName"
      @update:editNameValue="(v) => editNameValue = v"
    />

    <!-- Editor -->
    <div class="flex-1 min-h-0">
      <Editor
        :modelValue="content"
        :language="language"
        :options="editorOptions"
        :isRemoteUpdate="isRemoteUpdate"
        @update:modelValue="(v) => content = v"
        @change="handleEditorChange"
        @mount="handleEditorMounted"
        @cursorChange="handleCursorChange"
      />
    </div>

    <!-- Status Bar -->
    <StatusBar
      :isConnected="isConnected"
      :peerCount="peerCount"
      :line="cursorLine"
      :col="cursorCol"
      :language="language"
      :sessionId="sessionId"
      :createdAt="createdAt"
    />

    <!-- Share Modal -->
    <ShareModal
      v-model="showShareModal"
      :url="sessionUrl"
    />
  </div>
</template>
