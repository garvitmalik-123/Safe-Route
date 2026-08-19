import { useEffect, useRef } from 'react'
import { Siren, X, ShieldAlert } from 'lucide-react'
import { createAlarm } from '../utils/alarmSound.js'

const VIBRATE_PATTERN = [400, 200, 400, 200, 400]

export default function SecurityAlarm({ active, onToggle, onOpenSOS }) {
  const alarmRef = useRef(null)
  if (!alarmRef.current) alarmRef.current = createAlarm()
  const vibrateIntervalRef = useRef(null)

  useEffect(() => {
    const alarm = alarmRef.current
    if (active) {
      alarm.start()
      if (navigator.vibrate) {
        navigator.vibrate(VIBRATE_PATTERN)
        vibrateIntervalRef.current = setInterval(() => navigator.vibrate(VIBRATE_PATTERN), 1600)
      }
    } else {
      alarm.stop()
      if (vibrateIntervalRef.current) {
        clearInterval(vibrateIntervalRef.current)
        vibrateIntervalRef.current = null
      }
      navigator.vibrate?.(0)
    }
  }, [active])

  // Stop everything on unmount regardless of state
  useEffect(() => {
    return () => {
      alarmRef.current?.stop()
      if (vibrateIntervalRef.current) clearInterval(vibrateIntervalRef.current)
    }
  }, [])

  return (
    <>
      <button
        className={`alarm-fab ${active ? 'active' : ''}`}
        onClick={() => onToggle(!active)}
        type="button"
        aria-label={active ? 'Stop security alarm' : 'Sound security alarm'}
        title={active ? 'Stop alarm' : 'Sound security alarm'}
      >
        <Siren size={18} strokeWidth={2.2} />
      </button>

      {active && (
        <div className="alarm-overlay" role="alert">
          <div className="alarm-pulse-ring" />
          <div className="alarm-icon-wrap">
            <ShieldAlert size={44} color="var(--coral-soft)" strokeWidth={2.2} />
          </div>
          <div className="alarm-title">Security alarm sounding</div>
          <p className="alarm-sub">
            A loud siren is playing to deter a threat and draw attention. Keep your phone visible and
            move toward people or light if you can.
          </p>
          <button className="submit-btn" onClick={() => onToggle(false)} type="button">
            <X size={15} style={{ marginRight: 6, verticalAlign: -2 }} /> Stop alarm
          </button>
          {onOpenSOS && (
            <button className="ghost-btn" onClick={onOpenSOS} type="button" style={{ marginTop: 10 }}>
              Also send SOS alert
            </button>
          )}
        </div>
      )}
    </>
  )
}
