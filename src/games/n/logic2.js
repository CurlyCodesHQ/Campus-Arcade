import { rnd, shuffle } from './rng.js'

/* ---- Word Finder ---- */
export const WORDS = ['CAMPUS', 'LIBRARY', 'COFFEE', 'LECTURE', 'EXAM', 'NOTES', 'DORM', 'CLASS', 'STUDY', 'PIZZA', 'GAMES', 'MUSIC', 'FRIEND', 'SPORTS', 'PROJECT', 'CANTEEN', 'LAPTOP', 'BOOKS', 'PENCIL', 'SCHOOL', 'TEAM', 'QUIZ', 'GRADE', 'DEGREE', 'CLUB', 'PARTY', 'RELAX', 'LUNCH', 'BREAK', 'SMILE', 'TRAVEL', 'ROBOT', 'ORBIT', 'RIVER', 'TIGER', 'MANGO', 'LEMON', 'CLOUD', 'STORM', 'BRIDGE']
const DIR8 = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]
export function makeWords(n, count, hard, rng = Math.random) {
  const dirs = hard ? DIR8 : DIR8.slice(0, 4)
  for (let t = 0; t < 50; t++) {
    const g = Array(n * n).fill('')
    const placed = []
    for (const w of shuffle(WORDS.filter((x) => x.length <= n), rng)) {
      if (placed.length >= count) break
      for (let a = 0; a < 40; a++) {
        const [dr, dc] = dirs[rnd(dirs.length, rng)]
        const r = rnd(n, rng), c = rnd(n, rng)
        const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1)
        if (er < 0 || ec < 0 || er >= n || ec >= n) continue
        let ok = true
        for (let i = 0; i < w.length; i++) { const v = g[(r + dr * i) * n + c + dc * i]; if (v && v !== w[i]) { ok = false; break } }
        if (!ok) continue
        for (let i = 0; i < w.length; i++) g[(r + dr * i) * n + c + dc * i] = w[i]
        placed.push({ w, a: r * n + c, b: er * n + ec })
        break
      }
    }
    if (placed.length >= count) {
      for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = 'ABCDEFGHIJKLMNOPRSTUW'[rnd(21, rng)]
      return { n, g, words: placed }
    }
  }
  return null
}
// letters on the straight line between a and b, or null if not straight
export function lineCells(n, a, b) {
  const r1 = Math.floor(a / n), c1 = a % n, r2 = Math.floor(b / n), c2 = b % n
  const dr = r2 - r1, dc = c2 - c1
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null
  const len = Math.max(Math.abs(dr), Math.abs(dc))
  const sr = Math.sign(dr), sc = Math.sign(dc)
  return Array.from({ length: len + 1 }, (_, i) => (r1 + sr * i) * n + c1 + sc * i)
}
export const wordAt = (p, cells) => { const s = cells.map((i) => p.g[i]).join(''); return p.words.find((x) => x.w === s || x.w === [...s].reverse().join('')) }

/* ---- Escape (unblock) ---- */
// car: {r,c,len,h}  red car is index 0, row 2, horizontal, len 2. board 6x6, exit on right.
const occ = (cars) => { const o = new Set(); cars.forEach((k) => { for (let i = 0; i < k.len; i++) o.add(k.h ? k.r * 6 + k.c + i : (k.r + i) * 6 + k.c) }); return o }
export function carMoves(cars) {
  const o = occ(cars), out = []
  cars.forEach((k, idx) => {
    for (const s of [-1, 1]) {
      for (let step = 1; step < 6; step++) {
        const nr = k.h ? k.r : k.r + s * step, nc = k.h ? k.c + s * step : k.c
        const cell = k.h ? (s > 0 ? nr * 6 + nc + k.len - 1 : nr * 6 + nc) : (s > 0 ? (nr + k.len - 1) * 6 + nc : nr * 6 + nc)
        if ((k.h && (nc < 0 || nc + k.len > 6)) || (!k.h && (nr < 0 || nr + k.len > 6)) || o.has(cell)) break
        out.push([idx, k.h ? nc : nr])
      }
    }
  })
  return out
}
export const carsWon = (cars) => cars[0].c + cars[0].len === 6
const ckey = (cars) => cars.map((k) => (k.h ? k.c : k.r)).join('')
export function carSolveLen(cars) {
  let frontier = [cars]
  const seen = new Set([ckey(cars)])
  for (let d = 0; frontier.length && d < 80; d++) {
    const nxt = []
    for (const s of frontier) {
      if (carsWon(s)) return d
      for (const [i, pos] of carMoves(s)) {
        const n = s.map((k, j) => (j === i ? (k.h ? { ...k, c: pos } : { ...k, r: pos }) : k))
        const key = ckey(n)
        if (!seen.has(key)) { seen.add(key); nxt.push(n) }
      }
    }
    frontier = nxt
  }
  return -1
}
export function makeEscape(minMoves, rng = Math.random) {
  for (let t = 0; t < 4000; t++) {
    const cars = [{ r: 2, c: rnd(3, rng), len: 2, h: true }]
    const o = occ(cars)
    const target = 6 + rnd(5, rng)
    for (let a = 0; a < 60 && cars.length < target; a++) {
      const h = rng() < 0.5, len = rng() < 0.75 ? 2 : 3
      const r = rnd(h ? 6 : 7 - len, rng), c = rnd(h ? 7 - len : 6, rng)
      if (h && r === 2) continue
      const cells = Array.from({ length: len }, (_, i) => (h ? r * 6 + c + i : (r + i) * 6 + c))
      if (cells.some((x) => o.has(x))) continue
      cells.forEach((x) => o.add(x))
      cars.push({ r, c, len, h })
    }
    const len = carSolveLen(cars)
    if (len >= minMoves && cars.length >= 6) return { cars, best: len }
  }
  return { cars: [{ r: 2, c: 0, len: 2, h: true }, { r: 1, c: 3, len: 2, h: false }], best: 4 }
}

