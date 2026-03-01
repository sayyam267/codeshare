# CodeShare V1 — AI Agent Implementation Prompt

> **For:** Claude Opus 4.6 (Agentic Build Mode)  
> **Goal:** Build a production-grade, real-time code sharing web app from scratch  
> **Output:** Fully working, deployable codebase

---

## What You Are Building

**CodeShare** — a zero-friction, real-time code collaboration platform for developers.

**Core user flow:**
1. User opens `codeshare.io` (or `localhost:5173` in dev)
2. App **automatically generates a unique session URL** (e.g. `/s/xK3mP9qR`) — no clicks needed
3. Browser URL updates to the session URL without a page reload
4. User writes code in a Monaco Editor
5. User copies the link and shares it with anyone
6. The recipient opens the link — they instantly see the same code, **live**, with real-time sync
7. Both users see each other's **cursor positions** with color-coded labels
8. No login. No sign-up. Just open and share.

---

## Tech Stack (strict — do not deviate)

| Layer | Technology | Version |
|---|---|---|
| Frontend Framework | **Vue 3** (Composition API + `<script setup>`) | latest |
| Build Tool | **Vite** | latest |
| Styling | **Tailwind CSS v4** | latest |
| Editor | **Monaco Editor** via `@guolao/vue-monaco-editor` | latest |
| Realtime (client) | **Socket.io-client** | latest |
| Utilities | **VueUse** (`useClipboard`, `useLocalStorage`, `useEventListener`, `useTitle`, `useDark`, `useToggle`, `useTimeAgo`) | latest |
| Code Sync | **diff-match-patch** | latest |
| Session IDs | **nanoid** | latest |
| Backend | **Node.js + Express** | LTS |
| WebSockets | **Socket.io** | latest |
| In-memory store | Native JS `Map` | — |
| Package Manager | **pnpm** | latest |

**Do NOT use:** React, Next.js, Nuxt (keep it simple Vite+Vue), any database, any auth library, Redux/Pinia (local state only for V1).

---

## Project Structure

```
codeshare/
├── client/                          # Vue 3 + Vite frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── package.json
│   └── src/
│       ├── main.js
│       ├── App.vue                  # Root: router outlet + global layout
│       ├── router/
│       │   └── index.js             # Vue Router: / and /s/:sessionId
│       ├── composables/
│       │   ├── useSession.js        # Session ID generation + URL management
│       │   ├── useSocket.js         # Socket.io connection + event handling
│       │   ├── useEditor.js         # Monaco state: content, language, theme
│       │   └── usePeers.js          # Peer cursor positions + colors
│       ├── components/
│       │   ├── Editor.vue           # Monaco editor wrapper
│       │   ├── Toolbar.vue          # Top bar: logo, language selector, theme toggle, share btn
│       │   ├── StatusBar.vue        # Bottom bar: line/col, language, peer count, connection status
│       │   ├── ShareModal.vue       # Copy link modal with animation
│       │   ├── PeerCursors.vue      # Overlay for peer cursor labels
│       │   └── SessionExpiry.vue    # Warning banner when session nears expiry
│       ├── utils/
│       │   ├── sessionId.js         # nanoid wrapper, URL helpers
│       │   ├── langDetect.js        # Heuristic language detection from content
│       │   └── peerColors.js        # Deterministic color assignment per peer
│       └── views/
│           ├── HomeView.vue         # Redirects to /s/:newId on load
│           └── SessionView.vue      # Main editor view
│
├── server/                          # Node.js backend
│   ├── package.json
│   ├── index.js                     # Express + Socket.io bootstrap
│   ├── sessions.js                  # In-memory session store + cleanup
│   └── socket.js                    # All Socket.io event handlers
│
└── README.md
```

---

## Detailed Implementation Spec

### 1. Session Management (`client/src/composables/useSession.js`)

```js
// Behavior:
// - On HomeView mount: generate a new session ID with nanoid(8), push to router /s/:id
// - On SessionView mount: read :sessionId from route params
// - Expose: sessionId (ref), sessionUrl (computed: window.location.href), isOwner (ref)
// - Use VueUse's useTitle() to set document title to `CodeShare — ${sessionId}`
```

