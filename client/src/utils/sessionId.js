import { nanoid } from 'nanoid'

export function generateSessionId() {
  return nanoid(8)
}

export function getSessionUrl(sessionId) {
  return `${window.location.origin}/s/${sessionId}`
}
