const shuffle = (a) => {
  const x = [...a]
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[x[i], x[j]] = [x[j], x[i]]
  }
  return x
}
const ok = (g, i, n) => {
  const r = Math.floor(i / 9), c = i % 9
  for (let k = 0; k < 9; k++) {
    if (g[r * 9 + k] === n || g[k * 9 + c] === n) return false
  }
  const br = r - (r % 3), bc = c - (c % 3)
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (g[(br + a) * 9 + bc + b] === n) return false
  return true
}
function fill(g) {
  const i = g.indexOf(0)
  if (i < 0) return true
  for (const n of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (ok(g, i, n)) {
      g[i] = n
      if (fill(g)) return true
      g[i] = 0
    }
  }
  return false
}
// counts solutions up to limit (picks the cell with fewest candidates)
export function countSolutions(g, limit = 2) {
  let best = -1, bc = null
  for (let i = 0; i < 81; i++) {
    if (g[i]) continue
    const c = []
    for (let n = 1; n <= 9; n++) if (ok(g, i, n)) c.push(n)
    if (!c.length) return 0
    if (!bc || c.length < bc.length) {
      best = i
      bc = c
      if (c.length === 1) break
    }
  }
  if (best < 0) return 1
  let total = 0
  for (const n of bc) {
    g[best] = n
    total += countSolutions(g, limit - total)
    g[best] = 0
    if (total >= limit) break
  }
  return total
}
// level: 0 easy (~40 clues), 1 medium (~32), 2 hard (~27)
export function makePuzzle(level = 0) {
  const sol = Array(81).fill(0)
  fill(sol)
  const clues = [40, 33, 28][level]
  const puz = [...sol]
  let left = 81
  for (const i of shuffle([...Array(81).keys()])) {
    if (left <= clues) break
    const keep = puz[i]
    puz[i] = 0
    if (countSolutions([...puz], 2) !== 1) puz[i] = keep
    else left--
  }
  return { puz, sol }
}
