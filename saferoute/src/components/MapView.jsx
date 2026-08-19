import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Polyline, Circle, Marker, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { NODES, EDGES, toLatLng } from '../data/mockData.js'
import { liveEdgeScore, scoreColor } from '../utils/safety.js'

const nodeById = Object.fromEntries(NODES.map((n) => [n.id, n]))

// CARTO dark-matter basemap — real streets/buildings, night-navigation tone
// that matches the app's dark glass theme instead of a stock white map.
const TILE_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>'

const DEFAULT_CENTER = toLatLng(480, 340)

function edgeLatLngs(edge) {
  return [nodeById[edge.a].latLng, nodeById[edge.b].latLng]
}
function edgeMidpoint(edge) {
  const [[la, lo], [lb, lob]] = edgeLatLngs(edge)
  return [(la + lb) / 2, (lo + lob) / 2]
}
function routeLatLngs(route) {
  return route.nodeIds.map((id) => nodeById[id].latLng)
}

function divIcon(html, size, anchor) {
  return L.divIcon({ html, className: 'lf-icon', iconSize: size, iconAnchor: anchor || [size[0] / 2, size[1] / 2] })
}

function nodeIcon(node, isStart, isDest) {
  const isJunction = node.category === 'Junction'
  if (isStart) {
    return divIcon(
      `<div class="map-pin map-pin-start"><span class="map-pin-ring"></span><span class="map-pin-dot"></span></div>`,
      [30, 30]
    )
  }
  if (isDest) {
    return divIcon(
      `<div class="map-pin map-pin-dest"><span class="map-pin-dot"></span><span class="map-pin-spike"></span></div>`,
      [26, 34],
      [13, 32]
    )
  }
  if (isJunction) {
    return divIcon(`<div class="map-pin map-pin-junction"></div>`, [8, 8])
  }
  return divIcon(`<div class="map-pin map-pin-poi"></div>`, [12, 12])
}

function walkIcon(deviated) {
  return divIcon(
    `<div class="map-pin map-pin-walk ${deviated ? 'deviated' : ''}"><span class="map-pin-ring"></span><span class="map-pin-dot"></span></div>`,
    [28, 28]
  )
}

function gpsIcon() {
  return divIcon(`<div class="map-pin map-pin-gps"><span class="map-pin-ring"></span><span class="map-pin-dot"></span></div>`, [24, 24])
}

function reportIcon(severity, count) {
  return divIcon(
    `<div class="map-pin map-pin-report ${severity}">${count > 1 ? `<span class="map-pin-count">${count}</span>` : ''}</div>`,
    [18, 18]
  )
}

// Keeps the map framed on whatever route is currently selected (or the
// whole neighborhood, when there's nothing to show yet).
function AutoFit({ route }) {
  const map = useMap()
  const lastKey = useRef(null)
  useEffect(() => {
    const key = route ? route.id : 'none'
    if (lastKey.current === key) return
    lastKey.current = key
    if (route) {
      const bounds = L.latLngBounds(routeLatLngs(route))
      map.flyToBounds(bounds, { padding: [70, 70], maxZoom: 17, duration: 0.7 })
    } else {
      const bounds = L.latLngBounds(NODES.map((n) => n.latLng))
      map.flyToBounds(bounds, { padding: [60, 60], maxZoom: 16, duration: 0.6 })
    }
  }, [route, map])
  return null
}

