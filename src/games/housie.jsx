import { useEffect, useState } from 'react'
import { pick, nameOf } from '../util.js'

const rand = (n) => Math.floor(Math.random() * n)

function makeTicket() {
  for (;;) {
    const rows = [0, 1, 2].map(() => {
      const cols = new Set()
      while (cols.size < 5) cols.add(rand(9))
      return cols
    })
    const counts = Array(9).fill(0)
    rows.forEach((r) => r.forEach((c) => counts[c]++))
    if (counts.some((c) => c === 0)) continue
    const grid = [Array(9).fill(null), Array(9).fill(null), Array(9).fill(null)]
    for (let c = 0; c < 9; c++) {
      const lo = c === 0 ? 1 : c * 10
      const hi = c === 8 ? 90 : c * 10 + 9
      const pool = new Set()
      while (pool.size < counts[c]) pool.add(lo + rand(hi - lo + 1))
      const nums = [...pool].sort((a, b) => a - b)
      let k = 0
      for (let r = 0; r < 3; r++) if (rows[r].has(c)) grid[r][c] = nums[k++]
    }
    return grid
  }
}

const PRIZES = {
  early5: 'Early Five',
  top: 'Top Line',
  middle: 'Middle Line',
  bottom: 'Bottom Line',
  full: 'Full House',
}

export const housie = {
  id: 'housie',
  name: 'Housie (Tambola)',
  emoji: '🎱',
  min: 2,
  max: 10,
  blurb: 'Classic number-calling bingo. Host calls numbers, you cross them off.',
  rules:
    'Each player gets a ticket with 15 numbers. The host draws numbers from 1 to 90 (tap Draw, or turn on Auto). Tap a number on your ticket to cross it off when it is called. Claim a prize when you have it: Early Five (any 5 numbers), Top Line, Middle Line, Bottom Line, Full House. A false claim is announced to everyone and costs nothing but pride.',
  start(players) {
    const s = { tickets: {}, marks: {}, called: [], claims: {}, strikes: {}, last: 'Waiting for the first number...', over: false }
    players.forEach((p) => {
      s.tickets[p.id] = makeTicket()
      s.marks[p.id] = []
    })
    return s
  },
  act(s, pid, d, players, isHost) {
    if (d.k === 'draw' && isHost && !s.over) {
      const left = Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !s.called.includes(n))
      if (!left.length) return
      const n = pick(left)
      s.called.push(n)
      s.last = `Number ${n}`
    } else if (d.k === 'mark') {
      const t = s.tickets[pid].flat()
      if (!t.includes(d.n)) return
      const m = s.marks[pid]
      const i = m.indexOf(d.n)
      if (i >= 0) m.splice(i, 1)
      else m.push(d.n)
    } else if (d.k === 'claim' && PRIZES[d.what] && !s.claims[d.what] && !s.over) {
      const t = s.tickets[pid]
      const all = t.flat().filter(Boolean)
      const ok = (nums) => nums.every((n) => s.called.includes(n))
      let valid = false
      if (d.what === 'early5') valid = all.filter((n) => s.called.includes(n)).length >= 5
      else if (d.what === 'top') valid = ok(t[0].filter(Boolean))
      else if (d.what === 'middle') valid = ok(t[1].filter(Boolean))
      else if (d.what === 'bottom') valid = ok(t[2].filter(Boolean))
      else if (d.what === 'full') valid = ok(all)
      if (valid) {
        s.claims[d.what] = pid
        s.last = `${nameOf(players, pid)} won ${PRIZES[d.what]}! 🎉`
        if (d.what === 'full') s.over = true
      } else {
        s.strikes[pid] = (s.strikes[pid] || 0) + 1
        s.last = `${nameOf(players, pid)} claimed ${PRIZES[d.what]} but it is not valid yet 😅`
      }
    }
  },
  view(s, pid) {
    return { ticket: s.tickets[pid], marks: s.marks[pid], called: s.called, claims: s.claims, last: s.last, over: s.over }
  },
  Board({ v, players, send, isHost }) {
    const [auto, setAuto] = useState(false)
    useEffect(() => {
      if (!auto || !isHost || v.over) return
      const t = setInterval(() => send({ k: 'draw' }), 5000)
      return () => clearInterval(t)
    }, [auto, isHost, v.over])
    const lastN = v.called[v.called.length - 1]
    return (
      <div className="stack">
        <div className="card center pop">
          <div className="callout" key={lastN || 0}>{lastN || '--'}</div>
          <p className="muted">{v.last}</p>
          {isHost && !v.over && (
            <div className="hrow">
              <button className="btn" onClick={() => send({ k: 'draw' })}>Draw number</button>
              <button className={'btn ghost' + (auto ? ' on' : '')} onClick={() => setAuto(!auto)}>{auto ? 'Auto: ON' : 'Auto: off'}</button>
            </div>
          )}
          <p className="muted small">{v.called.length}/90 called</p>
        </div>
        <div className="ticket">
          {v.ticket.map((row, r) =>
            row.map((n, c) => (
              <button
                key={r + '-' + c}
                disabled={!n}
                className={'cell' + (!n ? ' blank' : '') + (v.marks.includes(n) ? ' marked' : '') + (n && v.called.includes(n) ? ' called' : '')}
                onClick={() => send({ k: 'mark', n })}
              >
                {n || ''}
              </button>
            )),
          )}
        </div>
        <div className="card">
          <h3>Claim a prize</h3>
          {Object.entries(PRIZES).map(([k, label]) => (
            <div className="row" key={k}>
              <span>{label}</span>
              {v.claims[k] ? <b>🏆 {nameOf(players, v.claims[k])}</b> : <button className="btn small" onClick={() => send({ k: 'claim', what: k })}>Claim</button>}
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Called numbers</h3>
          <div className="called-list">
            {[...v.called].reverse().map((n) => <span key={n}>{n}</span>)}
          </div>
        </div>
      </div>
    )
  },
}
