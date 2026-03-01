import DiffMatchPatch from 'diff-match-patch'
import {
  getOrCreate,
  getSession,
  addPeer,
  removePeer,
  updateContent,
  updateCursor,
  updatePeerUsername,
} from './sessions.js'

const dmp = new DiffMatchPatch()

export function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    let currentSessionId = null

    socket.on('join-session', ({ sessionId, peerId, username }) => {
      // Leave previous room if any
      if (currentSessionId) {
        socket.leave(currentSessionId)
        const remaining = removePeer(currentSessionId, socket.id)
        io.to(currentSessionId).emit('peer-count', { count: remaining })
        broadcastCursors(io, currentSessionId)
      }

      currentSessionId = sessionId
      socket.join(sessionId)

      // Get or create session
      const session = getOrCreate(sessionId)

      // Add this peer with username
      addPeer(sessionId, socket.id, peerId, username)

      // Send current session state to the joining client only
      socket.emit('session-state', {
        content: session.content,
        language: session.language,
        version: session.version,
      })

      // Broadcast updated peer count to entire room
      const peerCount = session.peers.size
      io.to(sessionId).emit('peer-count', { count: peerCount })

      // Broadcast cursors (with usernames) to all peers in the room
      broadcastCursors(io, sessionId)
    })

    socket.on('code-change', ({ patch, version }) => {
      if (!currentSessionId) return
      const session = getSession(currentSessionId)
      if (!session) return

      try {
        // Apply patch server-side (server is source of truth)
        const patches = dmp.patch_fromText(patch)
        const [newContent, results] = dmp.patch_apply(patches, session.content)

        // Update session
        const newVersion = session.version + 1
        updateContent(currentSessionId, newContent, newVersion)

        // Broadcast to room except sender
        socket.to(currentSessionId).emit('code-update', {
          patch,
          version: newVersion,
          fromPeerId: getPeerId(session, socket.id),
        })
      } catch (err) {
        console.error('Error applying patch:', err)
      }
    })

    socket.on('cursor-move', ({ line, col, peerId }) => {
      if (!currentSessionId) return
      updateCursor(currentSessionId, socket.id, { line, col })
      // Broadcast cursors to everyone except the sender
      broadcastCursorsExcept(io, socket, currentSessionId)
    })

    socket.on('name-change', ({ username }) => {
      if (!currentSessionId) return
      updatePeerUsername(currentSessionId, socket.id, username)
      // Broadcast updated cursors (with new username) to everyone
      broadcastCursors(io, currentSessionId)
    })

    socket.on('language-change', ({ language }) => {
      if (!currentSessionId) return
      const session = getSession(currentSessionId)
      if (!session) return
      session.language = language
      session.lastActivity = Date.now()
      socket.to(currentSessionId).emit('lang-update', { language })
    })

    socket.on('leave-session', () => {
      handleDisconnect()
    })

    socket.on('disconnect', () => {
      handleDisconnect()
    })

    function handleDisconnect() {
      if (!currentSessionId) return
      const sessionId = currentSessionId
      currentSessionId = null
      const remaining = removePeer(sessionId, socket.id)
      io.to(sessionId).emit('peer-count', { count: remaining })
      broadcastCursors(io, sessionId)
    }

    function getPeerId(session, socketId) {
      const peer = session.peers.get(socketId)
      return peer ? peer.peerId : 'unknown'
    }
  })
}

// Broadcast all cursors to everyone in the session
function broadcastCursors(io, sessionId) {
  const session = getSession(sessionId)
  if (!session) return

  const cursors = buildCursorList(session)
  io.to(sessionId).emit('cursors-update', { cursors })
}

// Broadcast cursors to everyone except the specified socket
function broadcastCursorsExcept(io, excludeSocket, sessionId) {
  const session = getSession(sessionId)
  if (!session) return

  const cursors = buildCursorList(session)
  excludeSocket.to(sessionId).emit('cursors-update', { cursors })
}

function buildCursorList(session) {
  const cursors = []
  for (const [sid, peer] of session.peers) {
    cursors.push({
      peerId: peer.peerId,
      username: peer.username,
      line: peer.cursor.line,
      col: peer.cursor.col,
      socketId: sid,
    })
  }
  return cursors
}
