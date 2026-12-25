// Pure chess rules + a small alpha-beta AI. Board: array of 64, index 0 = a8 ... 63 = h1.
// Uppercase = white, lowercase = black, '' = empty.
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'
export const isW = (p) => p !== '' && p === p.toUpperCase()
const sq = (r, c) => r * 8 + c
const inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8

export function fromFen(fen = START) {
  const b = []
  for (const ch of fen.split(' ')[0]) {
    if (ch === '/') continue
    if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) b.push('')
    else b.push(ch)
  }
  const parts = fen.split(' ')
  const turn = parts[1] || 'w'
  const c = parts[2] || 'KQkq'
  return { b, turn, castle: { K: c.includes('K'), Q: c.includes('Q'), k: c.includes('k'), q: c.includes('q') }, ep: -1, half: 0, full: 1 }
}
const clone = (s) => ({ ...s, b: [...s.b], castle: { ...s.castle } })

const N_D = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
const K_D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
const B_D = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const R_D = [[-1, 0], [1, 0], [0, -1], [0, 1]]

export function attacked(b, idx, byWhite) {
  const r = Math.floor(idx / 8), c = idx % 8
  const own = (p, t) => p === (byWhite ? t.toUpperCase() : t.toLowerCase())
  const pr = byWhite ? r + 1 : r - 1
  for (const dc of [-1, 1]) if (inb(pr, c + dc) && own(b[sq(pr, c + dc)], 'p')) return true
  for (const [dr, dc] of N_D) if (inb(r + dr, c + dc) && own(b[sq(r + dr, c + dc)], 'n')) return true
  for (const [dr, dc] of K_D) if (inb(r + dr, c + dc) && own(b[sq(r + dr, c + dc)], 'k')) return true
  for (const [dirs, ts] of [[B_D, 'bq'], [R_D, 'rq']])
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc
      while (inb(rr, cc)) {
        const p = b[sq(rr, cc)]
        if (p) {
          if (own(p, ts[0]) || own(p, ts[1])) return true
          break
        }
        rr += dr
        cc += dc
      }
    }
  return false
}
const kingIdx = (b, white) => b.indexOf(white ? 'K' : 'k')
export const inCheck = (s, white = s.turn === 'w') => attacked(s.b, kingIdx(s.b, white), !white)

function pseudo(s) {
  const { b } = s, white = s.turn === 'w', out = []
  const add = (from, to, extra) => out.push({ from, to, ...extra })
  for (let i = 0; i < 64; i++) {
    const p = b[i]
    if (!p || isW(p) !== white) continue
    const r = Math.floor(i / 8), c = i % 8, t = p.toLowerCase()
    if (t === 'p') {
      const dir = white ? -1 : 1, start = white ? 6 : 1, last = white ? 0 : 7
      const push = (to, x) => (inb(Math.floor(to / 8), to % 8) && (Math.floor(to / 8) === last ? ['q', 'r', 'b', 'n'].forEach((pr) => add(i, to, { ...x, promo: pr })) : add(i, to, x)))
      if (inb(r + dir, c) && !b[sq(r + dir, c)]) {
        push(sq(r + dir, c))
        if (r === start && !b[sq(r + 2 * dir, c)]) add(i, sq(r + 2 * dir, c), { dbl: true })
      }
      for (const dc of [-1, 1]) {
        if (!inb(r + dir, c + dc)) continue
        const to = sq(r + dir, c + dc), q = b[to]
        if (q && isW(q) !== white) push(to)
        else if (to === s.ep) add(i, to, { ep: true })
      }
    } else if (t === 'n' || t === 'k') {
      for (const [dr, dc] of t === 'n' ? N_D : K_D) {
        if (!inb(r + dr, c + dc)) continue
        const q = b[sq(r + dr, c + dc)]
        if (!q || isW(q) !== white) add(i, sq(r + dr, c + dc))
      }
      if (t === 'k') {
        const row = white ? 7 : 0
        if (r === row && c === 4 && !attacked(b, i, !white)) {
          const ks = white ? s.castle.K : s.castle.k, qs = white ? s.castle.Q : s.castle.q
          const rook = white ? 'R' : 'r'
          if (ks && b[sq(row, 7)] === rook && !b[sq(row, 5)] && !b[sq(row, 6)] && !attacked(b, sq(row, 5), !white) && !attacked(b, sq(row, 6), !white)) add(i, sq(row, 6), { castle: 'k' })
          if (qs && b[sq(row, 0)] === rook && !b[sq(row, 1)] && !b[sq(row, 2)] && !b[sq(row, 3)] && !attacked(b, sq(row, 3), !white) && !attacked(b, sq(row, 2), !white)) add(i, sq(row, 2), { castle: 'q' })
        }
      }
    } else {
      const dirs = t === 'b' ? B_D : t === 'r' ? R_D : [...B_D, ...R_D]
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc
        while (inb(rr, cc)) {
          const q = b[sq(rr, cc)]
          if (!q) add(i, sq(rr, cc))
          else {
            if (isW(q) !== white) add(i, sq(rr, cc))
            break
          }
          rr += dr
          cc += dc
        }
      }
    }
  }
  return out
}