// Best-effort real device GPS marker — purely illustrative, never required
// for routing (which still runs over the named-place graph).
function UserGpsMarker() {
  const [pos, setPos] = useState(null)
  useEffect(() => {
    if (!('geolocation' in navigator)) return
    const id = navigator.geolocation.watchPosition(
      (p) => setPos([p.coords.latitude, p.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 8000 }
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [])
  if (!pos) return null
  return <Marker position={pos} icon={gpsIcon()} interactive={false} zIndexOffset={500} />
}

export default function MapView({
  startId,
  destId,
  routes,
  selectedRouteId,
  reports,
  onNodeClick,
  onEdgeClick,
  edges = EDGES,
  emergingZones = [],
  walkMarker = null,
}) {
  const selected = routes.find((r) => r.id === selectedRouteId) || routes[0]
  const safest = useMemo(() => routes.find((r) => r.tag === 'safest'), [routes])
  const otherRoutes = useMemo(() => routes.filter((r) => r.id !== selected?.id), [routes, selected])

  const reportsByEdge = useMemo(() => {
    const map = {}
    reports.forEach((r) => {
      if (!map[r.edgeId]) map[r.edgeId] = []
      map[r.edgeId].push(r)
    })
    return map
  }, [reports])

  const walkLatLng = walkMarker ? toLatLng(walkMarker.x, walkMarker.y) : null

  return (
    <MapContainer
      className="mapview-leaflet"
      center={DEFAULT_CENTER}
      zoom={15}
      minZoom={13}
      maxZoom={19}
      zoomControl={false}
      attributionControl={true}
      preferCanvas={false}
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} subdomains="abcd" />
      <AutoFit route={selected} />

      {/* base streets, colored by live safety */}
      {edges.map((edge) => {
        const score = liveEdgeScore(edge, reports)
        const color = scoreColor(score)
        return (
          <Polyline
            key={edge.id}
            positions={edgeLatLngs(edge)}
            pathOptions={{ color, weight: 4, opacity: 0.55, lineCap: 'round', className: 'edge-line' }}
            eventHandlers={{ click: () => onEdgeClick?.(edge.id) }}
          />
        )
      })}

      {/* dimmed alternate routes */}
      {otherRoutes.map((r) => (
        <Polyline
          key={`alt-${r.id}`}
          positions={routeLatLngs(r)}
          pathOptions={{ color: r.color, weight: 3, opacity: 0.4, dashArray: '2 8', lineCap: 'round' }}
        />
      ))}

      {/* AI safest route — subtle animated cyan glow beneath the route line */}
      {safest && (
        <>
          <Polyline
            key={`glow-${safest.id}`}
            positions={routeLatLngs(safest)}
            pathOptions={{ color: 'var(--cyan)', weight: 12, lineCap: 'round', className: 'route-glow-cyan' }}
            interactive={false}
          />
          <Polyline
            key={`flow-${safest.id}`}
            positions={routeLatLngs(safest)}
            pathOptions={{ color: 'var(--cyan)', weight: 2.5, opacity: 0.85, dashArray: '1 11', lineCap: 'round', className: 'route-flow-cyan' }}
            interactive={false}
          />
        </>
      )}

      {/* selected route, solid + flowing dash on top */}
      {selected && (
        <>
          <Polyline
            key={`sel-${selected.id}`}
            positions={routeLatLngs(selected)}
            pathOptions={{ color: selected.color, weight: 5, opacity: 0.92, lineCap: 'round' }}
            interactive={false}
          />
          <Polyline
            key={`sel-flow-${selected.id}`}
            positions={routeLatLngs(selected)}
            pathOptions={{ color: selected.color, weight: 5, opacity: 0.55, dashArray: '13 11', lineCap: 'round', className: 'route-flow' }}
            interactive={false}
          />
        </>
      )}

      {/* danger-zone heat areas — AI pattern recognition on community reports */}
      {emergingZones.map((z) => {
        const edge = edges.find((e) => e.id === z.edgeId)
        if (!edge) return null
        return (
          <Circle
            key={`zone-${z.edgeId}`}
            center={edgeMidpoint(edge)}
            radius={34}
            pathOptions={{
              color: 'var(--coral)',
              weight: 1,
              fillColor: 'var(--coral)',
              fillOpacity: 0.24,
              opacity: 0.6,
              className: 'danger-zone-pulse',
            }}
            interactive={false}
          />
        )
      })}

      {/* community report pins */}
      {Object.entries(reportsByEdge).map(([edgeId, list]) => {
        const edge = edges.find((e) => e.id === edgeId)
        if (!edge) return null
        const severity = list.some((r) => r.severity === 'high') ? 'high' : 'medium'
        return (
          <Marker
            key={edgeId}
            position={edgeMidpoint(edge)}
            icon={reportIcon(severity, list.length)}
            eventHandlers={{ click: () => onEdgeClick?.(edgeId, true) }}
            zIndexOffset={300}
          />
        )
      })}

      {/* nodes */}
      {NODES.map((n) => {
        const isStart = n.id === startId
        const isDest = n.id === destId
        const isJunction = n.category === 'Junction'
        return (
          <Marker
            key={n.id}
            position={n.latLng}
            icon={nodeIcon(n, isStart, isDest)}
            eventHandlers={{ click: () => onNodeClick?.(n.id) }}
            zIndexOffset={isStart || isDest ? 400 : 100}
          >
            {(isStart || isDest) && (
              <Tooltip permanent direction="top" offset={[0, -16]} className="map-label strong" opacity={1}>
                {n.name}
              </Tooltip>
            )}
            {!isStart && !isDest && !isJunction && (
              <Tooltip direction="top" offset={[0, -8]} className="map-label" opacity={1}>
                {n.name}
              </Tooltip>
            )}
          </Marker>
        )
      })}

      {/* guided-walk deviation prediction: simulated live position */}
      {walkLatLng && (
        <Marker position={walkLatLng} icon={walkIcon(walkMarker.deviated)} interactive={false} zIndexOffset={600} />
      )}

      <UserGpsMarker />
    </MapContainer>
  )
}
