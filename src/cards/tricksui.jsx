import { PCard } from './cards.jsx'
import { HandView, LogBox } from './cardui.jsx'
import { startTricks, actTricks, viewTricks, KINDS } from './tricks.js'
import { SUITS, SUIT_SYM, SUIT_NAME, isRed } from './kit.js'

const nm = (v, id) => v.seats.find((x) => x.id === id)?.name || '?'

function Board({ v, me, send }) {
  const myTurn = v.turnId === me && !v.over
  const my = v.seats.find((x) => x.id === me)
  const isTeam = v.kind === 'spades' || v.kind === 'court'
  const team = v.seats.findIndex((x) => x.id === me) % 2
  const status = v.over
    ? '🏆 ' + v.winners.map((i) => nm(v, i)).join(' & ') + ' win' + (v.winners.length > 1 ? '' : 's') + '!'
    : v.phase === 'done' ? 'Round over' : myTurn ? (v.phase === 'bid' ? '👉 Your bid' : v.phase === 'trump' ? '👉 Pick trump' : '👉 Your turn') : `${nm(v, v.turnId)}'s turn`
  return (
    <div className="stack">
      <div className="pill">{status}{v.kind === 'callbreak' ? ` · Round ${v.round}/${v.rounds}` : ` · Round ${v.round}`}{v.trump ? ` · Trump ${SUIT_SYM[v.trump]}` : ''}</div>
      <div className="seats">
        {v.seats.map((x, i) => (
          <span key={x.id} className={'seat' + (x.id === v.turnId && !v.over ? ' now' : '')}>
            {isTeam ? (i % 2 === team ? '🤝 ' : '') : ''}{x.name}{x.bot ? ' (bot)' : ''}
            {v.phase !== 'bid' && v.kind !== 'hearts' ? <b> {x.won}{x.bid != null ? '/' + x.bid : ''}</b> : v.kind === 'hearts' ? <b> {x.pts}</b> : x.bid != null ? <b> {x.bid}</b> : null}
          </span>
        ))}
      </div>
      <div className="felt">
        <div className="trickarea">
          {v.trick.length === 0 && v.prev && <span className="muted small">Last trick won by {nm(v, v.prev.winner)}</span>}
          {v.trick.length === 0 && !v.prev && <span className="muted small">{v.phase === 'play' ? 'No cards played yet' : ''}</span>}
          {v.trick.map((t) => (
            <span className="tc" key={t.id}><PCard c={t.card} small />{nm(v, t.id)}</span>
          ))}
        </div>
      </div>
      <LogBox logs={v.logs} />

      {v.phase === 'bid' && myTurn && (
        <div className="card center pop">
          <h3>How many tricks will you win?</h3>
          <p className="muted small">{v.kind === 'spades' ? 'Bid 0 for a Nil (+100 if you take no tricks).' : 'Bid at least 1. Make it or lose that many points.'}</p>
          <div className="hrow">
            {Array.from({ length: v.kind === 'callbreak' ? 8 : 9 }, (_, i) => i + (v.kind === 'callbreak' ? 1 : 0)).map((n) => (
              <button key={n} className="btn ghost small" onClick={() => send({ k: 'bid', n })}>{n}</button>
            ))}
          </div>
        </div>
      )}
      {v.phase === 'trump' && myTurn && (
        <div className="card center pop">
          <h3>Pick trump (Rang)</h3>
          <p className="muted small">Choose after seeing your first five cards. Your team needs 7 tricks.</p>
          <div className="hrow">
            {SUITS.map((s) => (
              <button key={s} className="btn ghost" style={{ color: isRed({ s }) ? '#ff5b5b' : '#fff', fontSize: '1.5rem' }} aria-label={SUIT_NAME[s]} onClick={() => send({ k: 'trump', s })}>{SUIT_SYM[s]}</button>
            ))}
          </div>
        </div>
      )}
      {(v.phase === 'done' || v.phase === 'over') && v.lastRound && (
        <div className="card pop">
          <h3>{v.over ? 'Final round' : `Round ${v.round} result`}</h3>
          {v.lastRound.map((r, i) => <div className="row" key={i}><span className="small">{r}</span></div>)}
          {!v.over && <button className="btn" onClick={() => send({ k: 'next' })}>Deal next round</button>}
        </div>
      )}
      <HandView cards={v.hand} legalIds={v.phase === 'play' && myTurn ? v.legal : []} onPlay={(c) => send({ k: 'play', id: c.id })} />
      {v.phase === 'play' && myTurn && <p className="muted center small">Tap a glowing card to raise it, tap again to play.</p>}
      <div className="card">
        <h3>Scores <span className="muted small">{v.kind === 'hearts' ? '(lowest wins, game ends at ' + v.target + ')' : v.kind === 'spades' ? '(first to ' + v.target + ')' : v.kind === 'court' ? '(first to ' + v.target + ' points)' : '(after ' + v.rounds + ' rounds)'}</span></h3>
        {isTeam
          ? [0, 1].map((t) => (
              <div className="row" key={t}><span>Team {t + 1}: {v.seats.filter((_, i) => i % 2 === t).map((x) => x.name).join(' & ')}{t === team ? ' (you)' : ''}</span><b>{v.team[t]}{v.kind === 'spades' ? ` · bags ${v.bags[t]}` : ''}</b></div>
            ))
          : v.seats.map((x) => <div className="row" key={x.id}><span>{x.name}</span><b>{x.score}</b></div>)}
      </div>
    </div>
  )
}

const mk = (kind) => ({
  id: kind,
  min: 1,
  max: 4,
  start: (players, mode) => startTricks(kind, players, mode),
  act: (s, pid, d) => actTricks(s, pid, d),
  view: (s, pid) => viewTricks(s, pid),
  Board,
})
export const callbreak = mk('callbreak')
export const spades = mk('spades')
export const hearts = mk('hearts')
export const court = mk('court')
