// Mock neighborhood graph. Coordinates live in a 1000x640 SVG viewBox — this
// stands in for a real geocoding/routing API — swap `graph.js` for a real
// directions provider later without touching any component code.
//
// Each node also carries a real-world `latLng`, projected from the same x/y
// via a simple equirectangular transform anchored on a real South Delhi
// neighborhood. This lets the map render actual streets/buildings under the
// graph while every distance/safety calculation below keeps using the
// original px grid untouched.

const GEO_ORIGIN = { lat: 28.5494, lng: 77.2001 } // Hauz Khas / Green Park, South Delhi
const M_PER_PX = 1.15 // matches PX_TO_METERS in utils/graph.js
const M_PER_DEG_LAT = 111320
const M_PER_DEG_LNG = M_PER_DEG_LAT * Math.cos((GEO_ORIGIN.lat * Math.PI) / 180)

export function toLatLng(x, y) {
  const lat = GEO_ORIGIN.lat - (y * M_PER_PX) / M_PER_DEG_LAT
  const lng = GEO_ORIGIN.lng + (x * M_PER_PX) / M_PER_DEG_LNG
  return [Number(lat.toFixed(6)), Number(lng.toFixed(6))]
}

const RAW_NODES = [
  { id: 'home', name: 'Home', category: 'Saved place', x: 120, y: 520 },
  { id: 'metro', name: 'Central Metro Station', category: 'Transit', x: 420, y: 560 },
  { id: 'park', name: 'Riverside Park', category: 'Park', x: 760, y: 520 },
  { id: 'market', name: 'Night Market', category: 'Commercial', x: 300, y: 380 },
  { id: 'campus', name: 'University Gate', category: 'Campus', x: 620, y: 360 },
  { id: 'office', name: 'Tech Park Office', category: 'Work', x: 860, y: 300 },
  { id: 'pharmacy', name: '24hr Pharmacy', category: 'Landmark', x: 180, y: 300 },
  { id: 'depot', name: 'Bus Depot', category: 'Transit', x: 520, y: 200 },
  { id: 'cafe', name: 'Hilltop Café', category: 'Café', x: 760, y: 160 },
  { id: 'community', name: 'Community Center', category: 'Landmark', x: 300, y: 180 },
  { id: 'junctionA', name: 'Oak & 3rd Junction', category: 'Junction', x: 420, y: 300 },
  { id: 'junctionB', name: 'Elm Crossing', category: 'Junction', x: 600, y: 480 },
]

export const NODES = RAW_NODES.map((n) => ({ ...n, latLng: toLatLng(n.x, n.y) }))

// lighting / crowd: 0-100 (higher = safer). incidents: reports in the last 30 days.
export const EDGES = [
  { id: 'e1', a: 'home', b: 'pharmacy', street: 'Willow Lane', lighting: 40, crowd: 25, incidents: 3 },
  { id: 'e2', a: 'home', b: 'metro', street: 'Main Street', lighting: 82, crowd: 72, incidents: 1 },
  { id: 'e3', a: 'pharmacy', b: 'market', street: 'Fig Street', lighting: 55, crowd: 45, incidents: 2 },
  { id: 'e4', a: 'pharmacy', b: 'community', street: 'Shadow Alley', lighting: 32, crowd: 18, incidents: 4 },
  { id: 'e5', a: 'market', b: 'junctionA', street: 'Oak Avenue', lighting: 60, crowd: 50, incidents: 1 },
  { id: 'e6', a: 'market', b: 'metro', street: 'Market Row', lighting: 70, crowd: 65, incidents: 1 },
  { id: 'e7', a: 'metro', b: 'junctionB', street: 'Grand Boulevard', lighting: 86, crowd: 76, incidents: 0 },
  { id: 'e8', a: 'junctionB', b: 'park', street: 'Riverbank Path', lighting: 42, crowd: 28, incidents: 2 },
  { id: 'e9', a: 'junctionA', b: 'community', street: 'Chestnut Walk', lighting: 50, crowd: 35, incidents: 2 },
  { id: 'e10', a: 'junctionA', b: 'depot', street: 'Depot Road', lighting: 65, crowd: 55, incidents: 1 },
  { id: 'e11', a: 'junctionA', b: 'campus', street: 'University Drive', lighting: 76, crowd: 80, incidents: 0 },
  { id: 'e12', a: 'campus', b: 'junctionB', street: 'Junction Pass', lighting: 70, crowd: 60, incidents: 1 },
  { id: 'e13', a: 'campus', b: 'office', street: 'Innovation Way', lighting: 90, crowd: 62, incidents: 0 },
  { id: 'e14', a: 'office', b: 'park', street: 'Old Mill Path', lighting: 28, crowd: 18, incidents: 5 },
  { id: 'e15', a: 'depot', b: 'community', street: 'Community Lane', lighting: 55, crowd: 40, incidents: 1 },
  { id: 'e16', a: 'depot', b: 'cafe', street: 'Hilltop Road', lighting: 60, crowd: 45, incidents: 1 },
  { id: 'e17', a: 'cafe', b: 'office', street: 'Café Corner', lighting: 85, crowd: 55, incidents: 0 },
  { id: 'e18', a: 'campus', b: 'depot', street: 'Campus Link', lighting: 72, crowd: 58, incidents: 0 },
]

export const REPORT_TYPES = [
  { id: 'harassment', label: 'Harassment', weight: 18 },
  { id: 'dark_street', label: 'Dark street', weight: 12 },
  { id: 'unsafe_crossing', label: 'Unsafe crossing', weight: 14 },
  { id: 'suspicious', label: 'Suspicious activity', weight: 9 },
  { id: 'other', label: 'Other', weight: 6 },
]

export const SEED_REPORTS = [
  {
    id: 'r-seed-1',
    edgeId: 'e14',
    type: 'harassment',
    severity: 'high',
    note: 'Followed for two blocks near the mill path, no lighting at all.',
    reporter: 'M.',
    timestamp: Date.now() - 1000 * 60 * 60 * 6,
  },
  {
    id: 'r-seed-2',
    edgeId: 'e4',
    type: 'dark_street',
    severity: 'medium',
    note: 'Streetlight has been out for a week on Shadow Alley.',
    reporter: 'A.',
    timestamp: Date.now() - 1000 * 60 * 60 * 22,
  },
  {
    id: 'r-seed-3',
    edgeId: 'e8',
    type: 'unsafe_crossing',
    severity: 'medium',
    note: 'No pedestrian signal at the Riverbank crossing, cars don\u2019t slow down.',
    reporter: 'S.',
    timestamp: Date.now() - 1000 * 60 * 60 * 3,
  },
]

export const SEED_CONTACTS = [
  { id: 'c1', name: 'Priya (Roommate)', phone: '+91 98100 22341' },
  { id: 'c2', name: 'Rahul (Brother)', phone: '+91 98200 55117' },
]

export const EMERGENCY_NUMBER = '112'
