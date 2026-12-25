import { shuffle } from './rng.js'
// card: {s: 0..3 (♠♥♦♣), r: 1..13}. red = s 1 or 2
export const red = (c) => c.s === 1 || c.s === 2
export function dealFree(rng = Math.random) {
  const deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ s: Math.floor(i / 13), r: (i % 13) + 1 })), rng)
  const cols = Array.from({ length: 8 }, () => [])
  deck.forEach((c, i) => cols[i % 8].push(c))
  return { cols, cells: [null, null, null, null], found: [0, 0, 0, 0] }
}
export const okSeq = (col, i) => { for (let k = i; k < col.length - 1; k++) if (red(col[k]) === red(col[k + 1]) || col[k + 1].r !== col[k].r - 1) return false; return true }
export const capacity = (st, toEmpty) => { const fc = st.cells.filter((x) => x == null).length, ec = st.cols.filter((c) => !c.length).length - (toEmpty ? 1 : 0); return (fc + 1) * Math.pow(2, Math.max(0, ec)) }
// src: {t:'col',c,i} | {t:'cell',c}; dst: {t:'col',c} | {t:'cell',c} | {t:'found'}
export function freeMove(st, src, dst) {
  const cols = st.cols.map((c) => [...c]), cells = [...st.cells], found = [...st.found]
  let cards
  if (src.t === 'cell') { if (!cells[src.c]) return null; cards = [cells[src.c]] } else { const col = st.cols[src.c]; if (src.i == null || src.i >= col.length || !okSeq(col, src.i)) return null; cards = col.slice(src.i) }
  if (dst.t === 'cell') { if (cards.length !== 1 || cells[dst.c]) return null; cells[dst.c] = cards[0] }
  else if (dst.t === 'found') { if (cards.length !== 1 || found[cards[0].s] !== cards[0].r - 1) return null; found[cards[0].s]++ }
  else {
    if (src.t === 'col' && src.c === dst.c) return null
    const d = cols[dst.c]
    if (d.length) { const top = d[d.length - 1]; if (red(top) === red(cards[0]) || top.r !== cards[0].r + 1) return null }
    if (cards.length > capacity(st, !d.length)) return null
    d.push(...cards)
  }
  if (src.t === 'cell') cells[src.c] = null; else cols[src.c].splice(src.i)
  return { cols, cells, found }
}
export const freeWon = (st) => st.found.every((f) => f === 13)
// moves available: used for stuck detection
export function freeAnyMove(st) {
  const srcs = []
  st.cells.forEach((c, i) => c && srcs.push({ t: 'cell', c: i }))
  st.cols.forEach((col, c) => { for (let i = 0; i < col.length; i++) if (okSeq(col, i)) srcs.push({ t: 'col', c, i }) })
  for (const s of srcs) {
    if (freeMove(st, s, { t: 'found' })) return true
    for (let c = 0; c < 8; c++) if (freeMove(st, s, { t: 'col', c }) && !(s.t === 'col' && s.i === 0 && !st.cols[c].length)) return true
    for (let c = 0; c < 4; c++) if (s.t === 'col' && freeMove(st, s, { t: 'cell', c })) return true
  }
  return false
}
