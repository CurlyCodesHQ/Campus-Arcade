import { useState } from 'react'
import { PCard, PHand, PRow } from './cards.jsx'
import { LogBox, ChipNote } from './cardui.jsx'
import * as K from './chips.js'

const nm = (v, id) => v.seats.find((x) => x.id === id)?.name || '?'

function BJBoard({ v, me, send }) {
  const mine = v.seats.find((x) => x.id === me)
  const my = v.turnId === me
  return (
    <div className="stack">
      <div className="pill">{v.phase === 'bet' ? 'Place your bet' : v.phase === 'done' ? 'Round over' : my ? '👉 Your move' : `${nm(v, v.turnId)} is playing`} · Round {v.round}</div>
      <div className="felt">
        <p className="center small" style={{ color: '#d9f5e5', margin: 0 }}>Dealer {v.phase === 'bet' ? '' : `(${v.dealerVal}${v.dealerHidden ? '+' : ''})`}</p>
        <div className="trickarea" style={{ minHeight: 70 }}>
          {v.dealer.map((c, i) => <PCard key={i} c={c} small />)}
          {v.dealerHidden && <PCard back small />}
        </div>
        {v.seats.map((x) => (
          <div key={x.id} style={{ marginTop: 8, textAlign: 'center', outline: x.id === v.turnId ? '2px solid #ffc83d' : 'none', borderRadius: 10, padding: 4 }}>
            <div className="small" style={{ color: '#fff' }}><b>{x.name}</b>{x.id === me ? ' (you)' : ''} · bet {x.bet ?? '-'} · chips {x.chips}{x.hand.length ? ` · total ${x.val}` : ''}{x.res ? ` · ${x.res}` : ''}</div>
            <PRow cards={x.hand} />
          </div>
        ))}
      </div>
      <LogBox logs={v.logs} />
      {v.phase === 'bet' && mine && mine.bet == null && (
        <div className="card center pop"><h3>Bet (play chips)</h3><div className="hrow">{v.bets.map((b) => <button key={b} className="btn ghost small" disabled={b > mine.chips} onClick={() => send({ k: 'bet', n: b })}>{b}</button>)}</div></div>
      )}
      {v.phase === 'bet' && mine?.bet != null && <p className="muted center">Waiting for the other players to bet...</p>}
      {my && v.phase === 'play' && (
        <div className="hrow">
          <button className="btn" onClick={() => send({ k: 'hit' })}>Hit</button>
          <button className="btn ghost" onClick={() => send({ k: 'stand' })}>Stand</button>
          <button className="btn ghost" disabled={!v.canDouble} onClick={() => send({ k: 'double' })}>Double</button>
        </div>
      )}
      {v.phase === 'done' && <button className="btn" onClick={() => send({ k: 'next' })}>Next round</button>}
      <ChipNote />
      <p className="muted center small">Blackjack pays 3:2. Dealer stands on 17. No split or insurance in this version.</p>
    </div>
  )
}

function TPBoard({ v, me, send }) {
  const my = v.turnId === me && !v.over
  const mine = v.seats.find((x) => x.id === me)
  const amIn = mine?.alive
  const raiseOk = my && v.stake * 2 <= v.maxStake && mine.chips >= v.stake * 2 * (mine.seen ? 2 : 1)
  return (
    <div className="stack">
      <div className="pill">{v.over ? '🏁 Game over' : v.phase === 'done' ? `🏆 ${v.result?.name} wins` : my ? '👉 Your turn' : `${nm(v, v.turnId)}'s turn`} · Hand {v.handNo}</div>
      <div className="seats">{v.seats.map((x) => <span key={x.id} className={'seat' + (x.id === v.turnId ? ' now' : '')} style={!x.alive ? { opacity: 0.45 } : null}>{x.name}{x.bot ? ' (bot)' : ''} <b>{x.chips}</b>{x.alive && v.phase === 'play' ? (x.seen ? ' 👁' : ' blind') : ''}{!x.alive && x.in ? ' packed' : ''}</span>)}</div>
      <div className="felt center">
        <span className="chipbadge">Pot {v.pot}</span> <span className="chipbadge">Stake {v.stake}</span>
        {v.phase === 'done' && v.seats.filter((x) => x.cards).map((x) => <div key={x.id} style={{ marginTop: 8 }}><span className="small" style={{ color: '#fff' }}>{x.name}</span><PRow cards={x.cards} /></div>)}
      </div>
      <LogBox logs={v.logs} />
      {v.phase === 'done' && v.result && <p className="center"><b>{v.result.name}</b> won {v.result.pot} chips{v.result.rank ? ` with ${v.result.rank}` : ''}.</p>}
      {my && amIn && (
        <div className="card pop center">
          {!mine.seen && <button className="btn ghost" onClick={() => send({ k: 'see' })}>👁 See my cards</button>}
          <div className="hrow" style={{ marginTop: 8 }}>
            <button className="btn" disabled={mine.chips < v.cost} onClick={() => send({ k: 'chaal' })}>Chaal {v.cost}</button>
            <button className="btn ghost" disabled={!raiseOk} onClick={() => send({ k: 'raise' })}>Raise</button>
          </div>
          <div className="hrow" style={{ marginTop: 8 }}>
            <button className="btn ghost" onClick={() => send({ k: 'pack' })}>Pack (fold)</button>
            <button className="btn ghost" disabled={!v.canShow} onClick={() => send({ k: 'show' })}>Show ({v.cost})</button>
          </div>
          <p className="muted small">Blind players pay the stake, players who have seen their cards pay double. Show is allowed when two players remain.</p>
        </div>
      )}
      {!my && amIn && !mine.seen && v.phase === 'play' && <button className="btn ghost" onClick={() => send({ k: 'see' })}>👁 See my cards</button>}
      {v.hand.length > 0 && <div><div className="center small muted">Your cards{v.rankName ? `: ${v.rankName}` : ' (face down, still blind)'}</div><div className="prow" style={{ padding: 8 }}>{v.hand.map((c, i) => c ? <PCard key={c.id} c={c} /> : <PCard key={i} back />)}</div></div>}
      {v.phase === 'done' && !v.over && <button className="btn" onClick={() => send({ k: 'next' })}>Deal next hand</button>}
      <ChipNote />
    </div>
  )
}
const mk = (impl, Board, extra) => ({ min: 1, max: 6, start: (p, m) => impl.start(p, m), act: (s, pid, d) => impl.act(s, pid, d), view: (s, pid) => impl.view(s, pid), Board, ...extra })
export const blackjack = mk(K.blackjack, BJBoard, { id: 'blackjack', max: 6 })
export const teenpatti = mk(K.teenpatti, TPBoard, { id: 'teenpatti', max: 6, modes: { standard: { name: 'With bots', desc: 'Empty seats are filled by computer players.' }, fewer: { name: 'Fewer bots', desc: 'Only as many bots as needed to start.' } } })
