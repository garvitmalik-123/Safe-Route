import { useCallback, useEffect, useRef, useState } from 'react'

const SpeechRecognitionImpl =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

// Thin wrapper around the browser's Web Speech API (SpeechRecognition).
// Single-shot listening (not continuous) — call start() each time the user
// wants to speak a command, mirroring a push-to-talk mic button.
export function useSpeechRecognition({ onResult } = {}) {
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState(null)
  const recognitionRef = useRef(null)
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult

  const supported = Boolean(SpeechRecognitionImpl)

  useEffect(() => {
    if (!supported) return undefined
    const recognition = new SpeechRecognitionImpl()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'
    recognition.maxAlternatives = 1

    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript?.trim() || ''
      setTranscript(text)
      if (text) onResultRef.current?.(text)
    }
    recognition.onerror = (event) => {
      setError(event.error || 'error')
      setListening(false)
    }
    recognition.onend = () => setListening(false)

    recognitionRef.current = recognition
    return () => {
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      try {
        recognition.stop()
      } catch {
        /* noop */
      }
    }
  }, [supported])

  const start = useCallback(() => {
    if (!recognitionRef.current || listening) return
    setError(null)
    setTranscript('')
    try {
      recognitionRef.current.start()
      setListening(true)
    } catch {
      // start() throws if recognition is already active — safe to ignore
    }
  }, [listening])

  const stop = useCallback(() => {
    if (!recognitionRef.current) return
    try {
      recognitionRef.current.stop()
    } catch {
      /* noop */
    }
    setListening(false)
  }, [])

  return { supported, listening, transcript, error, start, stop }
}
