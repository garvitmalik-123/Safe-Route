import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpDown, Navigation, Search } from 'lucide-react'
import { NODES } from '../data/mockData.js'

function useAutocomplete(query) {
  return useMemo(() => {
    if (!query.trim()) return []
    const q = query.trim().toLowerCase()
    return NODES.filter((n) => n.name.toLowerCase().includes(q)).slice(0, 6)
  }, [query])
}

function SearchField({ kind, value, onSelect, placeholder }) {
  const [query, setQuery] = useState(value?.name || '')
  const [open, setOpen] = useState(false)
  const results = useAutocomplete(query)
  const blurTimeout = useRef(null)

  // Keep the input text in sync when the selection changes from outside
  // this field (map click, swap button, etc.).
  useEffect(() => {
    setQuery(value?.name || '')
  }, [value?.id])

  function handlePick(node) {
    setQuery(node.name)
    setOpen(false)
    onSelect(node)
  }

  return (
    <div className={`search-row ${kind}`} style={{ position: 'relative' }}>
      <span className="dot" />
      <input
        value={query}
        placeholder={placeholder}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          blurTimeout.current = setTimeout(() => setOpen(false), 140)
        }}
      />
      {kind === 'from' ? (
        <Navigation size={14} color="var(--ink-3)" />
      ) : (
        <Search size={14} color="var(--ink-3)" />
      )}
      {open && results.length > 0 && (
        <div className="suggest-list glass-strong">
          {results.map((r) => (
            <div
              key={r.id}
              className="suggest-item"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handlePick(r)}
            >
              {r.name}
              <span className="cat">{r.category}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function SearchPanel({ start, dest, onSetStart, onSetDest, onSwap, onFind, canFind }) {
  return (
    <div className="panel-card glass-strong search-stack">
      <SearchField kind="from" value={start} placeholder="Current location…" onSelect={onSetStart} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: 1, height: 1, background: 'var(--line-soft)' }} />
        <button className="swap-btn" onClick={onSwap} title="Swap start & destination" type="button">
          <ArrowUpDown size={14} />
        </button>
        <div style={{ flex: 1, height: 1, background: 'var(--line-soft)' }} />
      </div>
      <SearchField kind="to" value={dest} placeholder="Where are you headed?" onSelect={onSetDest} />
      <button className="find-btn" onClick={onFind} disabled={!canFind} type="button">
        <Search size={15} /> Find safer routes
      </button>
    </div>
  )
}
