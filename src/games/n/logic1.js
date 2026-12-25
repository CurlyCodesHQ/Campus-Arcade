// Pure logic for the sorting / path / grid puzzles (no UI), tested in node.
import { rnd, shuffle } from './rng.js'
export { rnd, shuffle }

/* ---- sort (Water Sort: move a run; Nuts and Bolts: move one) ---- */
export function sortMove(t, a, b, cap, mode) {
  if (a === b || !t[a].length) return null
  const top = t[a][t[a].length - 1]
  if (t[b].length >= cap) return null
  if (t[b].length && t[b][t[b].length - 1] !== top) return null
  let n = 1
  if (mode === 'run') while (n < t[a].length && t[a][t[a].length - 1 - n] === top && t[b].length + n < cap) n++
  const nt = t.map((x) => [...x])
  for (let i = 0; i < n; i++) nt[b].push(nt[a].pop())
  return nt
}
export const sortDone = (t, cap) => t.every((x) => x.length === 0 || (x.length === cap && x.every((v) => v === x[0])))
export function sortSolve(t, cap, mode, limit = 40000) {
  const seen = new Set()
  let nodes = 0
  const key = (s) => s.map((x) => x.join('.')).sort().join('|')
  const go = (s, d) => {
    if (sortDone(s, cap)) return true
    if (++nodes > limit) return false
    const k = key(s)
    if (seen.has(k)) return false
    seen.add(k)
    for (let a = 0; a < s.length; a++) {
      if (!s[a].length || s[a].every((v) => v === s[a][0]) && s[a].length === cap) continue
      for (let b = 0; b < s.length; b++) {
        if (s[b].length === 0 && s[a].every((v) => v === s[a][0])) continue
        const n = sortMove(s, a, b, cap, mode)
        if (n && go(n, d + 1)) return true
      }
    }
    return false
  }
  return go(t, 0)
}
export function makeSort(k, mode, cap = 4, empties = 2) {
  for (let tries = 0; tries < 60; tries++) {
    const units = shuffle(Array.from({ length: k * cap }, (_, i) => Math.floor(i / cap)))
    const t = Array.from({ length: k + empties }, (_, i) => (i < k ? units.slice(i * cap, (i + 1) * cap) : []))
    if (sortDone(t, cap)) continue
    if (sortSolve(t, cap, mode)) return t
  }
  // fallback: trivially solvable
  return Array.from({ length: k + empties }, (_, i) => (i < k - 1 ? Array(cap).fill(i) : i === k - 1 ? [...Array(cap - 1).fill(i), 0] : []))
}

/* ---- Block Fill: walk through every open cell exactly once ---- */
export function makeFill(n, rng = Math.random) {
  for (let tries = 0; tries < 200; tries++) {
    const want = Math.floor(n * n * 0.7)
    let cur = rnd(n * n, rng)
    const path = [cur]
    const used = new Set(path)
    const nb = (c) => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dr, dc]) => [Math.floor(c / n) + dr, (c % n) + dc]).filter(([r, q]) => r >= 0 && q >= 0 && r < n && q < n).map(([r, q]) => r * n + q).filter((x) => !used.has(x))
    for (;;) {
      const o = nb(cur)
      if (!o.length) break
      o.sort((a, b) => nb(a).length - nb(b).length + (rng() - 0.5) * 1.5)
      cur = o[0]; used.add(cur); path.push(cur)
    }
    if (path.length >= want) return { n, open: [...used].sort((a, b) => a - b), start: path[0], solution: path }
  }
  const path = Array.from({ length: n * n }, (_, i) => { const r = Math.floor(i / n); return r * n + (r % 2 ? n - 1 - (i % n) : i % n) })
  return { n, open: path.slice().sort((a, b) => a - b), start: path[0], solution: path }
}
export const fillAdj = (n, a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs((a % n) - (b % n)) === 1
export const fillSolved = (g, path) => path.length === g.open.length && new Set(path).size === path.length && path.every((c, i) => g.open.includes(c) && (i === 0 || fillAdj(g.n, path[i - 1], c)))

/* ---- Color Connect (flow) ---- */
export function makeFlow(n, k, rng = Math.random) {
  for (let tries = 0; tries < 300; tries++) {
    const used = new Set()
    const paths = []
    const free = (r, c) => r >= 0 && c >= 0 && r < n && c < n && !used.has(r * n + c)
    let ok = true
    for (let p = 0; p < k && ok; p++) {
      let start = -1
      for (let a = 0; a < 40; a++) { const s = rnd(n * n, rng); if (!used.has(s)) { start = s; break } }
      if (start < 0) { ok = false; break }
      const path = [start]
      used.add(start)
      const target = 3 + rnd(Math.max(2, Math.floor((n * n) / k) - 1), rng)
      while (path.length < target) {
        const c = path[path.length - 1]
        const o = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dr, dc]) => [Math.floor(c / n) + dr, (c % n) + dc]).filter(([r, q]) => free(r, q)).map(([r, q]) => r * n + q)
        if (!o.length) break
        const x = o[rnd(o.length, rng)]
        path.push(x); used.add(x)
      }
      if (path.length < 3) ok = false
      paths.push(path)
    }
    if (ok) return { n, pairs: paths.map((p) => [p[0], p[p.length - 1]]), solution: paths }
  }
  return { n: 3, pairs: [[0, 2], [3, 5], [6, 8]], solution: [[0, 1, 2], [3, 4, 5], [6, 7, 8]] }
}
export const flowSolved = (g, paths) => g.pairs.every(([a, b], i) => { const p = paths[i] || []; return p.length > 1 && ((p[0] === a && p[p.length - 1] === b) || (p[0] === b && p[p.length - 1] === a)) })

