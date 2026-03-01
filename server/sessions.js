// In-memory session store with TTL-based cleanup

const sessions = new Map()
const SESSION_TTL_MS = parseInt(process.env.SESSION_TTL_MS || '86400000', 10) // 24h default
const graceTimers = new Map()

function createSession(id) {
  const session = {
    content: '',
    language: 'javascript',
    version: 0,
    peers: new Map(), // socketId → { peerId, username, cursor: { line, col } }
    createdAt: Date.now(),
    lastActivity: Date.now(),
  }
  sessions.set(id, session)
  // Cancel any pending grace timer for this session
  if (graceTimers.has(id)) {
    clearTimeout(graceTimers.get(id))
    graceTimers.delete(id)
  }
  return session
}

function getSession(id) {
  return sessions.get(id) || null
}

function getOrCreate(id) {
  return getSession(id) || createSession(id)
}

function updateContent(id, content, version) {
  const session = getSession(id)
  if (!session) return null
  session.content = content
  session.version = version
  session.lastActivity = Date.now()
  return session
}

function updateCursor(id, socketId, cursor) {
  const session = getSession(id)
  if (!session) return
  const peer = session.peers.get(socketId)
  if (peer) {
    peer.cursor = cursor
  }
}

function updatePeerUsername(id, socketId, username) {
  const session = getSession(id)
  if (!session) return
  const peer = session.peers.get(socketId)
  if (peer) {
    peer.username = username
  }
}

function addPeer(id, socketId, peerId, username) {
  const session = getSession(id)
  if (!session) return
  session.peers.set(socketId, {
    peerId,
    username: username || peerId.slice(0, 4),
    cursor: { line: 1, col: 1 },
  })
  session.lastActivity = Date.now()
  // Cancel grace timer if someone joins
  if (graceTimers.has(id)) {
    clearTimeout(graceTimers.get(id))
    graceTimers.delete(id)
  }
}

function removePeer(id, socketId) {
  const session = getSession(id)
  if (!session) return 0
  session.peers.delete(socketId)
  const remaining = session.peers.size
  // If no peers remain, start a 1-hour grace timer
  if (remaining === 0) {
    const timer = setTimeout(() => {
      deleteSession(id)
      graceTimers.delete(id)
    }, 60 * 60 * 1000) // 1 hour
    graceTimers.set(id, timer)
  }
  return remaining
}

function deleteSession(id) {
  sessions.delete(id)
  if (graceTimers.has(id)) {
    clearTimeout(graceTimers.get(id))
    graceTimers.delete(id)
  }
}

function getSessionCount() {
  return sessions.size
}

// Cleanup sessions older than TTL — runs every 5 minutes
function cleanupSessions() {
  const now = Date.now()
  for (const [id, session] of sessions) {
    if (now - session.lastActivity > SESSION_TTL_MS) {
      deleteSession(id)
    }
  }
}

setInterval(cleanupSessions, 5 * 60 * 1000)

export {
  createSession,
  getSession,
  getOrCreate,
  updateContent,
  updateCursor,
  updatePeerUsername,
  addPeer,
  removePeer,
  deleteSession,
  getSessionCount,
}
