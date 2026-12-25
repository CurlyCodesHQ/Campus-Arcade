import { useState } from 'react'
import { PCard, PRow } from './cards.jsx'
import { LogBox } from './cardui.jsx'
import { rummy as R } from './rummy.js'
import { RANK_LABEL, SUIT_SYM } from './kit.js'

const LAB = { pure: 'Pure sequence', seq: 'Sequence', set: 'Set' }
const nm = (v, id) => v.seats.find((x) => x.id === id)?.name || '?'

function Board({ v, me, send }) {
  const [sel, setSel] = useState(null)
  const my = v.turnId === me && !v.over
  const drawing = my && v.phase === 'draw'
  const discarding = my && v.phase === 'discard'
  const byId = Object.fromEntries(v.hand.map((c) => [c.id, c]))
  const arr = v.arr && (v.arr.groups.length || !v.arr.display ? v.arr : v.arr.display)
  const groups = arr ? arr.groups : []
  const dead = arr ? arr.dead : v.hand.map((c) => c.id)
  const isWild = (c) => c.s === 'J' || c.r === v.wild
  const card = (id) => {
    const c = byId[id]
    if (!c) return null
    return <PCard key={id} c={c} className={isWild(c) ? 'wildc' : ''} up={sel === id} onClick={discarding ? () => setSel(sel === id ? null : id) : undefined} />
  }
  const canDeclare = discarding && sel != null && v.declare.includes(sel)
  return (
    <div className="stack">
      <div className="pill">{v.over ? '🏆 ' + v.winners.map((i) => nm(v, i)).join(' & ') + ' win!' : v.phase === 'done' ? 'Deal over' : drawing ? '👉 Draw a card' : discarding ? '👉 Discard a card' : `${nm(v, v.turnId)}'s turn`}</div>
      <div className="seats">
        {v.seats.map((x) => <span key={x.id} className={'seat' + (x.id === v.turnId && !v.over ? ' now' : '')} style={x.out ? { opacity: 0.4, textDecoration: 'line-through' } : null}>{x.name}{x.bot ? ' (bot)' : ''} <b>{x.score}</b></span>)}
      </div>
      <div className="felt">
        <div className="trickarea" style={{ gap: 14, alignItems: 'center' }}>
          <span className="tc"><PCard back onClick={drawing ? () => send({ k: 'draw', from: 'stock' }) : undefined} hl={drawing} />Stock ({v.stockN})</span>
          <span className="tc">{v.top ? <PCard c={v.top} onClick={drawing ? () => send({ k: 'draw', from: 'discard' }) : undefined} hl={drawing} /> : <span className="muted">-</span>}Discard</span>
          <span className="tc"><PCard c={v.cut} small />Wild joker: {RANK_LABEL(v.cut.r)}s</span>
        </div>
        <p className="center small" style={{ color: '#d9f5e5', margin: '6px 0 0' }}>All {RANK_LABEL(v.wild)}s and printed jokers are wild (purple glow).</p>
      </div>
      <LogBox logs={v.logs} />
      {v.phase === 'done' && v.result && (
        <div className="card pop">
          <h3>{nm(v, v.result.winner)} declared!</h3>
          {v.result.rows.map((r) => <div className="row" key={r.id}><span>{r.name}</span><b>+{r.pts} (total {r.total})</b></div>)}
          <p className="muted small">First to {v.pool} is out. Last player under {v.pool} wins.</p>
          {!v.over && <button className="btn" onClick={() => send({ k: 'next' })}>Deal next</button>}
        </div>
      )}
      {v.hand.length > 0 && v.phase !== 'done' && (
        <div className="card">
          <div className="hrow" style={{ justifyContent: 'space-between' }}>
            <b>Your hand</b>
            <span className="muted small">{v.arr?.valid ? '✅ Valid hand' : `Deadwood about ${v.arr?.cost ?? 0} pts`}</span>
          </div>
          <div className="rgroups">
            {groups.map((g, i) => (
              <div className="rg" key={i}><div className="phand tight" style={{ minHeight: 0, padding: '14px 6px 2px' }}>{g.ids.map((id) => <span className="phslot" key={id}>{card(id)}</span>)}</div><i className={'rl ' + g.type}>{LAB[g.type]}</i></div>
            ))}
            {dead.length > 0 && (
              <div className="rg"><div className="phand tight" style={{ minHeight: 0, padding: '14px 6px 2px' }}>{dead.map((id) => <span className="phslot" key={id}>{card(id)}</span>)}</div><i className="rl dead">Ungrouped</i></div>
            )}
          </div>
          {discarding && (
            <div className="hrow">
              <button className="btn ghost" disabled={sel == null} onClick={() => { send({ k: 'discard', id: sel }); setSel(null) }}>Discard selected</button>
              <button className="btn" disabled={!canDeclare} onClick={() => { send({ k: 'declare', id: sel }); setSel(null) }}>Declare ✔</button>
            </div>
          )}
          {discarding && <p className="muted small center">{v.declare.length ? 'You can declare! Select the card to throw away, then Declare.' : 'To win you need 2+ sequences (one pure, no jokers) and every other card in a set or sequence.'}</p>}
        </div>
      )}
    </div>
  )
}
export const rummy = { id: 'rummy', min: 1, max: 6, start: (p, m) => R.start(p, m), act: (s, pid, d) => R.act(s, pid, d), view: (s, pid) => R.view(s, pid), Board }
