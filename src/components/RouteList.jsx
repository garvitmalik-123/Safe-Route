import { AlertTriangle, ShieldCheck, TriangleAlert, Flag, Sparkles, ShieldAlert } from 'lucide-react'
import SafetyGauge from './SafetyGauge.jsx'
import { getEdgeRiskFactors } from '../utils/graph.js'
import { scoreLabel, riskLevel, RISK_META } from '../utils/safety.js'
import { getRecommendationReason } from '../utils/aiInsights.js'

const RISK_ICON = { low: ShieldCheck, medium: AlertTriangle, high: ShieldAlert }

function RiskBadge({ score }) {
  const level = riskLevel(score)
  const meta = RISK_META[level]
  const Icon = RISK_ICON[level]
  return (
    <span className={`ai-risk-badge ${level}`}>
      <Icon size={11} strokeWidth={2.6} />
      {meta.text}
    </span>
  )
}

function RouteCard({ route, selected, onSelect, index, reason }) {
  return (
    <div
      className={`route-card ${selected ? 'selected' : ''}`}
      onClick={() => onSelect(route.id)}
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="route-card-top">
        <SafetyGauge score={route.safetyScore} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="route-title">{route.label}</span>
            {route.isRecommended && (
              <span className="route-badge rec">
                <Sparkles size={10} /> AI Recommended
              </span>
            )}
          </div>
          <div className="route-meta">
            <span><b>{route.distanceKm.toFixed(1)} km</b></span>
            <span>·</span>
            <span><b>{route.etaMin} min</b> walk</span>
            <span>·</span>
            <span style={{ color: 'var(--ink-2)' }}>{scoreLabel(route.safetyScore)}</span>
          </div>
          <div className="route-badges-row">
            <RiskBadge score={route.safetyScore} />
          </div>
          {route.isRecommended && reason && (
            <div className="ai-reason">
              <Sparkles size={11} />
              <span>{reason}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function RouteList({ routes, selectedId, onSelect, reports, onOpenReport }) {
  if (routes.length === 0) return null
  const selected = routes.find((r) => r.id === selectedId) || routes[0]
  const factors = getEdgeRiskFactors(selected, reports)
  const safest = routes.reduce((best, r) => (r.safetyScore > best.safetyScore ? r : best), routes[0])
  const showsCompare = selected.id !== safest.id

  return (
    <>
      <div className="panel-card glass-strong">
        <div className="panel-title"><ShieldCheck size={13} /> Route options · AI-scored</div>
        <div className="route-list">
          {routes.map((r, i) => (
            <RouteCard
              key={r.id}
              route={r}
              selected={r.id === selected.id}
              onSelect={onSelect}
              index={i}
              reason={r.isRecommended ? getRecommendationReason(r, routes) : null}
            />
          ))}
        </div>
      </div>

      <div className="panel-card glass-strong">
        <div className="panel-title"><TriangleAlert size={13} /> Risks on this route</div>
        {factors.length === 0 ? (
          <p className="empty-note">No notable risk factors detected on {selected.label.toLowerCase()} right now — enjoy the walk.</p>
        ) : (
          <div>
            {factors.slice(0, 6).map((f, i) => (
              <div className="risk-row" key={i}>
                <div className={`risk-icon ${f.kind}`}>
                  {f.isReport ? <Flag size={14} /> : <AlertTriangle size={14} />}
                </div>
                <div className="risk-text">
                  {f.label}
                  <small>{f.detail}</small>
                </div>
              </div>
            ))}
          </div>
        )}

        {showsCompare && (
          <div className="compare-strip">
            <ShieldCheck size={15} />
            <span>
              <b>{safest.label}</b> is {Math.round(safest.safetyScore - selected.safetyScore)} pts safer
              {safest.distanceKm > selected.distanceKm
                ? ` — only +${Math.round((safest.distanceKm - selected.distanceKm) * 1000)}m longer.`
                : ' and just as quick.'}
            </span>
          </div>
        )}

        <button className="ghost-btn" style={{ marginTop: 12 }} onClick={onOpenReport} type="button">
          <Flag size={14} /> Report an issue on this route
        </button>
      </div>
    </>
  )
}
