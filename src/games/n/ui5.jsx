import { useState } from 'react'
import { Undo2, Layers, RotateCcw } from 'lucide-react'
import { Stat, Pick, Win } from './nk.jsx'
import * as L from './logic3.js'

const SUITS = ['♠', '♥', '♦', '♣']
const SCOL = ['#e5e7eb', '#ff6b6b', '#ff9f43', '#7be0a0']
const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
function SpiderGame({ report, kinds }) {
  const [kind, setKind] = useState(null)
  const [st, setSt] = useState(null)
  const [hist, setHist] = useState([])
  const [sel, setSel] = useState(null)
  const n = st?.cols.length
  if (!kind) return <Pick levels={kinds.map((k) => k[1])} label="Pick a game" onPick={(i) => { setKind(kinds[i][0]); setSt(L.dealSpider(kinds[i][0])) }} />
  const won = st.runs === st.total
  const commit = (ns) => { setHist([...hist, st]); setSt(ns); setSel(null); if (ns.runs > st.runs) report?.(ns.runs) }
  const tapCard = (c, i) => {
    if (won) return
    if (sel) { const r = (sel.c === c && sel.i === i) ? null : L.moveSeq(st, sel.c, sel.i, c); if (r) commit(r); else setSel(L.seqFrom(st.cols[c], i) && !(sel.c === c && sel.i === i) ? { c, i } : null); return }
    if (L.seqFrom(st.cols[c], i)) setSel({ c, i })
  }
  const tapCol = (c) => { if (sel && !st.cols[c].length) { const r = L.moveSeq(st, sel.c, sel.i, c); if (r) commit(r); else setSel(null) } }
  const cw = n === 7 ? 46 : 34
  return (
    <div className="stack">
      <Stat items={[['Runs', `${st.runs}/${st.total}`], ['Stock', Math.ceil(st.stock.length / n) + ' deals']]} />
      <div className="nk-board" style={{ display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 3, alignItems: 'start', minHeight: 360 }}>
        {st.cols.map((col, c) => (
          <div key={c} data-testid="col" onClick={() => tapCol(c)} style={{ minHeight: 60, borderRadius: 6, border: '1px dashed #27314a', position: 'relative', paddingBottom: 0 }}>
            {col.map((cd, i) => (
              <div key={i} data-testid="card" onClick={(e) => { e.stopPropagation(); tapCard(c, i) }} style={{ height: cd.up ? 24 : 12, overflow: 'visible', position: 'relative' }}>
                <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: n === 7 ? 60 : 48, borderRadius: 5, background: cd.up ? '#f8f5ee' : 'linear-gradient(135deg,#6d28d9,#312e81)', border: sel && sel.c === c && i >= sel.i ? '2px solid #22D3EE' : '1px solid #0006', color: cd.up ? (cd.s === 1 || cd.s === 2 ? '#c0392b' : '#111') : 'transparent', fontWeight: 900, fontSize: n === 7 ? 13 : 10.5, padding: '1px 2px', pointerEvents: 'none', zIndex: i }}>{cd.up ? <>{RANK[cd.r]}<br />{SUITS[cd.s]}</> : '.'}</div>
              </div>
            ))}
            <div style={{ height: n === 7 ? 40 : 30 }} />
          </div>
        ))}
      </div>
      <div className="nk-row">
        <button className="btn ghost" disabled={!hist.length} onClick={() => { setSt(hist[hist.length - 1]); setHist(hist.slice(0, -1)); setSel(null) }}><Undo2 size={16} />Undo</button>
        <button className="btn ghost" disabled={!st.stock.length} onClick={() => { const d = L.dealStock(st); if (d) commit(d) }}><Layers size={16} />Deal row</button>
        <button className="btn ghost" onClick={() => { setKind(null); setHist([]) }}><RotateCcw size={16} />New game</button>
      </div>
      <p className="muted center small">Tap a card (it takes the cards under it), then tap a column to move it onto a card one rank higher. Build K down to A in one suit to remove it.</p>
      {won && <Win title="All suits cleared! 🎉" />}
    </div>
  )
}
export const spider = { id: 'spider', Solo: (p) => <SpiderGame {...p} kinds={[['spider1', '1 suit'], ['spider2', '2 suits']]} /> }
export const spiderette = { id: 'spiderette', Solo: (p) => <SpiderGame {...p} kinds={[['spiderette', 'Deal']]} /> }

