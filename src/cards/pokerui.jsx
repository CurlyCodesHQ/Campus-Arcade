import { PCard, PRow } from './cards.jsx'
import { LogBox, ChipNote } from './cardui.jsx'
import { poker as P } from './poker.js'

const nm = (v, id) => v.seats.find((x) => x.id === id)?.name || '?'
function Board({ v, me, send }) {
  const my = v.turnId === me && !v.over
  const mine = v.seats.find((x) => x.id === me)
  return (
    <div className="stack">
      <div className="pill">{v.over ? '🏁 Game over' : v.phase === 'done' ? `🏆 ${v.result?.winners.join(' & ')} wins` : my ? '👉 Your turn' : `${nm(v, v.turnId)}'s turn`} · Hand {v.handNo}{v.street ? ' · ' + v.street : ''}</div>
      <div className="seats">{v.seats.map((x) => <span key={x.id} className={'seat' + (x.id === v.turnId ? ' now' : '')} style={x.folded || !x.in ? { opacity: 0.45 } : null}>{x.dealer ? '🅓 ' : ''}{x.name}{x.bot ? ' (bot)' : ''} <b>{x.chips}</b>{x.bet ? ` · bet ${x.bet}` : ''}{x.folded ? ' · folded' : ''}</span>)}</div>
      <div className="felt center">
        <span className="chipbadge">Pot {v.pot}</span>
        <div className="trickarea" style={{ marginTop: 8 }}>{v.board.length ? v.board.map((c) => <PCard key={c.id} c={c} small />) : <span className="muted small">No community cards yet</span>}</div>
        {v.phase === 'done' && v.seats.filter((x) => x.cards).map((x) => <div key={x.id} style={{ marginTop: 6 }}><span className="small" style={{ color: '#fff' }}>{x.name}: {x.hname}</span><PRow cards={x.cards} /></div>)}
      </div>
      <LogBox logs={v.logs} />
      {my && (
        <div className="hrow">
          <button className="btn ghost" onClick={() => send({ k: 'fold' })}>Fold</button>
          <button className="btn" onClick={() => send({ k: 'call' })}>{v.toCall ? `Call ${v.toCall}` : 'Check'}</button>
          <button className="btn ghost" disabled={!v.canRaise} onClick={() => send({ k: 'raise' })}>Raise +{v.raise}</button>
        </div>
      )}
      {v.hole.length > 0 && <div><div className="center small muted">Your cards{v.myBest ? ': ' + v.myBest : ''}{mine && mine.folded ? ' (folded)' : ''}</div><div className="prow" style={{ padding: 8 }}>{v.hole.map((c) => <PCard key={c.id} c={c} />)}</div></div>}
      {v.phase === 'done' && !v.over && <button className="btn" onClick={() => send({ k: 'next' })}>Deal next hand</button>}
      <ChipNote />
      <p className="muted center small">Limit Hold'em: fixed raises of {v.raise}, max 3 raises per round, bets capped at the shortest stack.</p>
    </div>
  )
}
export const poker = { id: 'poker', min: 1, max: 8, start: (p, m) => P.start(p, m), act: (s, pid, d) => P.act(s, pid, d), view: (s, pid) => P.view(s, pid), Board }
