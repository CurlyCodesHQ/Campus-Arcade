// ---- Ludo logic. Each token: -1 in yard, 0..50 on the ring, 51..55 home column, 56 finished ----
export const seatsFor = (n) => (n === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, n))
export const RING = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0],
]
export const HOMECOL = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
]
export const YARD = [
  [[2, 2], [2, 4], [4, 2], [4, 4]],
  [[2, 10], [2, 12], [4, 10], [4, 12]],
  [[10, 10], [10, 12], [12, 10], [12, 12]],
  [[10, 2], [10, 4], [12, 2], [12, 4]],
]
export const SAFE = new Set([0, 13, 26, 39, 8, 21, 34, 47])
export const absOf = (seat, r) => (seat * 13 + r) % 52
export const cellOf = (seat, r, k) => (r < 0 ? YARD[seat][k] : r <= 50 ? RING[absOf(seat, r)] : r < 56 ? HOMECOL[seat][r - 51] : [7, 7])
// which tokens (indices) may move with this roll
export function ludoMovable(tokens, roll) {
  const out = []
  tokens.forEach((r, k) => {
    if (r === 56) return
    if (r === -1) roll === 6 && out.push(k)
    else if (r + roll <= 56) out.push(k)
  })
  return out
}
// returns captured [{seat,k}] list after moving token k of seat
export function ludoMove(all, seat, k, roll) {
  const t = all[seat]
  const to = t[k] === -1 ? 0 : t[k] + roll
  t[k] = to
  const caps = []
  if (to <= 50 && !SAFE.has(absOf(seat, to))) {
    for (const sd of Object.keys(all)) {
      if (+sd === seat) continue
      all[sd].forEach((r, j) => {
        if (r >= 0 && r <= 50 && absOf(+sd, r) === absOf(seat, to)) {
          all[sd][j] = -1
          caps.push({ seat: +sd, k: j })
        }
      })
    }
  }
  return caps
}
// ---- Snakes and Ladders ----
export const SNAKES = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 }
export const LADDERS = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 }
export const slStep = (pos, roll) => {
  if (pos + roll > 100) return { pos, jump: null }
  let p = pos + roll
  let jump = null
  if (SNAKES[p]) jump = { from: p, to: SNAKES[p], type: 'snake' }
  else if (LADDERS[p]) jump = { from: p, to: LADDERS[p], type: 'ladder' }
  return { pos: jump ? jump.to : p, jump }
}
