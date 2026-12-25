// Pure rules for Reversi, Mancala, Dots and Boxes, Battleship placement.
// ---- Reversi: b[64] 0 empty, 1 black, 2 white ----
const D8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
export const rvStart = () => {
  const b = Array(64).fill(0)
  b[27] = 2; b[28] = 1; b[35] = 1; b[36] = 2
  return b
}
export function rvFlips(b, i, p) {
  if (b[i]) return []
  const r = Math.floor(i / 8), c = i % 8, out = []
  for (const [dr, dc] of D8) {
    const line = []
    let rr = r + dr, cc = c + dc
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === 3 - p) {
      line.push(rr * 8 + cc)
      rr += dr
      cc += dc
    }
    if (line.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === p) out.push(...line)
  }
  return out
}
export const rvMoves = (b, p) => b.map((_, i) => i).filter((i) => rvFlips(b, i, p).length)
export const rvPlay = (b, i, p) => {
  const f = rvFlips(b, i, p)
  if (!f.length) return null
  const n = [...b]
  n[i] = p
  f.forEach((x) => (n[x] = p))
  return n
}
// ---- Mancala: pits 0-5 = A, 6 = A store, 7-12 = B, 13 = B store ----
export const mcStart = () => [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]
// returns { pits, again, over } ; side 0 = A, 1 = B ; pit index must belong to side and be non-empty
export function mcSow(pits0, pit, side) {
  const pits = [...pits0]
  const store = side === 0 ? 6 : 13, skip = side === 0 ? 13 : 6
  if (pit < (side ? 7 : 0) || pit > (side ? 12 : 5) || !pits[pit]) return null
  let n = pits[pit], i = pit
  pits[pit] = 0
  while (n > 0) {
    i = (i + 1) % 14
    if (i === skip) continue
    pits[i]++
    n--
  }
  const mineSide = side === 0 ? i <= 5 : i >= 7 && i <= 12
  if (mineSide && pits[i] === 1 && pits[12 - i]) {
    pits[store] += pits[i] + pits[12 - i]
    pits[i] = 0
    pits[12 - i] = 0
  }
  const aEmpty = pits.slice(0, 6).every((x) => !x), bEmpty = pits.slice(7, 13).every((x) => !x)
  const over = aEmpty || bEmpty
  if (over) {
    pits[6] += pits.slice(0, 6).reduce((a, b) => a + b, 0)
    pits[13] += pits.slice(7, 13).reduce((a, b) => a + b, 0)
    for (let k = 0; k < 14; k++) if (k !== 6 && k !== 13) pits[k] = 0
  }
  return { pits, again: i === store && !over, over }
}
// ---- Dots and Boxes: 5x5 boxes. h[r*5+c] r 0..5 c 0..4 ; v[r*6+c] r 0..4 c 0..5 ----
export const DB = 5
export const dbBoxSides = (h, v, r, c) => [h[r * DB + c], h[(r + 1) * DB + c], v[r * (DB + 1) + c], v[r * (DB + 1) + c + 1]]
// kind 'h'|'v', idx. returns number of boxes completed (and marks owners)
export function dbDraw(s, kind, idx, pid) {
  const arr = kind === 'h' ? s.h : s.v
  if (arr[idx]) return -1
  arr[idx] = pid
  let got = 0
  for (let r = 0; r < DB; r++)
    for (let c = 0; c < DB; c++)
      if (!s.box[r * DB + c] && dbBoxSides(s.h, s.v, r, c).every(Boolean)) {
        s.box[r * DB + c] = pid
        got++
      }
  return got
}
// ---- Battleship ----
export const SHIPS = [5, 4, 3, 3, 2]
export function randomFleet() {
  const taken = new Set(), ships = []
  for (const len of SHIPS) {
    for (;;) {
      const horiz = Math.random() < 0.5
      const r = Math.floor(Math.random() * (horiz ? 10 : 10 - len + 1)), c = Math.floor(Math.random() * (horiz ? 10 - len + 1 : 10))
      const cells = Array.from({ length: len }, (_, k) => (horiz ? r * 10 + c + k : (r + k) * 10 + c))
      if (cells.some((x) => taken.has(x))) continue
      cells.forEach((x) => taken.add(x))
      ships.push(cells)
      break
    }
  }
  return ships
}
