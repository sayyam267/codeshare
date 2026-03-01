import { ref, nextTick, shallowRef } from 'vue'
import DiffMatchPatch from 'diff-match-patch'
import { detectLanguage } from '../utils/langDetect.js'

const dmp = new DiffMatchPatch()

export function useEditor() {
  const content = ref('')
  const language = ref('javascript')
  const previousContent = ref('')
  const version = ref(0)
  const isRemoteUpdate = ref(false)
  const manualLanguage = ref(false)
  const editorInstance = shallowRef(null)
  const monacoInstance = shallowRef(null)

  const editorOptions = {
    fontSize: 14,
    fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
    fontLigatures: true,
    minimap: { enabled: true },
    scrollBeyondLastLine: false,
    wordWrap: 'off',
    lineNumbers: 'on',
    renderWhitespace: 'selection',
    bracketPairColorization: { enabled: true },
    cursorBlinking: 'smooth',
    cursorSmoothCaretAnimation: 'on',
    smoothScrolling: true,
    padding: { top: 16 },
    automaticLayout: true,
  }

  function handleEditorMount(editor, monaco) {
    editorInstance.value = editor
    monacoInstance.value = monaco
  }

  function setContent(newContent) {
    content.value = newContent
    previousContent.value = newContent
  }

  function generatePatch(newContent) {
    const patches = dmp.patch_make(previousContent.value, newContent)
    const patchText = dmp.patch_toText(patches)
    previousContent.value = newContent
    return patchText
  }

  function applyRemotePatch(patchText) {
    try {
      const patches = dmp.patch_fromText(patchText)
      const [newContent, results] = dmp.patch_apply(patches, content.value)

      // Set flag BEFORE changing content — keeps it true through the entire
      // reactive update cycle including Monaco's onChange callback
      isRemoteUpdate.value = true
      content.value = newContent
      previousContent.value = newContent

      // Use setTimeout instead of nextTick to ensure the flag stays true
      // through Monaco's internal update cycle which can be async
      setTimeout(() => {
        isRemoteUpdate.value = false
      }, 50)

      return newContent
    } catch (err) {
      console.error('Error applying remote patch:', err)
      return content.value
    }
  }

  function hydrateFromServer(serverContent, serverLanguage, serverVersion) {
    isRemoteUpdate.value = true
    content.value = serverContent
    previousContent.value = serverContent
    language.value = serverLanguage
    version.value = serverVersion

    setTimeout(() => {
      isRemoteUpdate.value = false
    }, 50)
  }

  function setLanguage(lang, isManual = false) {
    language.value = lang
    if (isManual) {
      manualLanguage.value = true
    }
  }

  function autoDetectLanguage(code) {
    if (manualLanguage.value) return
    const detected = detectLanguage(code)
    if (detected !== language.value) {
      language.value = detected
    }
  }

  return {
    content,
    language,
    version,
    isRemoteUpdate,
    manualLanguage,
    editorInstance,
    monacoInstance,
    editorOptions,
    previousContent,
    handleEditorMount,
    setContent,
    generatePatch,
    applyRemotePatch,
    hydrateFromServer,
    setLanguage,
    autoDetectLanguage,
  }
}