- Use `nanoid(8)` — 8 character IDs, URL-safe alphabet
- Session URL format: `/s/xK3mP9qR`
- `isOwner` = true if this client created the session (first to join)

---

### 2. Socket.io Client (`client/src/composables/useSocket.js`)

```js
// Behavior:
// - Connect to backend on composable init
// - Auto-reconnect with exponential backoff (Socket.io handles this by default)
// - Expose: socket (ref), isConnected (ref), peerCount (ref)
// - Emit `join-session` with sessionId on connect/reconnect
// - Handle incoming events and emit callbacks via a simple event emitter pattern
// - Use VueUse's useEventListener for window beforeunload → emit `leave-session`
```

**Socket Events (client-side):**

| Emit | Payload | When |
|---|---|---|
| `join-session` | `{ sessionId }` | On connect and reconnect |
| `code-change` | `{ patch, version }` | On every editor content change |
| `cursor-move` | `{ sessionId, line, col, peerId }` | On cursor position change (throttled 50ms) |
| `language-change` | `{ sessionId, language }` | When language selector changes |
| `leave-session` | `{ sessionId }` | On window unload |

| Listen | Payload | Action |
|---|---|---|
| `session-state` | `{ content, language, version }` | Hydrate editor with existing content |
| `code-update` | `{ patch, version, fromPeerId }` | Apply patch to editor content |
| `cursors-update` | `{ cursors: [{ peerId, line, col, color }] }` | Update peer cursor display |
| `peer-count` | `{ count }` | Update status bar peer count |
| `lang-update` | `{ language }` | Sync language selector |

---

### 3. Code Sync Logic (`client/src/composables/useEditor.js`)

Use **diff-match-patch** for generating and applying patches:

```js
import DiffMatchPatch from 'diff-match-patch'
const dmp = new DiffMatchPatch()

// On editor change:
// 1. Generate patch: dmp.patch_make(previousContent, newContent)
// 2. Convert to text: dmp.patch_toText(patches)
// 3. Emit to server with incrementing version number

// On receiving code-update:
// 1. Convert from text: dmp.patch_fromText(patchText)
// 2. Apply: const [newContent, results] = dmp.patch_apply(patches, currentContent)
// 3. Update editor content without triggering another emit (use a flag: isRemoteUpdate)
```

**Critical:** Use an `isRemoteUpdate` boolean flag. When applying a remote patch, set `isRemoteUpdate = true` before updating the editor model, then set it back to `false` in `nextTick`. In the editor's `onChange` handler, skip emitting if `isRemoteUpdate` is true. This prevents echo loops.

---

### 4. Monaco Editor Component (`client/src/components/Editor.vue`)

Use `@guolao/vue-monaco-editor`:

```vue
<template>
  <VueMonacoEditor
    v-model:value="content"
    :language="language"
    :theme="isDark ? 'vs-dark' : 'vs'"
    :options="editorOptions"
    @change="handleChange"
    @mount="handleMount"
  />
</template>
```

**Editor options object:**
```js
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
  automaticLayout: true,  // critical for responsive resizing
}
```

