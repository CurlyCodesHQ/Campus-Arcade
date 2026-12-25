import { useState } from 'react'
import { allGames } from './registry.js'

const KEY = 'pp-best'
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
}
export const getBest = (id) => read()[id] ?? null
// Saves a personal best on this phone only. Returns { best, isNew }.
export const reportScore = (id, score, lowerBetter = false) => {
  const all = read()
  const old = all[id]
  const isNew = old == null || (lowerBetter ? score < old : score > old)
  if (isNew) {
    all[id] = score
    try {
      localStorage.setItem(KEY, JSON.stringify(all))
    } catch {}
  }
  return { best: isNew ? score : old, isNew }
}

export function Leaderboard() {
  const [open, setOpen] = useState(false)
  const all = read()
  const rows = allGames.filter((g) => all[g.id] != null)
  return (
    <div className="card">
      <button className="btn ghost" onClick={() => setOpen(!open)}>🏆 My best scores {open ? '▲' : '▼'}</button>
      {open && (rows.length ? rows.map((g) => (
        <div className="row" key={g.id}><span>{g.emoji} {g.name}</span><b>{all[g.id]}{g.unit ? ' ' + g.unit : ''}</b></div>
      )) : <p className="muted">Play a solo game and your best score shows up here. Scores are saved on this phone only.</p>)}
    </div>
  )
}
