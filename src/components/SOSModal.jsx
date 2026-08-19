import { useEffect, useMemo, useRef, useState } from 'react'
import { X, Phone, ShieldAlert, Check, Plus, Trash2, MapPin, Link as LinkIcon, Zap } from 'lucide-react'
import { EMERGENCY_NUMBER } from '../data/mockData.js'
import { rankContacts } from '../utils/contactPriority.js'

export default function SOSModal({ contacts, onAddContact, onRemoveContact, locationName, onClose, onSent }) {
  const [phase, setPhase] = useState('idle') // idle | counting | sending | sent
  const [count, setCount] = useState(3)
  const [delivered, setDelivered] = useState([])
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  const ranked = useMemo(() => rankContacts(contacts), [contacts])

  useEffect(() => {
    if (phase !== 'counting') return
    if (count === 0) {
      setPhase('sending')
      return
    }
    timerRef.current = setTimeout(() => setCount((c) => c - 1), 700)
    return () => clearTimeout(timerRef.current)
  }, [phase, count])

  useEffect(() => {
    if (phase !== 'sending') return
    setDelivered([])
    // Primary contact is notified almost instantly; backups follow with a
    // short stagger so the fastest responder always gets the head start.
    ranked.forEach((c, i) => {
      const delay = c.tier === 'primary' ? 350 : 900 + i * 550
      setTimeout(() => {
        setDelivered((d) => [...d, c.id])
      }, delay)
    })
    const lastDelay = ranked.length
      ? Math.max(...ranked.map((c, i) => (c.tier === 'primary' ? 350 : 900 + i * 550)))
      : 0
    const done = setTimeout(() => {
      setPhase('sent')
      onSent?.()
    }, lastDelay + 500)
    return () => clearTimeout(done)
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  function startCountdown() {
    setCount(3)
    setPhase('counting')
  }
  function cancelCountdown() {
    clearTimeout(timerRef.current)
    setPhase('idle')
  }
  function copyLocation() {
    const fake = `https://saferoute.app/live/${Math.random().toString(36).slice(2, 8)}`
    navigator.clipboard?.writeText(fake).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  function handleAddContact() {
    if (!newName.trim() || !newPhone.trim()) return
    onAddContact({ id: `c-${Date.now()}`, name: newName.trim(), phone: newPhone.trim() })
    setNewName('')
    setNewPhone('')
  }

  return (
    <div className="modal-overlay" onMouseDown={phase === 'idle' ? onClose : undefined}>
      <div className="modal-card glass-strong" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="modal-title" style={{ color: 'var(--coral-soft)' }}>Emergency SOS</h3>
          {phase === 'idle' && (
            <button className="icon-btn" onClick={onClose} type="button"><X size={16} /></button>
          )}
        </div>

        {(phase === 'counting' || phase === 'sending' || phase === 'sent') && (
          <div className="sos-visual">
            <div className={`sos-ring ${phase === 'sent' ? 'sent' : ''}`}>
              {phase === 'counting' && <span className="count">{count || '!'}</span>}
              {phase === 'sending' && <ShieldAlert size={40} color="var(--coral-soft)" />}
              {phase === 'sent' && <Check size={44} color="var(--mint)" />}
            </div>
            <p className="modal-sub" style={{ textAlign: 'center', marginBottom: 6 }}>
              {phase === 'counting' && 'Sending alert automatically\u2026 tap cancel to stop.'}
              {phase === 'sending' && 'AI is notifying contacts by priority\u2026'}
              {phase === 'sent' && `Alert sent with your live location near ${locationName}.`}
            </p>
          </div>
        )}

        {phase === 'idle' && (
          <p className="modal-sub">
            This will alert your trusted contacts with your current location near <b style={{ color: 'var(--ink-0)' }}>{locationName}</b>.
            The AI notifies your most reliable contact first.
          </p>
        )}

        {(phase === 'idle' || phase === 'sending' || phase === 'sent') && (
          <>
            <div className="field-label">Trusted contacts · AI priority order</div>
            {ranked.length === 0 && <p className="empty-note">Add at least one contact so SafeRoute knows who to alert.</p>}
            {ranked.map((c) => (
              <div className="contact-row" key={c.id}>
                <div className="contact-avatar">{c.name.charAt(0).toUpperCase()}</div>
                <div className="contact-info">
                  <div className="contact-name">
                    {c.name}
                    {c.tier === 'primary' && (
                      <span className="priority-tag primary"><Zap size={9} /> Primary</span>
                    )}
                    {c.tier === 'backup' && <span className="priority-tag backup">Backup</span>}
                  </div>
                  <div className="contact-phone">{c.phone}</div>
                  {phase === 'idle' && <div className="contact-reason">{c.reason}</div>}
                </div>
                {phase === 'idle' ? (
                  <div className="remove-contact" onClick={() => onRemoveContact(c.id)}>
                    <Trash2 size={15} />
                  </div>
                ) : (
                  <span className={`contact-status ${delivered.includes(c.id) ? 'sent' : 'pending'}`}>
                    {delivered.includes(c.id) ? '✓ Notified' : '\u2026'}
                  </span>
                )}
              </div>
            ))}

            {phase === 'idle' && (
              <div className="add-contact-row">
                <input className="text-input" placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} />
                <input className="text-input" placeholder="Phone" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
                <button className="small-add-btn" onClick={handleAddContact} type="button"><Plus size={16} /></button>
              </div>
            )}
          </>
        )}

        {phase === 'idle' && (
          <>
            <button className="submit-btn" onClick={startCountdown} type="button" disabled={contacts.length === 0}>
              <ShieldAlert size={15} style={{ marginRight: 6, verticalAlign: -2 }} /> Send SOS Alert
            </button>
            <a className="tel-link" href={`tel:${EMERGENCY_NUMBER}`}>
              <Phone size={15} /> Call emergency services ({EMERGENCY_NUMBER})
            </a>
          </>
        )}

        {phase === 'counting' && (
          <button className="ghost-btn" onClick={cancelCountdown} type="button" style={{ marginTop: 10 }}>
            Cancel — I'm okay
          </button>
        )}

        {phase === 'sent' && (
          <>
            <button className="ghost-btn" onClick={copyLocation} type="button" style={{ marginTop: 6 }}>
              <LinkIcon size={14} /> {copied ? 'Live location link copied!' : 'Copy live location link'}
            </button>
            <a className="tel-link" href={`tel:${EMERGENCY_NUMBER}`}>
              <Phone size={15} /> Call emergency services ({EMERGENCY_NUMBER})
            </a>
            <button className="submit-btn mint" onClick={onClose} type="button" style={{ marginTop: 10 }}>
              <MapPin size={14} style={{ marginRight: 6, verticalAlign: -2 }} /> I'm safe now
            </button>
          </>
        )}
      </div>
    </div>
  )
}
