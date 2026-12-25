export const shuffle = (arr) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
export const nameOf = (players, id) => players.find((p) => p.id === id)?.name ?? '?'
export const uid = () => Math.random().toString(36).slice(2, 10)
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'
export const roomCode = () => Array.from({ length: 4 }, () => pick([...LETTERS])).join('')
// returns the id with the most votes, or null when there is a tie / no votes
export const topVoted = (votes) => {
  const tally = {}
  Object.values(votes).forEach((t) => (tally[t] = (tally[t] || 0) + 1))
  const entries = Object.entries(tally).sort((a, b) => b[1] - a[1])
  if (!entries.length) return { tally, top: null }
  if (entries.length > 1 && entries[0][1] === entries[1][1]) return { tally, top: null }
  return { tally, top: entries[0][0] }
}
