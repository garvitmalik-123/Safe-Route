// Smart alert prioritization: not every trusted contact should be notified
// with the same urgency at the same time. Ranks contacts by a simulated
// reliability/response signal so the most dependable contact is alerted
// first and immediately, while others follow as backup.

function hashScore(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 97
  return h
}

// Deterministic "avg response time" per contact (2-9 min), stands in for
// real historical response-rate data.
export function rankContacts(contacts) {
  const scored = contacts.map((c) => {
    const avgResponseMin = 2 + (hashScore(c.id + c.name) % 8)
    return { ...c, avgResponseMin }
  })
  const sorted = [...scored].sort((a, b) => a.avgResponseMin - b.avgResponseMin)
  return sorted.map((c, i) => ({
    ...c,
    rank: i + 1,
    tier: i === 0 ? 'primary' : 'backup',
    reason:
      i === 0
        ? `Fastest to respond, usually within ${c.avgResponseMin} min`
        : `Backup — typically responds within ${c.avgResponseMin} min`,
  }))
}
