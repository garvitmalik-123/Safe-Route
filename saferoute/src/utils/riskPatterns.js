// Pattern-recognition layer: looks across community reports (not just single
// edges) to surface emerging risk clusters before they show up as "incidents"
// in the static street data — the judgment a simple shortest-path app can't do.

const EMERGING_WINDOW_MS = 1000 * 60 * 60 * 12 // reports clustering within 12h
const HOT_WINDOW_MS = 1000 * 60 * 60 * 3 // a single high-severity report this fresh is enough on its own

export function detectEmergingZones(reports, edges, now = Date.now()) {
  const byEdge = {}
  reports.forEach((r) => {
    const age = now - r.timestamp
    if (age > EMERGING_WINDOW_MS) return
    if (!byEdge[r.edgeId]) byEdge[r.edgeId] = []
    byEdge[r.edgeId].push(r)
  })

  const zones = []
  Object.entries(byEdge).forEach(([edgeId, list]) => {
    const edge = edges.find((e) => e.id === edgeId)
    if (!edge) return
    const hasFreshHigh = list.some((r) => r.severity === 'high' && now - r.timestamp < HOT_WINDOW_MS)
    const clustered = list.length >= 2
    if (!hasFreshHigh && !clustered) return
    zones.push({
      edgeId,
      street: edge.street,
      count: list.length,
      severity: list.some((r) => r.severity === 'high') ? 'high' : 'medium',
      latest: Math.max(...list.map((r) => r.timestamp)),
    })
  })

  return zones.sort((a, b) => b.latest - a.latest)
}

export function zonesOnRoute(zones, route) {
  if (!route) return []
  const set = new Set(route.edgeIds)
  return zones.filter((z) => set.has(z.edgeId))
}
