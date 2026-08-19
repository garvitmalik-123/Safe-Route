// Keyword-based intent matching for spoken commands. Deliberately simple
// (regex over a transcript) rather than calling out to an NLU service —
// keeps the assistant fully client-side and offline-friendly.

const ROUTE_LABELS = ['safest', 'fastest', 'balanced']

export function parseVoiceCommand(rawText) {
  const text = (rawText || '').toLowerCase().trim()

  if (/\b(stop|end|cancel|silence|turn off)\b.*\balarm\b/.test(text)) {
    return { type: 'ALARM_OFF' }
  }
  if (/\b(alarm|siren)\b/.test(text)) {
    return { type: 'ALARM_ON' }
  }
  if (/\b(sos|emergency|help me|call for help|send (an |my )?alert)\b/.test(text)) {
    return { type: 'SOS' }
  }
  if (/\b(stop|end|cancel)\b.*\bwalk\b/.test(text)) {
    return { type: 'STOP_WALK' }
  }
  if (/\b(start|begin)\b.*\bwalk\b|\bguide me\b|\bwalk me home\b/.test(text)) {
    return { type: 'START_WALK' }
  }

  const routeLabel = ROUTE_LABELS.find((label) => text.includes(label))
  if (routeLabel && /\b(select|switch|use|choose|take)\b/.test(text)) {
    return { type: 'SELECT_ROUTE', label: routeLabel }
  }

  if (/\bscore\b|\bhow safe\b/.test(text)) {
    return { type: 'READ_SCORE' }
  }
  if (/\binsight|detail|tell me more|what should i know\b/.test(text)) {
    return { type: 'READ_INSIGHTS' }
  }

  return { type: 'UNKNOWN', raw: text }
}
