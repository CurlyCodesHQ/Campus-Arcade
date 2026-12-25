import { rnd, shuffle } from './rng.js'

/* ---- Yatzy (dice scorecard) ---- */
export const YCATS = ['Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Three of a kind', 'Four of a kind', 'Full house', 'Small straight', 'Large straight', 'Chance', 'Five of a kind']
export function yScore(ci, d) {
  const cnt = [0, 0, 0, 0, 0, 0, 0]
  d.forEach((v) => cnt[v]++)
  const sum = d.reduce((a, b) => a + b, 0)
  const has = (n) => cnt.some((c) => c >= n)
  const run = (len) => { let best = 0, cur = 0; for (let v = 1; v <= 6; v++) { cur = cnt[v] ? cur + 1 : 0; best = Math.max(best, cur) } return best >= len }
  if (ci < 6) return cnt[ci + 1] * (ci + 1)
  if (ci === 6) return has(3) ? sum : 0
  if (ci === 7) return has(4) ? sum : 0
  if (ci === 8) return cnt.includes(3) && cnt.includes(2) ? 25 : 0
  if (ci === 9) return run(4) ? 30 : 0
  if (ci === 10) return run(5) ? 40 : 0
  if (ci === 11) return sum
  return has(5) ? 50 : 0
}
export const yTotal = (sc) => { const up = sc.slice(0, 6).reduce((a, v) => a + (v ?? 0), 0); return sc.reduce((a, v) => a + (v ?? 0), 0) + (up >= 63 ? 35 : 0) }

/* ---- Dominoes (double six, draw game) ---- */
export const allTiles = () => { const t = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) t.push([a, b]); return t }
export function dealDominoes(rng = Math.random) { const t = shuffle(allTiles(), rng); return { hands: [t.slice(0, 7), t.slice(7, 14)], stock: t.slice(14), chain: [], turn: 0, passes: 0 } }
export const ends = (ch) => (ch.length ? [ch[0][0], ch[ch.length - 1][1]] : null)
export function playsFor(st, p) {
  const e = ends(st.chain), out = []
  st.hands[p].forEach((t, i) => {
    if (!e) { out.push({ i, side: 'R' }); return }
    if (t[0] === e[1] || t[1] === e[1]) out.push({ i, side: 'R' })
    if ((t[0] === e[0] || t[1] === e[0]) && e[0] !== e[1]) out.push({ i, side: 'L' })
    else if ((t[0] === e[0] || t[1] === e[0]) && !out.some((o) => o.i === i)) out.push({ i, side: 'L' })
  })
  return out
}
export function playTile(st, p, i, side) {
  const t = st.hands[p][i], ch = [...st.chain], e = ends(ch)
  let tile = t
  if (!e) ch.push(t)
  else if (side === 'R') { tile = t[0] === e[1] ? t : [t[1], t[0]]; ch.push(tile) }
  else { tile = t[1] === e[0] ? t : [t[1], t[0]]; ch.unshift(tile) }
  const hands = st.hands.map((h, k) => (k === p ? h.filter((_, j) => j !== i) : h))
  return { ...st, hands, chain: ch, turn: 1 - p, passes: 0 }
}
export const drawTile = (st, p) => ({ ...st, hands: st.hands.map((h, k) => (k === p ? [...h, st.stock[0]] : h)), stock: st.stock.slice(1) })
export const passTurn = (st, p) => ({ ...st, turn: 1 - p, passes: st.passes + 1 })
export const pips = (h) => h.reduce((a, t) => a + t[0] + t[1], 0)
export function domOver(st) {
  if (st.hands[0].length === 0) return { winner: 0, pts: pips(st.hands[1]) }
  if (st.hands[1].length === 0) return { winner: 1, pts: pips(st.hands[0]) }
  if (st.passes >= 2) { const a = pips(st.hands[0]), b = pips(st.hands[1]); return a === b ? { winner: -1, pts: 0 } : a < b ? { winner: 0, pts: b - a } : { winner: 1, pts: a - b } }
  return null
}
// one full step for player p: play, draw, or pass. Returns new state.
export function domStep(st, p, choose) {
  let s = st
  for (;;) {
    const pl = playsFor(s, p)
    if (pl.length) { const c = choose(s, pl); return playTile(s, p, c.i, c.side) }
    if (s.stock.length) { s = drawTile(s, p); continue }
    return passTurn(s, p)
  }
}
export const botChoose = (s, pl) => pl.reduce((b, c) => { const t = s.hands[s.turn][c.i]; const bt = s.hands[s.turn][b.i]; return t[0] + t[1] > bt[0] + bt[1] ? c : b }, pl[0])