/* ---- Tap Match (Onet-style link: connect two equal tiles with up to 2 bends) ---- */
// grid is padded: (R+2) x (C+2), null = empty
export function linkable(g, W, a, b) {
  if (a === b || g[a] == null || g[a] !== g[b]) return false
  const H = g.length / W
  const free = (i) => g[i] == null || i === a || i === b
  const ar = Math.floor(a / W), ac = a % W, br = Math.floor(b / W), bc = b % W
  const line = (r1, c1, r2, c2) => {
    if (r1 !== r2 && c1 !== c2) return false
    const dr = Math.sign(r2 - r1), dc = Math.sign(c2 - c1)
    let r = r1, c = c1
    while (r !== r2 || c !== c2) { r += dr; c += dc; if (!(r === r2 && c === c2) && g[r * W + c] != null) return false }
    return true
  }
  if (line(ar, ac, br, bc)) return true
  if (g[ar * W + bc] == null && line(ar, ac, ar, bc) && line(ar, bc, br, bc)) return true
  if (g[br * W + ac] == null && line(ar, ac, br, ac) && line(br, ac, br, bc)) return true
  for (let r = 0; r < H; r++) if (g[r * W + ac] == null && g[r * W + bc] == null && line(ar, ac, r, ac) && line(r, ac, r, bc) && line(r, bc, br, bc)) return true
  for (let c = 0; c < W; c++) if (g[ar * W + c] == null && g[br * W + c] == null && line(ar, ac, ar, c) && line(ar, c, br, c) && line(br, c, br, bc)) return true
  return false
}
export function makeTiles(R, C, kinds, rng = Math.random) {
  const vals = shuffle(Array.from({ length: R * C }, (_, i) => Math.floor(i / 2) % kinds), rng)
  const W = C + 2, g = Array((R + 2) * W).fill(null)
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) g[(r + 1) * W + c + 1] = vals[r * C + c]
  return { g, W }
}
export function findLink(g, W) {
  for (let a = 0; a < g.length; a++) if (g[a] != null) for (let b = a + 1; b < g.length; b++) if (linkable(g, W, a, b)) return [a, b]
  return null
}
export function reshuffle(g, W, rng = Math.random) {
  const idx = g.map((v, i) => (v != null ? i : -1)).filter((i) => i >= 0)
  for (let t = 0; t < 30; t++) {
    const v = shuffle(idx.map((i) => g[i]), rng)
    const n = [...g]
    idx.forEach((i, k) => (n[i] = v[k]))
    if (findLink(n, W)) return n
  }
  return g
}

/* ---- Color Blocks (tap groups, gravity) ---- */
export function groupAt(g, R, C, i) {
  if (g[i] == null) return []
  const col = g[i], seen = new Set([i]), q = [i]
  while (q.length) {
    const x = q.pop(), r = Math.floor(x / C), c = x % C
    for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const nr = r + dr, nc = c + dc, k = nr * C + nc
      if (nr >= 0 && nc >= 0 && nr < R && nc < C && !seen.has(k) && g[k] === col) { seen.add(k); q.push(k) }
    }
  }
  return [...seen]
}
export function popGroup(g, R, C, grp) {
  const n = [...g]
  grp.forEach((i) => (n[i] = null))
  let cols = []
  for (let c = 0; c < C; c++) { const col = []; for (let r = R - 1; r >= 0; r--) if (n[r * C + c] != null) col.push(n[r * C + c]); cols.push(col) }
  cols = cols.filter((c) => c.length)
  const out = Array(R * C).fill(null)
  cols.forEach((col, c) => col.forEach((v, k) => (out[(R - 1 - k) * C + c] = v)))
  return out
}
export const blastMoves = (g, R, C) => g.some((v, i) => v != null && groupAt(g, R, C, i).length > 1)
export const blastScore = (n) => n * (n - 1)

