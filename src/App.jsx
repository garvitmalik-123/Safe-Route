import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Radio } from 'lucide-react'
import SearchPanel from './components/SearchPanel.jsx'
import RouteList from './components/RouteList.jsx'
import MapView from './components/MapView.jsx'
import MapLegend from './components/MapLegend.jsx'
import SOSButton from './components/SOSButton.jsx'
import AIAssistant from './components/AIAssistant.jsx'
import SecurityAlarm from './components/SecurityAlarm.jsx'
import SOSModal from './components/SOSModal.jsx'
import ReportModal from './components/ReportModal.jsx'
import Toasts from './components/Toasts.jsx'
import { NODES, EDGES, SEED_REPORTS, SEED_CONTACTS } from './data/mockData.js'
import { computeRoutes } from './utils/graph.js'
import { useLocalStorageState } from './hooks/useLocalStorageState.js'
import { relativeTime } from './utils/safety.js'
import { detectEmergingZones, zonesOnRoute } from './utils/riskPatterns.js'
import { positionAtProgress, deviationCheckpoint } from './utils/liveWalk.js'

const nodeById = Object.fromEntries(NODES.map((n) => [n.id, n]))
const baseConditions = Object.fromEntries(
  EDGES.map((e) => [e.id, { lighting: e.lighting, crowd: e.crowd, incidents: e.incidents }])
)

let toastSeq = 0

