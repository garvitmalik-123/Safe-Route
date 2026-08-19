// Thin wrapper around the browser's SpeechSynthesis API so the AI assistant
// can talk back. No network calls / API keys — purely client-side.

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text, { rate = 1, pitch = 1 } = {}) {
  if (!speechSupported || !text) return
  window.speechSynthesis.cancel() // don't let replies queue/overlap
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = rate
  utterance.pitch = pitch
  window.speechSynthesis.speak(utterance)
}

export function stopSpeaking() {
  if (!speechSupported) return
  window.speechSynthesis.cancel()
}
