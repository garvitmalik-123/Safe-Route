export default function MapLegend() {
  return (
    <div className="map-legend glass">
      <div className="legend-row"><span className="legend-swatch" style={{ background: 'var(--mint)' }} /> Well-lit &amp; safe</div>
      <div className="legend-row"><span className="legend-swatch" style={{ background: 'var(--amber)' }} /> Use caution</div>
      <div className="legend-row"><span className="legend-swatch" style={{ background: 'var(--coral)' }} /> High caution</div>
      <div className="legend-row"><span className="legend-swatch" style={{ background: 'var(--violet-soft)', opacity: 0.6 }} /> Reported incident</div>
    </div>
  )
}