/* ---- Cross Sums ---- */
export function makeCross(n, rng = Math.random) {
  const g = Array.from({ length: n * n }, () => 1 + rnd(9, rng))
  const keep = Array.from({ length: n * n }, () => rng() < 0.55)
  const rows = Array.from({ length: n }, (_, r) => g.reduce((s, v, i) => s + (Math.floor(i / n) === r && keep[i] ? v : 0), 0))
  const cols = Array.from({ length: n }, (_, c) => g.reduce((s, v, i) => s + (i % n === c && keep[i] ? v : 0), 0))
  return { n, g, rows, cols, keep }
}
export const crossSolved = (p, removed) => {
  const n = p.n
  for (let r = 0; r < n; r++) if (p.g.reduce((s, v, i) => s + (Math.floor(i / n) === r && !removed[i] ? v : 0), 0) !== p.rows[r]) return false
  for (let c = 0; c < n; c++) if (p.g.reduce((s, v, i) => s + (i % n === c && !removed[i] ? v : 0), 0) !== p.cols[c]) return false
  return true
}

/* ---- Matching Numbers (number match) ---- */
export const startNums = () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 1, 1, 2, 1, 3, 1, 4, 1, 5, 1, 6, 1, 7, 1, 8, 1, 9]
export function canPair(g, i, j, w = 9) {
  if (i === j || g[i] == null || g[j] == null) return false
  if (!(g[i] === g[j] || g[i] + g[j] === 10)) return false
  const [a, b] = i < j ? [i, j] : [j, i]
  let clear = true
  for (let k = a + 1; k < b; k++) if (g[k] != null) { clear = false; break }
  if (clear) return true // reading order (wraps across rows)
  if (a % w === b % w) { clear = true; for (let k = a + w; k < b; k += w) if (g[k] != null) { clear = false; break }; return clear }
  return false
}
export function findPair(g, w = 9) {
  for (let i = 0; i < g.length; i++) if (g[i] != null) for (let j = i + 1; j < g.length; j++) if (g[j] != null && canPair(g, i, j, w)) return [i, j]
  return null
}
export const addNums = (g) => [...g, ...g.filter((v) => v != null)]