/* ---- Guess the Person ---- */
export const SKIN = ['#f3c9a5', '#d9a07a', '#a8704a', '#6e4630']
export const HAIR = ['#1f1a17', '#7a4a21', '#d8b04a', '#c4452c']
export const HAIRN = ['black', 'brown', 'blond', 'red']
export function makeFaces(n = 24, rng = Math.random) {
  const seen = new Set(), out = []
  while (out.length < n) {
    const f = { skin: rnd(4, rng), hair: rnd(4, rng), glasses: rng() < 0.35, hat: rng() < 0.3, beard: rng() < 0.3, long: rng() < 0.4 }
    const k = JSON.stringify(f)
    if (!seen.has(k)) { seen.add(k); out.push(f) }
  }
  return out
}
export const QUESTIONS = [
  ...HAIRN.map((n, i) => ({ t: `Is the hair ${n}?`, f: (x) => x.hair === i })),
  { t: 'Do they wear glasses?', f: (x) => x.glasses }, { t: 'Do they wear a hat?', f: (x) => x.hat }, { t: 'Do they have a beard?', f: (x) => x.beard },
  { t: 'Is the hair long?', f: (x) => x.long }, { t: 'Is the skin light?', f: (x) => x.skin < 2 },
]

/* ---- Aim games ---- */
const SECT = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
export function dartScore(dx, dy) {
  const r = Math.hypot(dx, dy)
  if (r < 7) return 50
  if (r < 16) return 25
  if (r > 140) return 0
  let a = (Math.atan2(dx, -dy) * 180) / Math.PI
  if (a < 0) a += 360
  const base = SECT[Math.floor(((a + 9) % 360) / 18)]
  if (r >= 128) return base * 2
  if (r >= 80 && r < 90) return base * 3
  return base
}
export const archeryScore = (dx, dy) => { const r = Math.hypot(dx, dy); return r > 140 ? 0 : Math.max(1, 10 - Math.floor(r / 14)) }

/* ---- Fruit Merge physics ---- */
export const FR = [14, 19, 25, 31, 38, 46, 55, 66]
export const FW = 320, FH = 440
export function stepWorld(bs, dt) {
  const merged = []
  for (const b of bs) { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.999 }
  for (let it = 0; it < 4; it++) {
    for (const b of bs) {
      const r = FR[b.k]
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * 0.3 }
      if (b.x > FW - r) { b.x = FW - r; b.vx = -Math.abs(b.vx) * 0.3 }
      if (b.y > FH - r) { b.y = FH - r; b.vy = -Math.abs(b.vy) * 0.2; b.vx *= 0.95 }
    }
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], c = bs[j]
      if (a.dead || c.dead) continue
      const ra = FR[a.k], rc = FR[c.k]
      let dx = c.x - a.x, dy = c.y - a.y
      const d = Math.hypot(dx, dy) || 0.01, min = ra + rc
      if (d >= min) continue
      if (a.k === c.k && a.k < FR.length - 1) { merged.push([i, j]); a.dead = c.dead = true; continue }
      dx /= d; dy /= d
      const ov = min - d, ma = ra * ra, mc = rc * rc, t = ma + mc
      a.x -= dx * ov * (mc / t); a.y -= dy * ov * (mc / t)
      c.x += dx * ov * (ma / t); c.y += dy * ov * (ma / t)
      const rv = (c.vx - a.vx) * dx + (c.vy - a.vy) * dy
      if (rv < 0) { const imp = rv * 0.6; a.vx += dx * imp * (mc / t); a.vy += dy * imp * (mc / t); c.vx -= dx * imp * (ma / t); c.vy -= dy * imp * (ma / t) }
    }
  }
  let gained = 0
  const out = bs.filter((b) => !b.dead)
  for (const [i, j] of merged) { const a = bs[i], c = bs[j]; const k = a.k + 1; out.push({ x: (a.x + c.x) / 2, y: (a.y + c.y) / 2, vx: 0, vy: 0, k, age: 0 }); gained += (k + 1) * 2 }
  return { bs: out, gained }
}

