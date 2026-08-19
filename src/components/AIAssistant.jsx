import { useCallback, useState } from 'react'
import {
  Sparkles, X, ShieldAlert, ShieldCheck, TrendingUp, Moon, Flag,
  Radar, Footprints, Square, AlertOctagon, Mic, MicOff, Volume2,
} from 'lucide-react'
import SafetyGauge from './SafetyGauge.jsx'
import { buildAIInsights } from '../utils/aiInsights.js'
import { scoreLabel } from '../utils/safety.js'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js'
import { parseVoiceCommand } from '../utils/voiceCommands.js'
import { speak, speechSupported } from '../utils/speech.js'

const INSIGHT_ICON = {
  alert: ShieldAlert, shield: ShieldCheck, trend: TrendingUp,
  moon: Moon, flag: Flag, pattern: Radar,
}

export default function AIAssistant({
  route, routes, reports, emergingZones = [],
  walkActive, walkProgress, walkDeviated, onStartWalk, onStopWalk,
  onSelectRoute, onOpenSOS, onToggleAlarm, alarmActive,
}) {
  const [open, setOpen] = useState(false)
  const [voiceReply, setVoiceReply] = useState('')
  const insights = route ? buildAIInsights(route, routes, reports) : []

  const handleVoiceCommand = useCallback(
    (text) => {
      const cmd = parseVoiceCommand(text)
      let reply

      switch (cmd.type) {
        case 'START_WALK':
          if (!route) reply = "Search a destination first so I have a route to guide you on."
          else if (walkActive) reply = 'Guided walk is already running.'
          else {
            onStartWalk()
            reply = 'Starting your guided walk now.'
          }
          break
        case 'STOP_WALK':
          if (!walkActive) reply = "There's no active walk to stop."
          else {
            onStopWalk()
            reply = 'Guided walk stopped.'
          }
          break
        case 'SELECT_ROUTE': {
          const match = routes?.find((r) => r.label.toLowerCase() === cmd.label)
          if (match && onSelectRoute) {
            onSelectRoute(match.id)
            reply = `Switched to the ${match.label} route.`
          } else {
            reply = `I couldn't find a ${cmd.label} route right now.`
          }
          break
        }
        case 'READ_SCORE':
          reply = route
            ? `Your ${route.label} route has a safety score of ${Math.round(route.safetyScore)} out of 100, rated ${scoreLabel(route.safetyScore)}.`
            : 'Search a destination first to get a safety score.'
          break
        case 'READ_INSIGHTS':
          reply = insights.length
            ? insights.slice(0, 3).map((i) => i.text).join('. ')
            : "I don't have insights yet — search a destination first."
          break
        case 'SOS':
          onOpenSOS?.()
          reply = 'Opening emergency SOS.'
          break
        case 'ALARM_ON':
          onToggleAlarm?.(true)
          reply = 'Activating the security alarm.'
          break
        case 'ALARM_OFF':
          onToggleAlarm?.(false)
          reply = 'Alarm turned off.'
          break
        default:
          reply = "I didn't catch a command. Try \u201cstart walk\u201d, \u201cread my safety score\u201d, or \u201csend SOS\u201d."
      }

      setVoiceReply(reply)
      speak(reply)
    },
    [route, routes, walkActive, insights, onStartWalk, onStopWalk, onSelectRoute, onOpenSOS, onToggleAlarm]
  )

  const { supported: micSupported, listening, start: startListening, stop: stopListening } =
    useSpeechRecognition({ onResult: handleVoiceCommand })

  function readSummaryAloud() {
    if (!route) {
      speak('Search a destination first to get a safety score.')
      return
    }
    const top = insights[0]?.text ? ` ${insights[0].text}` : ''
    const text = `Your ${route.label} route scores ${Math.round(route.safetyScore)} out of 100, rated ${scoreLabel(route.safetyScore)}.${top}`
    setVoiceReply(text)
    speak(text)
  }

  return (
    <>
      {open && (
        <div className="ai-panel glass-strong">
          <div className="ai-panel-head">
            <div className="ai-panel-title">
              <span className="ai-orb" />
              AI Safety Assistant
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {speechSupported && (
                <button
                  className="icon-btn"
                  onClick={readSummaryAloud}
                  type="button"
                  aria-label="Read safety summary aloud"
                  title="Read safety summary aloud"
                >
                  <Volume2 size={14} />
                </button>
              )}
              <button className="icon-btn" onClick={() => setOpen(false)} type="button" aria-label="Close">
                <X size={15} />
              </button>
            </div>
          </div>

          {micSupported && (
            <div className="ai-voice-row">
              <button
                className={`mic-btn ${listening ? 'listening' : ''}`}
                onClick={() => (listening ? stopListening() : startListening())}
                type="button"
                aria-label={listening ? 'Stop listening' : 'Speak a command'}
              >
                {listening ? <MicOff size={14} /> : <Mic size={14} />}
                {listening ? 'Listening\u2026' : 'Voice command'}
              </button>
              {voiceReply && <div className="voice-reply-bubble">{voiceReply}</div>}
            </div>
          )}

          {route ? (
            <>
              <div className="ai-score-row">
                <SafetyGauge score={route.safetyScore} size={46} />
                <div>
                  <div className="ai-score-num">{Math.round(route.safetyScore)}<span>/100</span></div>
                  <div className="ai-score-cap">{route.label} \u00b7 {scoreLabel(route.safetyScore)}</div>
                </div>
              </div>

              {emergingZones.length > 0 && (
                <div className="ai-pattern-banner">
                  <Radar size={13} />
                  <span>Pattern recognition: {emergingZones.length} emerging risk zone{emergingZones.length > 1 ? 's' : ''} clustered on {emergingZones[0].street}</span>
                </div>
              )}

              <div className="ai-insight-list">
                {insights.map((ins, i) => {
                  const Icon = INSIGHT_ICON[ins.icon] || ShieldCheck
                  return (
                    <div className="ai-insight-row" key={i} style={{ animationDelay: `${i * 60}ms` }}>
                      <Icon size={14} />
                      <span>{ins.text}</span>
                    </div>
                  )
                })}
              </div>

              <div className="ai-walk-section">
                <div className="ai-walk-head">
                  <Footprints size={13} /> Guided walk \u00b7 deviation prediction
                </div>
                {!walkActive ? (
                  <button className="ghost-btn" onClick={onStartWalk} type="button">
                    <Footprints size={14} /> Start guided walk
                  </button>
                ) : (
                  <>
                    <div className="walk-progress-track">
                      <div className="walk-progress-fill" style={{ width: `${Math.round(walkProgress * 100)}%` }} />
                    </div>
                    {walkDeviated ? (
                      <div className="walk-deviation-banner">
                        <AlertOctagon size={13} /> Off expected path \u2014 rerouting\u2026
                      </div>
                    ) : (
                      <div className="walk-status-line">Tracking expected position \u00b7 {Math.round(walkProgress * 100)}% of route</div>
                    )}
                    <button className="ghost-btn" onClick={onStopWalk} type="button" style={{ marginTop: 8 }}>
                      <Square size={13} /> Stop walk
                    </button>
                  </>
                )}
              </div>

              <div className="ai-walk-section">
                <div className="ai-walk-head">
                  <ShieldAlert size={13} /> Security alarm
                </div>
                <button
                  className={`ghost-btn ${alarmActive ? 'danger' : ''}`}
                  onClick={() => onToggleAlarm?.(!alarmActive)}
                  type="button"
                >
                  <ShieldAlert size={14} /> {alarmActive ? 'Stop alarm' : 'Sound alarm'}
                </button>
              </div>
            </>
          ) : (
            <p className="empty-note">Search a destination to get AI-powered safety insights for your route.</p>
          )}
        </div>
      )}

      <button
        className={`ai-fab ${open ? 'active' : ''}`}
        onClick={() => setOpen((o) => !o)}
        type="button"
        aria-label="AI Safety Assistant"
      >
        {open ? <X size={19} /> : <Sparkles size={19} strokeWidth={2.2} />}
      </button>
    </>
  )
}
