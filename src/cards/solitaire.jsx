import { useState } from 'react'
import { PCard } from './cards.jsx'
import { newShuffled, SUITS, isRed } from './kit.js'

const empty = () => ({ S: [], H: [], D: [], C: [] })
export function newGame() {
  const d = newShuffled()
  const tab = []
  for (let i = 0; i < 7; i++) tab.push(d.splice(0, i + 1).map((c, j, a) => ({ c, up: j === a.length - 1 })))
  return { stock: d, waste: [], found: empty(), tab, moves: 0 }
}
const canFound = (g, c) => {
  const f = g.found[c.s]
  return f.length === c.r - 2 || (c.r === 14 && f.length === 0)
}
// ace is stored as rank 14 but plays low: foundation order A,2,...,K
const fval = (c) => (c.r === 14 ? 1 : c.r)
export const canFoundation = (g, c) => g.found[c.s].length + 1 === fval(c)
export const canTab = (col, c) => {
  if (!col.length) return c.r === 13
  const t = col[col.length - 1]
  return t.up && isRed(t.c) !== isRed(c) && fval(t.c) === fval(c) + 1
}
export const isWon = (g) => SUITS.every((s) => g.found[s].length === 13)
const flip = (g) => g.tab.forEach((col) => { if (col.length && !col[col.length - 1].up) col[col.length - 1].up = true })

// sel: {from:'waste'} | {from:'tab', col, idx}
export function move(g, sel, to) {
  let cards
  if (sel.from === 'waste') cards = [g.waste[g.waste.length - 1]]
  else cards = g.tab[sel.col].slice(sel.idx).map((x) => x.c)
  if (!cards[0]) return false
  const ok = to.t === 'found' ? cards.length === 1 && canFoundation(g, cards[0]) : to.t === 'tab' ? canTab(g.tab[to.col], cards[0]) && !(sel.from === 'tab' && sel.col === to.col) : false
  if (!ok) return false
  if (sel.from === 'waste') g.waste.pop()
  else g.tab[sel.col].splice(sel.idx)
  if (to.t === 'found') g.found[cards[0].s].push(cards[0])
  else g.tab[to.col].push(...cards.map((c) => ({ c, up: true })))
  flip(g)
  g.moves++
  return true
}
export const draw = (g) => {
  if (g.stock.length) g.waste.push(g.stock.pop())
  else { g.stock = g.waste.reverse(); g.waste = [] }
  g.moves++
}

function Solo({ report }) {
  const [g, setG] = useState(newGame)
  const [sel, setSel] = useState(null)
  const [done, setDone] = useState(null)
  const upd = (fn) => {
    const n = JSON.parse(JSON.stringify(g))
    const r = fn(n)
    setG(n)
    if (isWon(n)) setDone(report(n.moves))
    return r
  }
  const go = (to) => {
    if (!sel) return
    const ok = upd((n) => move(n, sel, to))
    setSel(null)
  }
  const autoFound = () => {
    if (!sel) return
    if (upd((n) => move(n, sel, { t: 'found' }))) setSel(null)
    else setSel(null)
  }
  const selIs = (from, col, idx) => sel && sel.from === from && (from === 'waste' || (sel.col === col && idx >= sel.idx))
  const wasteTop = g.waste[g.waste.length - 1]
  return (
    <div className="stack">
      <div className="pill">Moves {g.moves}{done ? ' · 🎉 You won!' : ''}</div>
      <div className="felt" style={{ padding: '10px 4px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="pc sm" style={{ opacity: g.stock.length ? 1 : 0.4 }} onClick={() => { setSel(null); upd(draw) }} aria-label="Draw from stock">{g.stock.length ? <PCard back small /> : <span className="pc sm" style={{ border: '2px dashed #fff6', boxShadow: 'none' }} />}</button>
            {wasteTop ? <PCard c={wasteTop} small up={selIs('waste')} onClick={() => setSel(selIs('waste') ? null : { from: 'waste' })} /> : <span className="pc sm" style={{ border: '2px dashed #fff3', boxShadow: 'none', animation: 'none' }} />}
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {SUITS.map((s) => {
              const f = g.found[s]
              const top = f[f.length - 1]
              return <button key={s} className="pc sm" style={{ boxShadow: 'none' }} onClick={() => go({ t: 'found' })} aria-label={'Foundation ' + s}>{top ? <PCard c={top} small /> : <span className="pc sm" style={{ border: '2px dashed #fff4', boxShadow: 'none', color: '#fff6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, animation: 'none' }}>{{ S: '♠', H: '♥', D: '♦', C: '♣' }[s]}</span>}</button>
            })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 3, marginTop: 14, justifyContent: 'space-between', minHeight: 260 }}>
          {g.tab.map((col, ci) => (
            <div key={ci} style={{ width: '14%', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={() => sel && !col.length && go({ t: 'tab', col: ci })}>
              {col.length === 0 && <span className="pc sm" style={{ border: '2px dashed #fff3', boxShadow: 'none', animation: 'none', width: '100%' }} />}
              {col.map((x, i) => (
                <div key={i} style={{ marginTop: i === 0 ? 0 : x.up || col[i - 1].up ? -44 : -54, width: '100%', display: 'flex', justifyContent: 'center' }} onClick={(e) => { e.stopPropagation(); if (!x.up) return; if (sel && !selIs('tab', ci, i)) go({ t: 'tab', col: ci }); else if (selIs('tab', ci, i) && i === col.length - 1) autoFound(); else setSel({ from: 'tab', col: ci, idx: i }) }}>
                  {x.up ? <PCard c={x.c} small up={selIs('tab', ci, i)} className="solcard" /> : <PCard back small />}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="muted center small">Tap a card to select it, then tap where it should go: a column, or a foundation (top right). Tap the selected card again to send it to the foundation. Tap the deck to draw.</p>
      <button className="btn ghost" onClick={() => { setG(newGame()); setSel(null); setDone(null) }}>New deal</button>
    </div>
  )
}
export const solitaire = { id: 'solitaire', Solo, solo: true, min: 1, max: 1 }