/* ---- Wooden Blocks (10x10, 3 pieces) ---- */
export const PIECES = [
  [[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
  [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [1, 2]], [[0, 0], [0, 1], [0, 2], [1, 0]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 2], [1, 0], [1, 1], [1, 2]], [[0, 0], [0, 1], [1, 0], [1, 1], [0, 2]],
]
export const BN = 10
export const canPlace = (b, p, r, c) => p.every(([dr, dc]) => r + dr >= 0 && c + dc >= 0 && r + dr < BN && c + dc < BN && !b[(r + dr) * BN + c + dc])
export function placePiece(b, p, r, c, color) {
  const n = [...b]
  p.forEach(([dr, dc]) => (n[(r + dr) * BN + c + dc] = color))
  const rows = [], cols = []
  for (let i = 0; i < BN; i++) { if (Array.from({ length: BN }, (_, k) => n[i * BN + k]).every(Boolean)) rows.push(i); if (Array.from({ length: BN }, (_, k) => n[k * BN + i]).every(Boolean)) cols.push(i) }
  rows.forEach((r2) => { for (let k = 0; k < BN; k++) n[r2 * BN + k] = 0 })
  cols.forEach((c2) => { for (let k = 0; k < BN; k++) n[k * BN + c2] = 0 })
  return { b: n, lines: rows.length + cols.length, gained: p.length + (rows.length + cols.length) * 10 * (rows.length + cols.length) }
}
export const canPlaceAnywhere = (b, p) => { for (let r = 0; r < BN; r++) for (let c = 0; c < BN; c++) if (canPlace(b, p, r, c)) return true; return false }
export const dealPieces = (rng = Math.random) => Array.from({ length: 3 }, () => rnd(PIECES.length, rng))

/* ---- Number Merge (drop into columns) ---- */
export const NM_COLS = 5, NM_ROWS = 7
export function dropNum(cols, c, v) {
  if (cols[c].length >= NM_ROWS && cols[c][cols[c].length - 1] !== v) return null
  const n = cols.map((x) => [...x])
  n[c].push(v)
  let gained = 0
  while (n[c].length >= 2 && n[c][n[c].length - 1] === n[c][n[c].length - 2]) { const x = n[c].pop() * 2; n[c].pop(); n[c].push(x); gained += x }
  return { cols: n, gained }
}
export const nmStuck = (cols, v) => cols.every((_, c) => dropNum(cols, c, v) == null)
export const nextNum = (cols, rng = Math.random) => { const mx = Math.max(2, ...cols.flat()); const pool = [2, 2, 4, 4, 8, 16, 32].filter((x) => x <= Math.max(8, mx / 2)); return pool[rnd(pool.length, rng)] }

/* ---- Number Connect (chain equal neighbours) ---- */
export const NC = 5
export function chainValid(g, chain) {
  if (chain.length < 2) return false
  const v = g[chain[0]]
  return chain.every((i, k) => g[i] === v && (k === 0 || (Math.abs(Math.floor(i / NC) - Math.floor(chain[k - 1] / NC)) <= 1 && Math.abs((i % NC) - (chain[k - 1] % NC)) <= 1 && i !== chain[k - 1]))) && new Set(chain).size === chain.length
}
export function collapse(g, chain, rng = Math.random) {
  const v = g[chain[0]], sum = v * chain.length
  const res = Math.pow(2, Math.round(Math.log2(sum)))
  const last = chain[chain.length - 1]
  const n = [...g]
  chain.forEach((i) => (n[i] = null))
  n[last] = res
  // fall down in each column
  for (let c = 0; c < NC; c++) {
    const col = []
    for (let r = NC - 1; r >= 0; r--) if (n[r * NC + c] != null) col.push(n[r * NC + c])
    const mx = Math.max(2, ...n.filter((x) => x != null))
    while (col.length < NC) col.push(Math.max(2, Math.pow(2, 1 + rnd(Math.max(1, Math.min(4, Math.log2(mx))), rng))))
    for (let r = 0; r < NC; r++) n[(NC - 1 - r) * NC + c] = col[r]
  }
  return { g: n, gained: res }
}
export const ncMoves = (g) => g.some((v, i) => [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => { const r = Math.floor(i / NC) + dr, c = (i % NC) + dc; return r < NC && c >= 0 && c < NC && g[r * NC + c] === v }))

/* ---- Tower ---- */
export function stackPlace(prev, cur) {
  const l = Math.max(prev.x, cur.x), r = Math.min(prev.x + prev.w, cur.x + cur.w)
  if (r - l <= 0.5) return null
  const perfect = Math.abs(cur.x - prev.x) < 3
  return perfect ? { x: prev.x, w: prev.w, perfect: true } : { x: l, w: r - l, perfect: false }
}
