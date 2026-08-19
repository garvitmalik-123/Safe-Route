// Lightweight "AI" reasoning layer over the existing safety-scoring engine —
// turns raw edge/report data into human-readable insights and recommendations.

import { detectEmergingZones } from './riskPatterns.js'

const REPORT_WINDOW_MS = 1000 * 60 * 60 * 72

export function getDangerZoneCount(route, reports, now = Date.now()) {
  if (!route) return 0
  let count = 0
  route.edges.forEach((edge) => {
    const highIncidents = edge.incidents >= 3
    const highReport = reports.some(
      (r) => r.edgeId === edge.id && r.severity === 'high' && now - r.timestamp < REPORT_WINDOW_MS
    )
    if (highIncidents || highReport) count++
  })
  return count
}

export function getDimEdges(route) {
  if (!route) return []
  return route.edges.filter((e) => e.lighting < 45)
}

// 1-line reason shown under the "AI Recommended" badge.
export function getRecommendationReason(route, allRoutes) {
  if (!route) return ''
  const others = allRoutes.filter((r) => r.id !== route.id)
  if (others.length === 0) return 'Best safety score on this map right now'
  const nextBest = others.reduce((a, b) => (a.safetyScore > b.safetyScore ? a : b))
  const diff = Math.round(route.safetyScore - nextBest.safetyScore)
  if (diff >= 1) return `${diff} pts safer — better lit, busier streets`
  return 'Best-lit, most-traveled path available'
}

// Panel insights for the AI Safety Assistant.
export function buildAIInsights(route, allRoutes, reports) {
  if (!route) return []
  const insights = []

  const emerging = detectEmergingZones(reports, route.edges)
  if (emerging.length > 0) {
    insights.push({
      icon: 'pattern',
      text: `Pattern detected: ${emerging.length} emerging risk zone${emerging.length > 1 ? 's' : ''} on ${emerging[0].street}`,
    })
  }

  const dangerCount = getDangerZoneCount(route, reports)
  insights.push(
    dangerCount > 0
      ? { icon: 'alert', text: `${dangerCount} danger zone${dangerCount > 1 ? 's' : ''} detected on this route` }
      : { icon: 'shield', text: 'No active danger zones on this route' }
  )

  const fastest = allRoutes.reduce((a, b) => (a.distanceM < b.distanceM ? a : b), allRoutes[0])
  if (fastest && fastest.id !== route.id) {
    const diff = Math.round(route.safetyScore - fastest.safetyScore)
    if (diff > 0) insights.push({ icon: 'trend', text: `Safer by ${diff}% than the fastest route` })
  }

  const dim = getDimEdges(route)
  if (dim.length > 0) {
    insights.push({ icon: 'moon', text: `Avoid ${dim[0].street} after 9 PM — low lighting reported` })
  }

  const recentHigh = reports
    .filter((r) => route.edgeIds.includes(r.edgeId) && r.severity === 'high')
    .sort((a, b) => b.timestamp - a.timestamp)[0]
  if (recentHigh) {
    insights.push({ icon: 'flag', text: `Community flagged ${recentHigh.type.replace('_', ' ')} nearby` })
  }

  return insights
}
