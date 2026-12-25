// English draughts on 8x8. Board: array 64; 'w','W' (white man/king), 'b','B'. Dark squares: (r+c)%2==1.
// White moves up (towards row 0), black moves down. Captures are compulsory (multi-jump supported).
export const initial = () => {
  const b = Array(64).fill('')
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) b[r * 8 + c] = r < 3 ? 'b' : r > 4 ? 'w' : ''
  return b
}
const mine = (p, side) => p && p.toLowerCase() === side
const dirsOf = (p) => (p === 'W' || p === 'B' ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p === 'w' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]])

function jumps(b, i, side, path = [], caps = []) {
  const p = b[i], r = Math.floor(i / 8), c = i % 8, out = []
  for (const [dr, dc] of dirsOf(p)) {
    const mr = r + dr, mc = c + dc, tr = r + 2 * dr, tc = c + 2 * dc
    if (tr < 0 || tr > 7 || tc < 0 || tc > 7) continue
    const mi = mr * 8 + mc, ti = tr * 8 + tc
    const q = b[mi]
    if (q && !mine(q, side) && !b[ti] && !caps.includes(mi)) {
      const crown = (side === 'w' && tr === 0) || (side === 'b' && tr === 7)
      const nb = [...b]
      nb[i] = ''
      nb[mi] = ''
      nb[ti] = crown ? p.toUpperCase() : p
      const more = crown && p === p.toLowerCase() ? [] : jumps(nb, ti, side, [...path, ti], [...caps, mi])
      if (more.length) out.push(...more)
      else out.push({ from: path.length ? null : i, path: [...path, ti], caps: [...caps, mi] })
    }
  }
  return out
}
// move = { from, path:[squares...], caps:[captured squares] }
export function legalMoves(b, side) {
  const caps = [], steps = []
  for (let i = 0; i < 64; i++) {
    if (!mine(b[i], side)) continue
    for (const j of jumps(b, i, side)) caps.push({ from: i, path: j.path, caps: j.caps })
    const r = Math.floor(i / 8), c = i % 8
    for (const [dr, dc] of dirsOf(b[i])) {
      const tr = r + dr, tc = c + dc
      if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && !b[tr * 8 + tc]) steps.push({ from: i, path: [tr * 8 + tc], caps: [] })
    }
  }
  return caps.length ? caps : steps
}
export function applyMove(b, m) {
  const n = [...b]
  let p = n[m.from]
  n[m.from] = ''
  for (const c of m.caps) n[c] = ''
  const to = m.path[m.path.length - 1]
  const tr = Math.floor(to / 8)
  if ((p === 'w' && tr === 0) || (p === 'b' && tr === 7)) p = p.toUpperCase()
  n[to] = p
  return n
}
export const winnerOf = (b, side) => (legalMoves(b, side).length ? null : side === 'w' ? 'b' : 'w') // side = player to move
const score = (b) => {
  let v = 0
  for (let i = 0; i < 64; i++) {
    const p = b[i]
    if (!p) continue
    const r = Math.floor(i / 8)
    const x = p === 'W' || p === 'B' ? 175 : 100 + (p === 'w' ? 7 - r : r) * 3
    v += p.toLowerCase() === 'b' ? x : -x
  }
  return v
}
// AI plays black. Returns a move.
export function aiMove(b, level = 2) {
  const ms = legalMoves(b, 'b')
  if (!ms.length) return null
  if (level === 1 && Math.random() < 0.5) return ms[Math.floor(Math.random() * ms.length)]
  const depth = level === 3 ? 6 : level === 2 ? 4 : 2
  const ab = (bd, d, side, a, be) => {
    const m = legalMoves(bd, side)
    if (!m.length) return side === 'b' ? -9999 - d : 9999 + d
    if (d === 0) return score(bd)
    if (side === 'b') {
      let best = -Infinity
      for (const x of m) {
        best = Math.max(best, ab(applyMove(bd, x), d - 1, 'w', a, be))
        a = Math.max(a, best)
        if (a >= be) break
      }
      return best
    }
    let best = Infinity
    for (const x of m) {
      best = Math.min(best, ab(applyMove(bd, x), d - 1, 'b', a, be))
      be = Math.min(be, best)
      if (a >= be) break
    }
    return best
  }
  let best = null, bv = -Infinity
  for (const m of [...ms].sort(() => Math.random() - 0.5)) {
    const v = ab(applyMove(b, m), depth - 1, 'w', -Infinity, Infinity) + Math.random() * 3
    if (v > bv) {
      bv = v
      best = m
    }
  }
  return best
}