On editor mount (`handleMount`):
- Store the editor instance in a ref
- Register cursor position change listener → emit `cursor-move` (throttle with VueUse's `useThrottleFn` at 50ms)
- Store the monaco instance for later use

---

### 5. Language Detection (`client/src/utils/langDetect.js`)

Implement a simple heuristic detector. Check the first 500 characters of content:

```js
export function detectLanguage(code) {
  if (!code || code.length < 10) return 'plaintext'
  if (code.includes('<?php')) return 'php'
  if (code.match(/^import\s+React|from\s+'react'/m)) return 'javascript'
  if (code.match(/^\s*<template>|<script setup/m)) return 'vue'
  if (code.match(/^(import|export)\s+/m) && code.includes(': ')) return 'typescript'
  if (code.match(/^(import|export|const|let|var|function|class)\s/m)) return 'javascript'
  if (code.match(/^def |^class |^import |^from .* import/m)) return 'python'
  if (code.match(/^(public|private|class|import java)/m)) return 'java'
  if (code.match(/^(fn |use |mod |pub |let mut)/m)) return 'rust'
  if (code.match(/^(func |package |import \()/m)) return 'go'
  if (code.match(/^\s*<[a-zA-Z].*>/m) && code.includes('</')) return 'html'
  if (code.match(/^[a-z-]+\s*{|^\.[a-z]|^#[a-z]/m)) return 'css'
  if (code.match(/^\s*\{[\s\S]*\}/m) && code.includes('"')) return 'json'
  return 'plaintext'
}
```

Auto-detect on content change, but only if the user hasn't manually selected a language.

---

### 6. Toolbar Component (`client/src/components/Toolbar.vue`)

Elements (left to right):
1. **Logo** — `⚡ CodeShare` in monospace, clicking goes to `/` (creates new session)
2. **Language Selector** — `<select>` styled with Tailwind, 30+ Monaco-supported languages. When changed, emit `language-change` to server.
3. **Theme Toggle** — Use VueUse `useDark()` + `useToggle()`. Icon: sun/moon SVG. Persists to localStorage automatically.
4. **Fork Button** — Copies current content to a brand new session ID, redirects there. Label: `⑂ Fork`
5. **Share Button** — Opens `ShareModal.vue`. Prominent, colored button.

**Language list** (include at minimum):
`javascript, typescript, python, java, c, cpp, csharp, go, rust, swift, kotlin, ruby, php, html, css, scss, json, yaml, markdown, sql, shell, dockerfile, xml, vue, react (jsx), graphql, plaintext`

---

### 7. Share Modal (`client/src/components/ShareModal.vue`)

- Triggered by Share button, uses `<Teleport to="body">` + backdrop
- Shows the full session URL in a readonly input
- **Copy button** — use VueUse `useClipboard()`. On copy: button text changes to `✓ Copied!` for 2 seconds (use VueUse `useTimeoutFn`)
- Close on backdrop click or Escape key (use VueUse `onKeyStroke`)
- Smooth enter/leave animation with Vue `<Transition>`

---

### 8. Status Bar (`client/src/components/StatusBar.vue`)

Fixed to bottom of screen. Shows (left to right):
- **Connection status dot** — green (connected) / yellow (reconnecting) / red (disconnected). Use a computed based on socket state.
- **Peer count** — `👥 2 connected`
- **Cursor position** — `Ln 12, Col 4` — update on cursor move
- **Language** — current language (clickable, focuses language selector in toolbar)
- **Session ID** — last 6 chars of session ID with copy icon
- **Expiry** — `Session expires in 23h` (use VueUse `useTimeAgo`)

---

### 9. Peer Cursor Display (`client/src/components/PeerCursors.vue` + `client/src/utils/peerColors.js`)

```js
// peerColors.js
// Assign a deterministic color to each peerId using a palette
const PEER_COLORS = [
  '#F59E0B', '#10B981', '#3B82F6', '#EF4444',
  '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'
]
export function getPeerColor(peerId) {
  // Hash peerId to consistently pick same color
  const hash = peerId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return PEER_COLORS[hash % PEER_COLORS.length]
}
```

Use Monaco's `editor.createDecorationsCollection()` to render cursor decorations. For each peer cursor:
- A colored vertical bar at their cursor position
- A small label badge above the cursor with their peer ID (first 4 chars) + their color

---

### 10. Backend — Session Store (`server/sessions.js`)

```js
// Data structure per session:
{
  content: '',          // Current full content string
  language: 'javascript',
  version: 0,           // Increments on every change
  peers: new Map(),     // socketId → { peerId, cursor: { line, col } }
  createdAt: Date.now(),
  lastActivity: Date.now(),
}

// Cleanup job: run every 5 minutes
// Delete sessions where lastActivity > 24 hours ago
setInterval(cleanupSessions, 5 * 60 * 1000)
```

Expose: `getSession(id)`, `createSession(id)`, `getOrCreate(id)`, `updateContent(id, content, version)`, `updateCursor(id, socketId, cursor)`, `addPeer(id, socketId, peerId)`, `removePeer(id, socketId)`, `deleteSession(id)`

---

### 11. Backend — Socket Handlers (`server/socket.js`)

```js
io.on('connection', (socket) => {
  let currentSessionId = null

  socket.on('join-session', ({ sessionId }) => {
    // 1. Leave previous room if any
    // 2. Join new room: socket.join(sessionId)
    // 3. getOrCreate session
    // 4. Add peer to session
    // 5. Emit 'session-state' to this socket only
    // 6. Broadcast 'peer-count' to room
  })

  socket.on('code-change', ({ patch, version }) => {
    // 1. Get session
    // 2. Apply patch server-side using diff-match-patch (source of truth)
    // 3. Update session content + version + lastActivity
    // 4. Broadcast 'code-update' to room EXCEPT sender
  })

  socket.on('cursor-move', ({ line, col, peerId }) => {
    // 1. Update peer cursor in session
    // 2. Broadcast 'cursors-update' (all cursors in session) to room except sender
  })

  socket.on('language-change', ({ language }) => {
    // 1. Update session language
    // 2. Broadcast 'lang-update' to room except sender
  })

  socket.on('disconnect', () => {
    // 1. Remove peer from session
    // 2. Broadcast updated 'peer-count' to room
    // 3. If 0 peers remain, start a 1-hour grace timer then delete session
  })
})
```

---

### 12. Backend — Express Setup (`server/index.js`)

```js
// - Express app serving static files from ../client/dist in production
// - CORS: allow all origins in dev, restrict in production
// - Socket.io attached to HTTP server
// - Single route: GET /api/health → { status: 'ok', sessions: count }
// - Rate limiting: use express-rate-limit, max 60 requests/min per IP
// - In dev: Vite runs separately on :5173, server on :3000
// - In prod: server serves built client from /dist
```

---

## UI Design Guidelines

**Color Palette (dark mode — default):**
```
Background:     #0F172A  (slate-950)
Surface:        #1E293B  (slate-800)
Border:         #334155  (slate-700)
Text primary:   #F1F5F9  (slate-100)
Text secondary: #94A3B8  (slate-400)
Accent:         #3B82F6  (blue-500)
Success:        #10B981  (emerald-500)
Warning:        #F59E0B  (amber-500)
Error:          #EF4444  (red-500)
```

**Light mode:** Use Tailwind's `dark:` variants throughout. `useDark()` from VueUse handles the `dark` class on `<html>`.

**Typography:**
- UI font: system-ui / Inter
- Code font: JetBrains Mono (load from Google Fonts or Bunny Fonts)

**Layout:**
```
┌─────────────────────── Toolbar (48px) ─────────────────────────┐
│                                                                  │
│                    Monaco Editor (flex-1)                        │
│                                                                  │
└─────────────────────── StatusBar (28px) ───────────────────────┘
```
- Full viewport height (`h-screen`), no scroll on the outer shell
- Editor fills remaining space with `flex-1`

---

## Environment Configuration

**`client/.env.development`:**
```
VITE_SOCKET_URL=http://localhost:3000
```

**`client/.env.production`:**
```
VITE_SOCKET_URL=
```
(empty = same origin)

**`server/.env`:**
```
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
SESSION_TTL_MS=86400000
```

---

## Package.json Files

**`client/package.json`:**
```json
{
  "name": "codeshare-client",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@guolao/vue-monaco-editor": "latest",
    "diff-match-patch": "latest",
    "nanoid": "latest",
    "socket.io-client": "latest",
    "vue": "latest",
    "vue-router": "latest",
    "@vueuse/core": "latest"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "latest",
    "tailwindcss": "latest",
    "@tailwindcss/vite": "latest",
    "autoprefixer": "latest"
  }
}
```

**`server/package.json`:**
```json
{
  "name": "codeshare-server",
  "type": "module",
  "scripts": {
    "dev": "node --watch index.js",
    "start": "node index.js"
  },
  "dependencies": {
    "cors": "latest",
    "diff-match-patch": "latest",
    "express": "latest",
    "express-rate-limit": "latest",
    "socket.io": "latest"
  }
}
```

---

## Vue Router Configuration

```js
// Two routes only:
// / → HomeView (immediately generates ID and redirects to /s/:id)
// /s/:sessionId → SessionView (main editor)

// HomeView.vue logic:
// onMounted(() => {
//   const id = nanoid(8)
//   router.replace(`/s/${id}`)
// })
```

Use `createWebHistory()` — clean URLs, no hash mode.

---

## Vite Config

```js
// client/vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true,        // critical for WebSocket proxying in dev
        changeOrigin: true,
      }
    }
  }
})
```

The WebSocket proxy means the client only needs to connect to `window.location.origin` in dev — no CORS issues.

---

## Critical Implementation Notes

1. **Echo prevention:** Always use the `isRemoteUpdate` flag pattern when applying remote patches to Monaco. Without this, you'll get infinite update loops.

2. **Monaco + Vite:** Monaco editor has a known issue with Vite's worker handling. `@guolao/vue-monaco-editor` handles this with a CDN loader by default. Use the CDN approach for simplicity in V1 — no extra webpack config needed.

3. **Socket reconnection:** On reconnect, always re-emit `join-session` and re-request `session-state`. Use socket.io's built-in `socket.on('connect')` (not `connection`) which fires on both initial connect AND reconnect.

4. **Version conflicts:** The server is the source of truth for content. If a client's local version is behind the server version on reconnect, the client should accept the server's full `session-state` and discard local changes.

5. **Monaco language IDs:** Monaco uses specific language IDs. Use these exactly: `javascript`, `typescript`, `python`, `java`, `c`, `cpp`, `csharp`, `go`, `rust`, `swift`, `kotlin`, `ruby`, `php`, `html`, `css`, `scss`, `json`, `yaml`, `markdown`, `sql`, `shell`, `dockerfile`, `xml`, `graphql`, `plaintext`.

6. **Tailwind v4:** Uses a CSS-first config. In `main.css`, use `@import "tailwindcss"` instead of the v3 directives. No `tailwind.config.js` needed unless customizing — use CSS variables instead.

7. **pnpm workspaces:** Set up a root `pnpm-workspace.yaml` to manage both packages:
   ```yaml
   packages:
     - 'client'
     - 'server'
   ```

8. **Auto-layout:** Monaco's `automaticLayout: true` option is essential. Without it, the editor won't resize when the window changes size.

9. **nanoid in Vue:** Import as `import { nanoid } from 'nanoid'` — it's ESM native, works with Vite out of the box.

10. **VueUse `useClipboard`:** Requires `navigator.clipboard` — only works on HTTPS or localhost. In the ShareModal, fall back to `document.execCommand('copy')` for HTTP contexts.

---

## What Done Looks Like (Acceptance Criteria)

- [ ] Opening `localhost:5173` immediately redirects to a unique `/s/xxxxxxxx` URL
- [ ] Monaco Editor loads with dark theme, JavaScript syntax highlighting, full VS Code keybindings
- [ ] Opening the same URL in a second browser tab shows the same content in real-time
- [ ] Typing in one tab is reflected in the other tab within 100ms
- [ ] Both tabs show the other user's cursor position with a color-coded label
- [ ] Language selector changes syntax highlighting for all connected peers
- [ ] Theme toggle switches between dark and light mode, persisted in localStorage
- [ ] Share button opens modal with copyable URL, copy works with one click
- [ ] Fork button creates a new session with the current code
- [ ] Status bar shows correct line/col, peer count, and connection status
- [ ] Disconnecting and reconnecting restores editor state from server
- [ ] Sessions with no activity for 24h are cleaned up server-side
- [ ] App works in Chrome, Firefox, and Safari (latest)
- [ ] No console errors in a clean session

---

## Start Here

```bash
# 1. Create root workspace
mkdir codeshare && cd codeshare
pnpm init
echo "packages:\n  - 'client'\n  - 'server'" > pnpm-workspace.yaml

# 2. Scaffold client
mkdir client && cd client
# ... set up Vite + Vue

# 3. Scaffold server
mkdir ../server && cd ../server
# ... set up Express + Socket.io

# 4. Install all dependencies from root
cd .. && pnpm install

# 5. Run both in parallel
# terminal 1: cd server && pnpm dev
# terminal 2: cd client && pnpm dev
```

Build in this order:
1. Server (`index.js` → `sessions.js` → `socket.js`)
2. Client router + HomeView redirect
3. `useSocket.js` composable
4. `useEditor.js` composable
5. `Editor.vue` with Monaco
6. `Toolbar.vue` + `StatusBar.vue`
7. `ShareModal.vue`
8. `PeerCursors.vue`
9. Wire everything together in `SessionView.vue`
10. End-to-end test with two browser tabs