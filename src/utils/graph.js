import { NODES, EDGES } from '../data/mockData.js'
import { liveEdgeScore } from './safety.js'

const nodeById = Object.fromEntries(NODES.map((n) => [n.id, n]))

const WALK_SPEED_MPS = 1.35 // brisk night-walking pace
const PX_TO_METERS = 1.15

function edgeLengthPx(edge) {
  const a = nodeById[edge.a]
  const b = nodeById[edge.b]
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function buildAdjacency(edges) {
  const adjacency = {}
  NODES.forEach((n) => (adjacency[n.id] = []))
  edges.forEach((e) => {
    adjacency[e.a].push({ edge: e, next: e.b })
    adjacency[e.b].push({ edge: e, next: e.a })
  })
  return adjacency
}

// Enumerate simple paths between start and end, depth-limited so the search
// stays fast on this small mock graph (swap for a real directions API later).
function enumeratePaths(startId, endId, edges, maxDepth = 6, maxResults = 60) {
  const adjacency = buildAdjacency(edges)
  const results = []
  const visited = new Set([startId])
  const path = []

  function dfs(current) {
    if (results.length >= maxResults) return
    if (current === endId && path.length > 0) {
      results.push([...path])
      return
    }
    if (path.length >= maxDepth) return
    for (const { edge, next } of adjacency[current]) {
      if (visited.has(next)) continue
      visited.add(next)
      path.push(edge)
      dfs(next)
      path.pop()
      visited.delete(next)
    }
  }
  dfs(startId)
  return results
}

function summarizePath(edgeList, reports) {
  const lengthPx = edgeList.reduce((s, e) => s + edgeLengthPx(e), 0)
  const distanceM = lengthPx * PX_TO_METERS
  const etaMin = Math.max(1, Math.round(distanceM / WALK_SPEED_MPS / 60))

  let weightedScore = 0
  edgeList.forEach((e) => {
    weightedScore += liveEdgeScore(e, reports) * edgeLengthPx(e)
  })
  const safetyScore = Math.round(weightedScore / lengthPx)

  const nodeIds = [edgeList[0].a]
  edgeList.forEach((e, i) => {
    const prev = nodeIds[nodeIds.length - 1]
    nodeIds.push(e.a === prev ? e.b : e.a)
  })

  return {
    edges: edgeList,
    edgeIds: edgeList.map((e) => e.id),
    nodeIds,
    distanceM,
    distanceKm: distanceM / 1000,
    etaMin,
    safetyScore,
  }
}

function pathKey(edgeList) {
  return edgeList.map((e) => e.id).sort().join('|')
}

const PALETTE = {
  safest: 'var(--mint)',
  balanced: 'var(--violet-soft)',
  fastest: 'var(--amber)',
}

export function computeRoutes(startId, endId, reports = [], edges = EDGES) {
  if (!startId || !endId || startId === endId) return []
  const raw = enumeratePaths(startId, endId, edges)
  if (raw.length === 0) return []

  const summaries = raw.map((p) => summarizePath(p, reports))
  const seen = new Set()
  const unique = []
  for (const s of summaries) {
    const k = pathKey(s.edges)
    if (!seen.has(k)) {
      seen.add(k)
      unique.push(s)
    }
  }

  const bySafety = [...unique].sort((a, b) => b.safetyScore - a.safetyScore)
  const byDistance = [...unique].sort((a, b) => a.distanceM - b.distanceM)

  const chosen = new Map() // key -> { summary, label }
  const safest = bySafety[0]
  chosen.set(pathKey(safest.edges), { summary: safest, label: 'Safest Route', tag: 'safest' })

  const fastest = byDistance[0]
  const fastestKey = pathKey(fastest.edges)
  if (!chosen.has(fastestKey)) {
    chosen.set(fastestKey, { summary: fastest, label: 'Fastest Route', tag: 'fastest' })
  }

  if (chosen.size < 3 && unique.length > chosen.size) {
    const minDist = byDistance[0].distanceM
    const maxDist = byDistance[byDistance.length - 1].distanceM || minDist + 1
    const balanced = [...unique]
      .filter((s) => !chosen.has(pathKey(s.edges)))
      .map((s) => {
        const normDist = 1 - (s.distanceM - minDist) / (maxDist - minDist || 1)
        const composite = s.safetyScore * 0.6 + normDist * 100 * 0.4
        return { s, composite }
      })
      .sort((a, b) => b.composite - a.composite)[0]
    if (balanced) {
      chosen.set(pathKey(balanced.s.edges), { summary: balanced.s, label: 'Balanced Route', tag: 'balanced' })
    }
  }

  const list = Array.from(chosen.values())
    .sort((a, b) => b.summary.safetyScore - a.summary.safetyScore)
    .map((c, i) => ({
      id: `route-${pathKey(c.summary.edges)}`,
      label: c.label,
      tag: c.tag,
      color: PALETTE[c.tag] || 'var(--violet-soft)',
      ...c.summary,
      isRecommended: c.tag === 'safest',
    }))

  return list
}

export function getEdgeRiskFactors(route, reports) {
  const factors = []
  route.edges.forEach((edge) => {
    if (edge.lighting < 50) {
      factors.push({
        kind: 'warn',
        label: `Dim lighting on ${edge.street}`,
        detail: `${edge.lighting}/100 lighting score`,
      })
    }
    if (edge.crowd < 35) {
      factors.push({
        kind: 'warn',
        label: `Low foot traffic on ${edge.street}`,
        detail: `${edge.crowd}/100 crowd density`,
      })
    }
    if (edge.incidents >= 3) {
      factors.push({
        kind: 'danger',
        label: `${edge.incidents} past incidents on ${edge.street}`,
        detail: 'Reported in the last 30 days',
      })
    }
    reports
      .filter((r) => r.edgeId === edge.id)
      .forEach((r) => {
        factors.push({
          kind: r.severity === 'high' ? 'danger' : 'warn',
          label: `Community report: ${r.type.replace('_', ' ')} on ${edge.street}`,
          detail: r.note,
          isReport: true,
          timestamp: r.timestamp,
        })
      })
  })
  return factors
}

export { nodeById }
