import { REPORT_TYPES } from '../data/mockData.js'

const REPORT_ACTIVE_WINDOW_MS = 1000 * 60 * 60 * 72 // reports weigh in for 72 sim-hours

export function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n))
}

// Base score from static street conditions (0-100, higher = safer).
export function baseEdgeScore(edge) {
  const incidentPenalty = Math.min(60, edge.incidents * 12)
  return clamp(edge.lighting * 0.4 + edge.crowd * 0.35 + (100 - incidentPenalty) * 0.25)
}

// Live score = base score minus penalties from recent, unresolved community reports.
export function liveEdgeScore(edge, reports, now = Date.now()) {
  const base = baseEdgeScore(edge)
  const relevant = reports.filter(
    (r) => r.edgeId === edge.id && now - r.timestamp < REPORT_ACTIVE_WINDOW_MS
  )
  const penalty = relevant.reduce((sum, r) => {
    const w = REPORT_TYPES.find((t) => t.id === r.type)?.weight ?? 8
    const sevMult = r.severity === 'high' ? 1.3 : r.severity === 'low' ? 0.7 : 1
    return sum + w * sevMult
  }, 0)
  return clamp(base - penalty)
}

export function scoreColor(score) {
  if (score >= 70) return 'var(--mint)'
  if (score >= 45) return 'var(--amber)'
  return 'var(--coral)'
}

export function scoreLabel(score) {
  if (score >= 75) return 'Well-lit & safe'
  if (score >= 55) return 'Generally safe'
  if (score >= 40) return 'Use caution'
  return 'High caution'
}

// AI risk tier used for the compact LOW / MEDIUM / HIGH badge.
export function riskLevel(score) {
  if (score >= 70) return 'low'
  if (score >= 45) return 'medium'
  return 'high'
}

export const RISK_META = {
  low: { text: 'Low risk', color: 'var(--mint)' },
  medium: { text: 'Medium risk', color: 'var(--amber)' },
  high: { text: 'High risk', color: 'var(--coral)' },
}

export function relativeTime(ts, now = Date.now()) {
  const diff = Math.max(0, now - ts)
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}
