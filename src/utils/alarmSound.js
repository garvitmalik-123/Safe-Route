// Generates a loud, attention-grabbing two-tone siren using the Web Audio
// API — no audio file/asset needed, works fully offline. Must be started
// from a user gesture (click) per browser autoplay policy, which the
// SecurityAlarm button satisfies.

export function createAlarm() {
  let audioCtx = null
  let oscillator = null
  let gainNode = null
  let sweepInterval = null
  let running = false

  function start() {
    if (running) return
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    audioCtx = new Ctx()
    oscillator = audioCtx.createOscillator()
    gainNode = audioCtx.createGain()
    oscillator.type = 'sawtooth'
    oscillator.frequency.value = 620
    gainNode.gain.value = 0.0001
    oscillator.connect(gainNode)
    gainNode.connect(audioCtx.destination)
    oscillator.start()
    gainNode.gain.exponentialRampToValueAtTime(0.32, audioCtx.currentTime + 0.15)

    let rising = true
    sweepInterval = setInterval(() => {
      if (!audioCtx || !oscillator) return
      const now = audioCtx.currentTime
      const target = rising ? 1180 : 620
      oscillator.frequency.cancelScheduledValues(now)
      oscillator.frequency.setValueAtTime(oscillator.frequency.value, now)
      oscillator.frequency.linearRampToValueAtTime(target, now + 0.48)
      rising = !rising
    }, 480)

    running = true
  }

  function stop() {
    if (!running) return
    running = false
    clearInterval(sweepInterval)
    sweepInterval = null
    const ctx = audioCtx
    const gain = gainNode
    const osc = oscillator
    if (gain && ctx) {
      const now = ctx.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setValueAtTime(gain.gain.value, now)
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.2)
    }
    setTimeout(() => {
      try {
        osc?.stop()
      } catch {
        /* noop */
      }
      try {
        ctx?.close()
      } catch {
        /* noop */
      }
    }, 260)
    audioCtx = null
    oscillator = null
    gainNode = null
  }

  return {
    start,
    stop,
    get isRunning() {
      return running
    },
  }
}
