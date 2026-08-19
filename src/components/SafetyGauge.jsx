import { Sparkles } from 'lucide-react'
import { scoreColor } from '../utils/safety.js'

export default function SafetyGauge({ score, size = 58 }) {
  const r = 22
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, score)) / 100
  const offset = c * (1 - pct)
  const color = scoreColor(score)

  return (
    <div className="gauge-wrap" style={{ width: size, height: size }}>
      <div className="gauge-ai-mark" title="AI Safety Score">
        <Sparkles size={9} strokeWidth={2.8} />
      </div>
      <svg viewBox="0 0 58 58" width={size} height={size}>
        <circle className="gauge-track" cx="29" cy="29" r={r} />
        <circle
          className="gauge-fill"
          cx="29"
          cy="29"
          r={r}
          stroke={color}
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="gauge-label">
        <b>{Math.round(score)}</b>
        <span>AI score</span>
      </div>
    </div>
  )
}