/* ================= FreeCell ================= */
import * as F from './logic4.js'
function FreeCell({ report }) {
  const [st, setSt] = useState(() => F.dealFree())
  const [hist, setHist] = useState([])
  const [sel, setSel] = useState(null)
  const [moves, setMoves] = useState(0)
  const won = F.freeWon(st)
  const stuck = !won && !F.freeAnyMove(st)
  const go = (dst) => {
    if (!sel) return
    const r = F.freeMove(st, sel, dst)
    if (r) { setHist([...hist, st]); setSt(r); setSel(null); setMoves(moves + 1); if (F.freeWon(r)) report?.(moves + 1) } else setSel(null)
  }
  const Card = ({ c, on, onClick, h = 56 }) => <div onClick={onClick} style={{ height: h, borderRadius: 5, background: '#f8f5ee', border: on ? '2px solid #22D3EE' : '1px solid #0006', color: F.red(c) ? '#c0392b' : '#111', fontWeight: 900, fontSize: 12, padding: '1px 2px', cursor: 'pointer' }}>{RANK[c.r]}<br />{SUITS[c.s]}</div>
  const slot = { height: 56, borderRadius: 5, border: '1px dashed #3b4666', cursor: 'pointer' }
  return (
    <div className="stack">
      <Stat items={[['Moves', moves], ['Done', st.found.reduce((a, b) => a + b, 0) + '/52']]} />
      <div className="nk-board" style={{ display: 'grid', gridTemplateColumns: 'repeat(8,1fr)', gap: 3 }}>
        {st.cells.map((c, i) => <div key={'c' + i} data-testid="cell" style={slot} onClick={() => (sel ? go({ t: 'cell', c: i }) : c && setSel({ t: 'cell', c: i }))}>{c && <Card c={c} on={sel?.t === 'cell' && sel.c === i} />}</div>)}
        {st.found.map((f, i) => <div key={'f' + i} data-testid="found" style={{ ...slot, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 13, color: i === 1 || i === 2 ? '#ff8a8a' : '#cbd5e1' }} onClick={() => go({ t: 'found' })}>{f ? RANK[f] : ''}<br />{SUITS[i]}</div>)}
      </div>
      <div className="nk-board" style={{ display: 'grid', gridTemplateColumns: 'repeat(8,1fr)', gap: 3, alignItems: 'start', minHeight: 330 }}>
        {st.cols.map((col, c) => (
          <div key={c} data-testid="col" style={{ minHeight: 60, border: '1px dashed #27314a', borderRadius: 5 }} onClick={() => go({ t: 'col', c })}>
            {col.map((cd, i) => <div key={i} data-testid="card" style={{ height: i === col.length - 1 ? 56 : 22, position: 'relative' }} onClick={(e) => { e.stopPropagation(); if (sel) go({ t: 'col', c }); else if (F.okSeq(col, i)) setSel({ t: 'col', c, i }) }}><Card c={cd} on={sel?.t === 'col' && sel.c === c && i >= sel.i} /></div>)}
          </div>
        ))}
      </div>
      <div className="nk-row">
        <button className="btn ghost" disabled={!hist.length} onClick={() => { setSt(hist[hist.length - 1]); setHist(hist.slice(0, -1)); setSel(null) }}><Undo2 size={16} />Undo</button>
        <button className="btn ghost" onClick={() => { setSt(F.dealFree()); setHist([]); setSel(null); setMoves(0) }}><RotateCcw size={16} />New deal</button>
      </div>
      <p className="muted center small">Tap a card, then tap where it goes: another column (red on black, one rank lower), a free cell (top left), or the foundation (top right, A up to K by suit). Longer runs can move if you have free cells or empty columns.</p>
      {won && <Win title={`Solved in ${moves} moves! 🎉`} />}
      {stuck && <Win title="No moves left" sub="Undo a few moves or start a new deal." />}
    </div>
  )
}
export const freecell = { id: 'freecell', Solo: FreeCell }
