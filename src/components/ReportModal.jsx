import { useState } from 'react'
import { X, MapPinPlus, Flag } from 'lucide-react'
import { EDGES, REPORT_TYPES } from '../data/mockData.js'
import { nodeById } from '../utils/graph.js'

const SEVERITIES = [
  { id: 'low', label: 'Minor' },
  { id: 'medium', label: 'Moderate' },
  { id: 'high', label: 'Severe' },
]

function edgeLabel(edge) {
  return `${edge.street} (${nodeById[edge.a].name} \u2194 ${nodeById[edge.b].name})`
}

export default function ReportModal({ initialEdgeId, onClose, onSubmit }) {
  const [edgeId, setEdgeId] = useState(initialEdgeId || EDGES[0].id)
  const [type, setType] = useState('dark_street')
  const [severity, setSeverity] = useState('medium')
  const [note, setNote] = useState('')

  function handleSubmit() {
    onSubmit({
      id: `r-${Date.now()}`,
      edgeId,
      type,
      severity,
      note: note.trim() || 'No additional details provided.',
      reporter: 'You',
      timestamp: Date.now(),
    })
  }

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal-card glass-strong" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="modal-title">Report an unsafe spot</h3>
          <button className="icon-btn" onClick={onClose} type="button"><X size={16} /></button>
        </div>
        <p className="modal-sub">
          Your report is anonymous and instantly updates the safety score for anyone routing through this street.
        </p>

        <div className="field-label"><MapPinPlus size={12} style={{ marginRight: 5, verticalAlign: -1 }} />Street</div>
        <select className="select-input text-input" value={edgeId} onChange={(e) => setEdgeId(e.target.value)}>
          {EDGES.map((e) => (
            <option key={e.id} value={e.id}>{edgeLabel(e)}</option>
          ))}
        </select>

        <div className="field-label">What happened</div>
        <div className="chip-select">
          {REPORT_TYPES.map((t) => (
            <div
              key={t.id}
              className={`chip-option ${type === t.id ? 'active' : ''}`}
              onClick={() => setType(t.id)}
            >
              {t.label}
            </div>
          ))}
        </div>

        <div className="field-label">Severity</div>
        <div className="severity-row">
          {SEVERITIES.map((s) => (
            <div
              key={s.id}
              className={`severity-opt ${s.id} ${severity === s.id ? 'active' : ''}`}
              onClick={() => setSeverity(s.id)}
            >
              {s.label}
            </div>
          ))}
        </div>

        <div className="field-label">Details (optional)</div>
        <textarea
          className="text-input"
          placeholder="e.g. Broken streetlight since Tuesday, felt unsafe walking alone…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <button className="submit-btn" onClick={handleSubmit} type="button">
          <Flag size={14} style={{ marginRight: 6, verticalAlign: -2 }} /> Submit report
        </button>
      </div>
    </div>
  )
}
