import { Siren } from 'lucide-react'

export default function SOSButton({ onClick }) {
  return (
    <button className="sos-fab" onClick={onClick} type="button" aria-label="Send SOS alert">
      <Siren size={20} strokeWidth={2.4} />
      SOS
      <span className="sub">hold to send</span>
    </button>
  )
}
