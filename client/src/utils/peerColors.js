const PEER_COLORS = [
  '#F59E0B', // amber
  '#10B981', // emerald
  '#3B82F6', // blue
  '#EF4444', // red
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#14B8A6', // teal
  '#F97316', // orange
]

export function getPeerColor(peerId) {
  const hash = peerId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return PEER_COLORS[hash % PEER_COLORS.length]
}

export { PEER_COLORS }