/* ---- Spider / Spiderette ---- */
export function dealSpider(kind, rng = Math.random) {
  const suits = kind === 'spiderette' ? 1 : kind === 'spider2' ? 2 : 1
  const decks = kind === 'spiderette' ? 1 : 8 / suits
  let cards = []
  // spiderette: one full 4-suit deck. spider: 104 cards in 1 or 2 suits
  if (kind === 'spiderette') for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) cards.push({ s, r })
  else for (let d = 0; d < decks; d++) for (let s = 0; s < suits; s++) for (let r = 1; r <= 13; r++) cards.push({ s, r })
  cards = shuffle(cards, rng)
  const ncol = kind === 'spiderette' ? 7 : 10
  const cols = Array.from({ length: ncol }, () => [])
  if (kind === 'spiderette') { for (let c = 0; c < 7; c++) for (let k = 0; k <= c; k++) cols[c].push({ ...cards.pop(), up: k === c }) }
  else { let n = 0; while (n < 54) { cols[n % 10].push({ ...cards.pop(), up: false }); n++ } cols.forEach((c) => (c[c.length - 1].up = true)) }
  return { cols, stock: cards, runs: 0, total: kind === 'spiderette' ? 4 : 8, kind }
}
export const seqFrom = (col, i) => { if (!col[i]?.up) return false; for (let k = i; k < col.length - 1; k++) if (!col[k + 1].up || col[k + 1].s !== col[k].s || col[k + 1].r !== col[k].r - 1) return false; return true }
export const canDrop = (col, card) => !col.length || col[col.length - 1].r === card.r + 1
export function moveSeq(st, from, i, to) {
  if (from === to || !seqFrom(st.cols[from], i) || !canDrop(st.cols[to], st.cols[from][i])) return null
  const cols = st.cols.map((c) => [...c])
  const moved = cols[from].splice(i)
  cols[to].push(...moved)
  if (cols[from].length) cols[from][cols[from].length - 1].up = true
  return cleanRuns({ ...st, cols })
}
export function cleanRuns(st) {
  let runs = st.runs
  const cols = st.cols.map((c) => {
    if (c.length >= 13) {
      const t = c.slice(-13)
      if (t.every((x, k) => x.up && x.s === t[0].s && x.r === 13 - k)) { const n = c.slice(0, -13); if (n.length) n[n.length - 1] = { ...n[n.length - 1], up: true }; runs++; return n }
    }
    return c
  })
  return { ...st, cols, runs }
}
export function dealStock(st) {
  if (!st.stock.length) return null
  const stock = [...st.stock]
  const cols = st.cols.map((c) => [...c])
  for (let c = 0; c < cols.length && stock.length; c++) cols[c].push({ ...stock.pop(), up: true })
  return cleanRuns({ ...st, cols, stock })
}
export function spiderMoves(st) {
  const out = []
  st.cols.forEach((c, f) => { for (let i = 0; i < c.length; i++) if (seqFrom(c, i)) st.cols.forEach((d, t) => { if (t !== f && canDrop(d, c[i]) && !(i > 0 && c[i - 1].up && c[i - 1].r === c[i].r + 1 && c[i - 1].s === c[i].s) && !(!d.length && i === 0)) out.push([f, i, t]) }) })
  return out
}
