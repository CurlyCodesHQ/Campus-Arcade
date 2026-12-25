import { useState } from 'react'
import { PCard, PRow } from './cards.jsx'
import { LogBox } from './cardui.jsx'
import { gin as G } from './gin.js'

const nm = (v, id) => v.seats.find((x) => x.id === id)?.name || '?'
function Board({ v, me, send }) {
  const [sel, setSel] = useState(null)
  const my = v.turnId === me && !v.over && v.phase !== 'done'
  const drawing = my && v.phase === 'draw'
  const discarding = my && v.phase === 'discard'
  const byId = Object.fromEntries(v.hand.map((c) => [c.id, c]))
  const groups = v.arr ? v.arr.groups : []
  const dead = v.arr ? v.arr.dead : []
  const card = (id) => <PCard key={id} c={byId[id]} up={sel === id} onClick={discarding ? () => setSel(sel === id ? null : id) : undefined} />
  return (
    <div className="stack">
      <div className="pill">{v.over ? '🏆 ' + nm(v, v.winners[0]) + ' wins!' : v.phase === 'done' ? 'Deal over' : drawing ? '👉 Draw a card' : discarding ? '👉 Discard or knock' : `${nm(v, v.turnId)}'s turn`}</div>
      <div className="seats">{v.seats.map((x) => <span key={x.id} className={'seat' + (x.id === v.turnId && !v.over ? ' now' : '')}>{x.name}{x.bot ? ' (bot)' : ''} <b>{x.score}</b></span>)}</div>
      <div className="felt">
        <div className="trickarea" style={{ gap: 18, alignItems: 'center' }}>
          <span className="tc"><PCard back onClick={drawing ? () => send({ k: 'draw', from: 'stock' }) : undefined} hl={drawing} />Stock ({v.stockN})</span>
          <span className="tc">{v.top ? <PCard c={v.top} onClick={drawing ? () => send({ k: 'draw', from: 'discard' }) : undefined} hl={drawing} /> : null}Discard</span>
        </div>
      </div>
      <LogBox logs={v.logs} />
      {v.phase === 'done' && v.result && (
        <div className="card pop">
          <h3>{v.result.text}</h3>
          {v.result.rows.map((r, i) => <div className="row" key={i}><span>{r.name}</span><b>{r.dw} deadwood{r.laid ? ` (laid off ${r.laid})` : ''}</b></div>)}
          {v.result.hands && Object.entries(v.result.hands).map(([id, h]) => <div key={id}><div className="small muted">{nm(v, id)}</div><PRow cards={h} /></div>)}
          {!v.over && <button className="btn" onClick={() => send({ k: 'next' })}>Deal next</button>}
        </div>
      )}
      {v.phase !== 'done' && (
        <div className="card">
          <div className="hrow" style={{ justifyContent: 'space-between' }}><b>Your hand</b><span className="muted small">Deadwood {v.dw}</span></div>
          <div className="rgroups">
            {groups.map((g, i) => <div className="rg" key={i}><div className="phand tight" style={{ minHeight: 0, padding: '14px 6px 2px' }}>{g.ids.map((id) => <span className="phslot" key={id}>{card(id)}</span>)}</div><i className={'rl ' + (g.type === 'seq' ? 'pure' : 'set')}>{g.type === 'seq' ? 'Run' : 'Set'}</i></div>)}
            {dead.length > 0 && <div className="rg"><div className="phand tight" style={{ minHeight: 0, padding: '14px 6px 2px' }}>{dead.map((id) => <span className="phslot" key={id}>{card(id)}</span>)}</div><i className="rl dead">Deadwood</i></div>}
          </div>
          {discarding && (
            <div className="hrow">
              <button className="btn ghost" disabled={sel == null} onClick={() => { send({ k: 'discard', id: sel }); setSel(null) }}>Discard selected</button>
              <button className="btn" disabled={sel == null || !v.knock.includes(sel)} onClick={() => { send({ k: 'knock', id: sel }); setSel(null) }}>{sel != null && v.knock.includes(sel) && v.arr && v.dw - 0 === 0 ? 'Gin!' : 'Knock'}</button>
            </div>
          )}
          {discarding && <p className="muted small center">{v.knock.length ? 'You may knock now (10 or less deadwood after discarding). Select the discard, then Knock.' : 'Knock when your leftover cards add up to 10 or less.'}</p>}
        </div>
      )}
    </div>
  )
}
export const gin = { id: 'gin', min: 1, max: 2, start: (p, m) => G.start(p, m), act: (s, pid, d) => G.act(s, pid, d), view: (s, pid) => G.view(s, pid), Board }
