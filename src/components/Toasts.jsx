const DOT_COLOR = {
  info: 'var(--violet-soft)',
  warn: 'var(--amber)',
  danger: 'var(--coral)',
  success: 'var(--mint)',
}

export default function Toasts({ toasts }) {
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div className="toast glass-strong" key={t.id}>
          <span className="dot" style={{ background: DOT_COLOR[t.kind] || DOT_COLOR.info }} />
          {t.message}
        </div>
      ))}
    </div>
  )
}
