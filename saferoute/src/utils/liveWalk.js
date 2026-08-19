// Guided-walk simulation: predicts the walker's expected position along the
// chosen route and flags an unusual deviation, the way a real GPS-tracking
// safety layer would — without needing a live location feed for the demo.

import { NODES } from '../data/mockData.js'

const nodeById = Object.fromEntries(NODES.map((n) => [n.id, n]))

// Interpolated point + heading for a given progress (0-1) along route.nodeIds.
export function positionAtProgress(route, progress) {
  if (!route || route.nodeIds.length < 2) return null
  const segCount = route.nodeIds.length - 1
  const clamped = Math.max(0, Math.min(1, progress))
  const segFloat = clamped * segCount
  const segIndex = Math.min(segCount - 1, Math.floor(segFloat))
  const t = segFloat - segIndex
  const a = nodeById[route.nodeIds[segIndex]]
  const b = nodeById[route.nodeIds[segIndex + 1]]
  if (!a || !b) return null
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    edgeId: route.edgeIds[segIndex],
    street: route.edges[segIndex]?.street,
  }
}

// A single deterministic "surprise" checkpoint per route so the demo is
// repeatable rather than random noise on every render.
export function deviationCheckpoint(route) {
  if (!route || route.edges.length < 2) return null
  const idx = Math.floor(route.edges.length / 2)
  return { progress: (idx + 0.5) / route.edges.length, edgeId: route.edgeIds[idx] }
}