/* ---- Pointers (arrow puzzle) ---- */
const D = [[-1, 0], [0, 1], [1, 0], [0, -1]] // up right down left
export const DIRS = D
export function makePointers(n, density = 0.75, rng = Math.random) {
  const cells = shuffle(Array.from({ length: n * n }, (_, i) => i), rng).filter(() => rng() < density)
  const order = new Map(cells.map((c, i) => [c, i]))
  const arrows = {}
  cells.forEach((c, i) => {
    const opts = []
    for (let d = 0; d < 4; d++) {
      let r = Math.floor(c / n) + D[d][0], q = (c % n) + D[d][1], good = true
      while (r >= 0 && q >= 0 && r < n && q < n) { const o = order.get(r * n + q); if (o != null && o > i) { good = false; break } r += D[d][0]; q += D[d][1] }
      if (good) opts.push(d)
    }
    if (opts.length) arrows[c] = opts[rnd(opts.length, rng)]
  })
  return { n, arrows }
}
export const rayFree = (n, arrows, c) => {
  const d = arrows[c]
  let r = Math.floor(c / n) + D[d][0], q = (c % n) + D[d][1]
  while (r >= 0 && q >= 0 && r < n && q < n) { if (arrows[r * n + q] != null) return false; r += D[d][0]; q += D[d][1] }
  return true
}
export function pointersSolvable(n, arrows) {
  const a = { ...arrows }
  let moved = true
  while (moved) { moved = false; for (const c of Object.keys(a)) if (rayFree(n, a, +c)) { delete a[c]; moved = true } }
  return Object.keys(a).length === 0
}

/* ---- Petdoku (6x6 sudoku, boxes 2 rows x 3 cols) ---- */
const ok6 = (g, i, v) => {
  const r = Math.floor(i / 6), c = i % 6
  for (let k = 0; k < 6; k++) if (g[r * 6 + k] === v || g[k * 6 + c] === v) return false
  const br = r - (r % 2), bc = c - (c % 3)
  for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) if (g[(br + a) * 6 + bc + b] === v) return false
  return true
}
export function solve6(g, max = 2, rng = null) {
  let count = 0, first = null
  const go = () => {
    const i = g.indexOf(0)
    if (i < 0) { count++; if (!first) first = [...g]; return count >= max }
    const vs = rng ? shuffle([1, 2, 3, 4, 5, 6], rng) : [1, 2, 3, 4, 5, 6]
    for (const v of vs) if (ok6(g, i, v)) { g[i] = v; if (go()) { g[i] = 0; return true } g[i] = 0 }
    return false
  }
  go()
  return { count, first }
}
export function makePetdoku(holes, rng = Math.random) {
  const sol = solve6(Array(36).fill(0), 1, rng).first
  const puz = [...sol]
  for (const i of shuffle(Array.from({ length: 36 }, (_, i) => i), rng)) {
    if (puz.filter((x) => !x).length >= holes) break
    const keep = puz[i]; puz[i] = 0
    if (solve6([...puz], 2).count !== 1) puz[i] = keep
  }
  return { puz, sol }
}

/* ---- Maze Paint (slide until a wall, paint every cell) ---- */
export function slideTo(n, blocked, pos, d) {
  let r = Math.floor(pos / n), c = pos % n
  const path = []
  for (;;) {
    const nr = r + D[d][0], nc = c + D[d][1]
    if (nr < 0 || nc < 0 || nr >= n || nc >= n || blocked.has(nr * n + nc)) break
    r = nr; c = nc; path.push(r * n + c)
  }
  return path
}
export function solvePaint(n, blocked, start, limit = 300000) {
  const total = n * n - blocked.size
  const seen = new Set()
  let nodes = 0
  const go = (pos, painted) => {
    if (painted.size === total) return true
    if (++nodes > limit) return false
    const k = pos + ':' + [...painted].sort((a, b) => a - b).join(',')
    if (seen.has(k)) return false
    seen.add(k)
    for (let d = 0; d < 4; d++) {
      const p = slideTo(n, blocked, pos, d)
      if (!p.length) continue
      const np = new Set(painted)
      p.forEach((x) => np.add(x))
      if (go(p[p.length - 1], np)) return true
    }
    return false
  }
  return go(start, new Set([start]))
}
export function makePaint(n, rng = Math.random) {
  for (let t = 0; t < 200; t++) {
    const blocked = new Set()
    const nb = 2 + rnd(Math.max(2, Math.floor(n * n * 0.16)), rng)
    while (blocked.size < nb) blocked.add(rnd(n * n, rng))
    const free = Array.from({ length: n * n }, (_, i) => i).filter((i) => !blocked.has(i))
    const start = free[rnd(free.length, rng)]
    if (solvePaint(n, blocked, start, 60000)) return { n, blocked, start }
  }
  return { n, blocked: new Set(), start: 0 }
}