export function applyMove(s, m) {
  const n = clone(s), white = s.turn === 'w', p = n.b[m.from]
  const cap = n.b[m.to]
  n.b[m.to] = m.promo ? (white ? m.promo.toUpperCase() : m.promo) : p
  n.b[m.from] = ''
  if (m.ep) n.b[m.to + (white ? 8 : -8)] = ''
  if (m.castle) {
    const row = white ? 7 : 0
    if (m.castle === 'k') {
      n.b[sq(row, 5)] = n.b[sq(row, 7)]
      n.b[sq(row, 7)] = ''
    } else {
      n.b[sq(row, 3)] = n.b[sq(row, 0)]
      n.b[sq(row, 0)] = ''
    }
  }
  n.ep = m.dbl ? (m.from + m.to) / 2 : -1
  if (p === 'K') n.castle.K = n.castle.Q = false
  if (p === 'k') n.castle.k = n.castle.q = false
  for (const [i, k] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.from === i || m.to === i) n.castle[k] = false
  n.half = p.toLowerCase() === 'p' || cap ? 0 : s.half + 1
  if (!white) n.full++
  n.turn = white ? 'b' : 'w'
  return n
}

export function legalMoves(s) {
  const white = s.turn === 'w'
  return pseudo(s).filter((m) => !inCheck(applyMove(s, m), white))
}
export function status(s) {
  const moves = legalMoves(s)
  if (!moves.length) return inCheck(s) ? 'mate' : 'stalemate'
  const cnt = {}
  for (const p of s.b) if (p) cnt[p] = (cnt[p] || 0) + 1
  const pieces = Object.keys(cnt).filter((k) => k.toLowerCase() !== 'k')
  if (pieces.length === 0 || (pieces.length === 1 && 'nbNB'.includes(pieces[0]) && cnt[pieces[0]] === 1)) return 'insufficient'
  if (s.half >= 100) return 'fifty'
  return inCheck(s) ? 'check' : 'ok'
}

// ---- AI ----
const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const PST_P = [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0]
const center = (i) => {
  const r = Math.floor(i / 8), c = i % 8
  return 12 - 3 * (Math.abs(3.5 - r) + Math.abs(3.5 - c))
}
function evaluate(s) {
  let v = 0
  for (let i = 0; i < 64; i++) {
    const p = s.b[i]
    if (!p) continue
    const t = p.toLowerCase(), w = isW(p)
    let x = VAL[t]
    if (t === 'p') x += w ? PST_P[i] : PST_P[63 - i - (7 - 2 * (i % 8)) + 0] * 1
    else if (t === 'n' || t === 'b') x += center(i)
    v += w ? x : -x
  }
  return v
}
const order = (s, ms) => ms.map((m) => [m, (s.b[m.to] ? 10 * VAL[s.b[m.to].toLowerCase()] - VAL[s.b[m.from].toLowerCase()] : 0) + (m.promo ? 800 : 0)]).sort((a, b) => b[1] - a[1]).map((x) => x[0])
function search(s, depth, alpha, beta) {
  const moves = legalMoves(s)
  if (!moves.length) return inCheck(s) ? (s.turn === 'w' ? -100000 - depth : 100000 + depth) : 0
  if (depth === 0) return evaluate(s)
  if (s.turn === 'w') {
    let best = -Infinity
    for (const m of order(s, moves)) {
      best = Math.max(best, search(applyMove(s, m), depth - 1, alpha, beta))
      alpha = Math.max(alpha, best)
      if (alpha >= beta) break
    }
    return best
  }
  let best = Infinity
  for (const m of order(s, moves)) {
    best = Math.min(best, search(applyMove(s, m), depth - 1, alpha, beta))
    beta = Math.min(beta, best)
    if (alpha >= beta) break
  }
  return best
}
// level: 1 easy (random-ish), 2 medium (depth 2), 3 hard (depth 3)
export function aiMove(s, level = 2) {
  const moves = legalMoves(s)
  if (!moves.length) return null
  if (level === 1 && Math.random() < 0.5) return moves[Math.floor(Math.random() * moves.length)]
  const depth = level === 3 ? 3 : level === 2 ? 2 : 1
  const white = s.turn === 'w'
  let best = null, bv = white ? -Infinity : Infinity
  for (const m of order(s, moves).sort(() => Math.random() - 0.5)) {
    const v = search(applyMove(s, m), depth - 1, -Infinity, Infinity) + Math.random() * 6
    if (white ? v > bv : v < bv) {
      bv = v
      best = m
    }
  }
  return best
}
export const PIECE = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
// serialisable state for rooms
export const toState = (s) => ({ b: s.b, turn: s.turn, castle: s.castle, ep: s.ep, half: s.half, full: s.full })