export default function App() {
  const [startId, setStartId] = useState('home')
  const [destId, setDestId] = useState('office')
  const [selectedRouteId, setSelectedRouteId] = useState(null)
  const [reports, setReports] = useLocalStorageState('saferoute_reports', SEED_REPORTS)
  const [contacts, setContacts] = useLocalStorageState('saferoute_contacts', SEED_CONTACTS)
  const [conditions, setConditions] = useLocalStorageState('saferoute_conditions', baseConditions)
  const [lastUpdated, setLastUpdated] = useState(Date.now())
  const [, forceTick] = useState(0)

  const [reportOpen, setReportOpen] = useState(false)
  const [reportPrefill, setReportPrefill] = useState(null)
  const [sosOpen, setSosOpen] = useState(false)
  const [toasts, setToasts] = useState([])
  // Personal security alarm — loud siren + screen alert, session-only (not persisted)
  const [alarmActive, setAlarmActive] = useState(false)

  // Guided-walk deviation prediction: simulates a live walker moving along
  // the chosen route and flags when their position drifts from the expected path.
  const [walkActive, setWalkActive] = useState(false)
  const [walkProgress, setWalkProgress] = useState(0)
  const [walkDeviated, setWalkDeviated] = useState(false)
  const walkDeviationFiredRef = useRef(false)

  const pushToast = useCallback((message, kind = 'info', ttl = 4200) => {
    const id = ++toastSeq
    setToasts((t) => [...t, { id, message, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ttl)
  }, [])

  // Merge base street structure with live (possibly jittered) conditions.
  const liveEdges = useMemo(
    () => EDGES.map((e) => ({ ...e, ...(conditions[e.id] || {}) })),
    [conditions]
  )

  const routes = useMemo(
    () => computeRoutes(startId, destId, reports, liveEdges),
    [startId, destId, reports, liveEdges]
  )

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) || routes[0] || null

  // Pattern recognition across community reports — surfaces clusters that
  // haven't yet hardened into the static "incidents" count on a street.
  const emergingZones = useMemo(() => detectEmergingZones(reports, liveEdges), [reports, liveEdges])
  const seenZonesRef = useRef(new Set())
  const zonesMountedRef = useRef(false)
  useEffect(() => {
    const currentIds = new Set(emergingZones.map((z) => z.edgeId))
    if (zonesMountedRef.current) {
      emergingZones.forEach((z) => {
        if (!seenZonesRef.current.has(z.edgeId)) {
          pushToast(`Pattern detected: emerging risk zone on ${z.street}`, 'warn')
        }
      })
    }
    zonesMountedRef.current = true
    seenZonesRef.current = currentIds
  }, [emergingZones, pushToast])

  useEffect(() => {
    if (routes.length > 0) setSelectedRouteId(routes[0].id)
    else setSelectedRouteId(null)
    setWalkActive(false)
    setWalkProgress(0)
    setWalkDeviated(false)
  }, [startId, destId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Guided-walk tick: predicts expected position along the route and flags
  // the one scripted deviation checkpoint as an "unusual deviation" event.
  useEffect(() => {
    if (!walkActive || !selectedRoute) return
    const checkpoint = deviationCheckpoint(selectedRoute)
    const interval = setInterval(() => {
      setWalkProgress((p) => {
        const next = Math.min(1, p + 0.045)
        if (checkpoint && !walkDeviationFiredRef.current && p < checkpoint.progress && next >= checkpoint.progress) {
          walkDeviationFiredRef.current = true
          setWalkDeviated(true)
          const street = selectedRoute.edges.find((e) => e.id === checkpoint.edgeId)?.street || 'the route'
          pushToast(`Deviation detected — off-path near ${street}. Rerouting…`, 'danger')
          setTimeout(() => {
            setWalkDeviated(false)
            pushToast('Back on the recommended path.', 'success')
          }, 2600)
        }
        if (next >= 1) {
          setWalkActive(false)
          pushToast("You've arrived safely — guided walk ended.", 'success')
        }
        return next
      })
    }, 650)
    return () => clearInterval(interval)
  }, [walkActive, selectedRoute, pushToast])

  function startWalk() {
    if (!selectedRoute) return
    walkDeviationFiredRef.current = false
    setWalkDeviated(false)
    setWalkProgress(0)
    setWalkActive(true)
    pushToast('Guided walk started — tracking your expected path.', 'info')
  }
  function stopWalk() {
    setWalkActive(false)
    setWalkProgress(0)
    setWalkDeviated(false)
  }

  // Real-time-looking risk simulation: gently jitter 1-2 streets' conditions
  // every ~22s, and occasionally simulate a nearby community report.
  useEffect(() => {
    const interval = setInterval(() => {
      setConditions((prev) => {
        const next = { ...prev }
        const sampleSize = 1 + Math.round(Math.random())
        for (let i = 0; i < sampleSize; i++) {
          const edge = EDGES[Math.floor(Math.random() * EDGES.length)]
          const cur = next[edge.id] || edge
          const jitter = () => Math.round((Math.random() - 0.5) * 12)
          next[edge.id] = {
            ...cur,
            lighting: Math.max(10, Math.min(98, cur.lighting + jitter())),
            crowd: Math.max(5, Math.min(95, cur.crowd + jitter())),
          }
        }
        return next
      })
      setLastUpdated(Date.now())

      if (Math.random() < 0.22) {
        const edge = EDGES[Math.floor(Math.random() * EDGES.length)]
        pushToast(`Live update: conditions changed near ${edge.street}`, 'info')
      }
    }, 22000)
    return () => clearInterval(interval)
  }, [pushToast, setConditions])

  // tick the "Xs ago" label every second
  useEffect(() => {
    const t = setInterval(() => forceTick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [])

  function handleSwap() {
    setStartId(destId)
    setDestId(startId)
  }

  function handleNodeClick(nodeId) {
    if (nodeId === startId || nodeId === destId) return
    setDestId(nodeId)
    pushToast(`Destination set to ${nodeById[nodeId].name}`, 'info')
  }

  function handleEdgeClick(edgeId, isReportPin) {
    setReportPrefill(edgeId)
    setReportOpen(true)
    if (isReportPin) pushToast('Opening report details for this street', 'info')
  }

  function handleSubmitReport(report) {
    setReports((r) => [report, ...r])
    setReportOpen(false)
    pushToast('Thanks — report added. Nearby route scores updated.', 'success')
  }

  function handleAddContact(contact) {
    setContacts((c) => [...c, contact])
  }
  function handleRemoveContact(id) {
    setContacts((c) => c.filter((x) => x.id !== id))
  }
  function handleToggleAlarm(next) {
    setAlarmActive(next)
    pushToast(next ? 'Security alarm activated — siren playing' : 'Alarm stopped', next ? 'danger' : 'info')
  }
  function handleSosSent() {
    try {
      const log = JSON.parse(window.localStorage.getItem('saferoute_sos_log') || '[]')
      log.unshift({ timestamp: Date.now(), location: nodeById[startId]?.name, contacts: contacts.length })
      window.localStorage.setItem('saferoute_sos_log', JSON.stringify(log.slice(0, 20)))
    } catch {
      /* noop */
    }
  }

  const startNode = nodeById[startId]
  const destNode = nodeById[destId]

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Radio size={18} color="#1a1206" strokeWidth={2.4} />
          </div>
          <div>
            <div className="brand-name">SafeRoute</div>
            <div className="brand-tag">walk home, watched over</div>
          </div>
        </div>
        <div className="live-pill">
          <span className="live-dot" />
          Live · updated {relativeTime(lastUpdated)}
        </div>
      </header>

      <div className="main-area">
        <div className="map-stage">
          <MapView
            startId={startId}
            destId={destId}
            routes={routes}
            selectedRouteId={selectedRouteId}
            reports={reports}
            edges={liveEdges}
            emergingZones={emergingZones}
            walkMarker={walkActive && selectedRoute ? { ...positionAtProgress(selectedRoute, walkProgress), deviated: walkDeviated } : null}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
          />
          <MapLegend />
          {routes.length === 0 && (
            <div className="map-hint glass">Search a destination to see safety-scored routes</div>
          )}
        </div>

        <div className="side-panel">
          <SearchPanel
            start={startNode}
            dest={destNode}
            onSetStart={(n) => setStartId(n.id)}
            onSetDest={(n) => setDestId(n.id)}
            onSwap={handleSwap}
            onFind={() => pushToast('Routes refreshed', 'success')}
            canFind={Boolean(startId && destId && startId !== destId)}
          />

          <RouteList
            routes={routes}
            selectedId={selectedRouteId}
            onSelect={setSelectedRouteId}
            reports={reports}
            onOpenReport={() => {
              setReportPrefill(routes.find((r) => r.id === selectedRouteId)?.edgeIds?.[0])
              setReportOpen(true)
            }}
          />
        </div>
      </div>

      <AIAssistant
        route={selectedRoute}
        routes={routes}
        reports={reports}
        emergingZones={zonesOnRoute(emergingZones, selectedRoute)}
        walkActive={walkActive}
        walkProgress={walkProgress}
        walkDeviated={walkDeviated}
        onStartWalk={startWalk}
        onStopWalk={stopWalk}
        onSelectRoute={setSelectedRouteId}
        onOpenSOS={() => setSosOpen(true)}
        onToggleAlarm={handleToggleAlarm}
        alarmActive={alarmActive}
      />
      <SecurityAlarm active={alarmActive} onToggle={handleToggleAlarm} onOpenSOS={() => setSosOpen(true)} />
      <SOSButton onClick={() => setSosOpen(true)} />
      <Toasts toasts={toasts} />

      {reportOpen && (
        <ReportModal
          initialEdgeId={reportPrefill}
          onClose={() => setReportOpen(false)}
          onSubmit={handleSubmitReport}
        />
      )}

      {sosOpen && (
        <SOSModal
          contacts={contacts}
          onAddContact={handleAddContact}
          onRemoveContact={handleRemoveContact}
          locationName={startNode?.name || 'your location'}
          onClose={() => setSosOpen(false)}
          onSent={handleSosSent}
        />
      )}
    </div>
  )
}
