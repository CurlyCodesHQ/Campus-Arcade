import { useState, useEffect } from 'react'
import { PCard, PHand, PRow } from './cards.jsx'
import { HandView, LogBox, Backs } from './cardui.jsx'
import * as C from './casual.js'
import { RANK_LABEL, SUITS, SUIT_SYM, SUIT_NAME, isRed } from './kit.js'

const nm = (v, id) => v.seats.find((x) => x.id === id)?.name || '?'
const Status = ({ v, me, mine = '👉 Your turn' }) => (
  <div className="pill">{v.over ? '🏆 ' + (v.winners || []).map((i) => nm(v, i)).join(' & ') + (v.winners?.length > 1 ? ' win' : ' wins') + '!' : v.turnId === me ? mine : `${nm(v, v.turnId)}'s turn`}</div>
)
const Seats = ({ v, extra }) => (
  <div className="seats">
    {v.seats.map((x) => (
      <span key={x.id} className={'seat' + (x.id === v.turnId && !v.over ? ' now' : '')}>{x.name}{x.bot ? ' (bot)' : ''} <b>{x.n}</b>{extra ? extra(x) : null}</span>
    ))}
  </div>
)
const SuitBtns = ({ onPick }) => (
  <div className="hrow">
    {SUITS.map((s) => <button key={s} aria-label={SUIT_NAME[s]} className="btn ghost" style={{ color: isRed({ s }) ? '#ff5b5b' : '#fff', fontSize: '1.5rem' }} onClick={() => onPick(s)}>{SUIT_SYM[s]}</button>)}
  </div>
)
const Chip = ({ children }) => <div className="chipnote">{children}</div>

/* ---------- Crazy Eights ---------- */
function EightsBoard({ v, me, send }) {
  const [pick, setPick] = useState(null)
  const my = v.turnId === me && !v.over
  const none = my && v.playable.length === 0
  return (
    <div className="stack">
      <Status v={v} me={me} />
      <Seats v={v} />
      <div className="felt">
        <div className="trickarea" style={{ gap: 18, alignItems: 'center' }}>
          <button className="pc" disabled={!none} onClick={() => send({ k: 'draw' })} aria-label="Draw a card" style={none ? { boxShadow: '0 0 0 2px #f2b705, 0 0 12px #f2b705aa' } : null}><PCard back className="" /><span className="pcgloss" /></button>
          <PCard c={v.top} />
          <span className="chipbadge" style={{ color: isRed({ s: v.suit }) ? '#ff7b7b' : '#fff' }}>{SUIT_SYM[v.suit]} {SUIT_NAME[v.suit]}</span>
        </div>
        <p className="muted center small">{v.deckLeft} cards in the draw pile</p>
      </div>
      <LogBox logs={v.logs} />
      {pick != null && (
        <div className="card center pop"><h3>8 is wild. Pick a suit</h3><SuitBtns onPick={(s) => { send({ k: 'play', id: pick, suit: s }); setPick(null) }} /><button className="btn ghost" onClick={() => setPick(null)}>Cancel</button></div>
      )}
      {none && <button className="btn" onClick={() => send({ k: 'draw' })}>No playable card: draw one</button>}
      <HandView cards={v.hand} legalIds={my ? v.playable : []} onPlay={(c) => (c.r === 8 ? setPick(c.id) : send({ k: 'play', id: c.id }))} />
      <p className="muted center small">Match the suit or the number of the top card. 8s are wild. Tap a card, tap again to play.</p>
    </div>
  )
}

/* ---------- Go Fish ---------- */
function GoFishBoard({ v, me, send }) {
  const [to, setTo] = useState(null)
  const [rank, setRank] = useState(null)
  const my = v.turnId === me && !v.over
  const ranks = [...new Set(v.hand.map((c) => c.r))].sort((a, b) => b - a)
  const targets = v.seats.filter((x) => x.id !== me && x.n > 0)
  useEffect(() => { if (!targets.find((x) => x.id === to)) setTo(targets[0]?.id || null) }, [v.turnId, v.seats.map((x) => x.n).join()])
  const books = (x) => x.books.map((r) => RANK_LABEL(r)).join(' ')
  return (
    <div className="stack">
      <Status v={v} me={me} />
      <div className="seats">
        {v.seats.map((x) => <span key={x.id} className={'seat' + (x.id === v.turnId && !v.over ? ' now' : '')}>{x.name}{x.bot ? ' (bot)' : ''} <b>{x.n}</b> · 📚 {x.books.length}</span>)}
      </div>
      <div className="felt center">
        <div className="trickarea"><Backs n={Math.min(8, v.deckLeft)} max={8} /></div>
        <p className="small" style={{ color: '#d9f5e5' }}>{v.deckLeft} in the pond. Books: {v.seats.map((x) => books(x) && `${x.name}: ${books(x)}`).filter(Boolean).join(' | ') || 'none yet'}</p>
      </div>
      <LogBox logs={v.logs} />
      {my && (
        <div className="card center pop">
          <h3>Ask for a card</h3>
          <div className="hrow">{targets.map((x) => <button key={x.id} className={'chip' + (to === x.id ? ' on' : '')} onClick={() => setTo(x.id)}>{x.name} ({x.n})</button>)}</div>
          <div className="hrow">{ranks.map((r) => <button key={r} className={'btn small ' + (rank === r ? '' : 'ghost')} onClick={() => setRank(r)}>{RANK_LABEL(r)}</button>)}</div>
          <button className="btn" disabled={!to || rank == null || !ranks.includes(rank)} onClick={() => { send({ k: 'ask', to, r: rank }); setRank(null) }}>Ask for {rank != null && ranks.includes(rank) ? RANK_LABEL(rank) + 's' : '...'}</button>
        </div>
      )}
      <PHand cards={v.hand} render={(c) => <PCard c={c} up={my && rank === c.r} onClick={my ? () => setRank(c.r) : undefined} />} />
    </div>
  )
}

/* ---------- Old Maid ---------- */
function OldMaidBoard({ v, me, send }) {
  const my = v.turnId === me && !v.over
  return (
    <div className="stack">
      <div className="pill">{v.over ? (v.loser === me ? '🧓 You are the Old Maid!' : `🧓 ${nm(v, v.loser)} is the Old Maid`) : my ? `👉 Pick a card from ${nm(v, v.drawFrom)}` : `${nm(v, v.turnId)}'s turn`}</div>
      <div className="seats">{v.seats.map((x) => <span key={x.id} className={'seat' + (x.id === v.turnId && !v.over ? ' now' : '')} style={x.out ? { opacity: 0.5 } : null}>{x.name}{x.bot ? ' (bot)' : ''} <b>{x.out ? '✔ safe' : x.n}</b></span>)}</div>
      {my && (
        <div className="felt center">
          <p className="small" style={{ color: '#d9f5e5' }}>Tap one of {nm(v, v.drawFrom)}'s cards to take it. Avoid the last Queen!</p>
          <div className="prow">{Array.from({ length: v.drawFromN }).map((_, i) => <PCard key={i} back small onClick={() => send({ k: 'draw', i })} label={`Take card ${i + 1}`} />)}</div>
        </div>
      )}
      <LogBox logs={v.logs} />
      <h3 className="center">Your hand</h3>
      <PHand cards={v.hand} render={(c) => <PCard c={c} />} />
    </div>
  )
}

/* ---------- Bluff ---------- */
function BluffBoard({ v, me, send }) {
  const [sel, setSel] = useState([])
  const my = v.turnId === me && !v.over
  useEffect(() => setSel([]), [v.turnId, v.pileN])
  const claimRank = v.claim ? v.rank : v.rank
  const nextRank = v.claim ? RANK_LABEL(['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((x) => (x === 'A' ? 14 : x))[((C.bluff ? 0 : 0) + ([14, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].indexOf(v.rank) + 1) % 13)]) : RANK_LABEL(v.rank)
  return (
    <div className="stack">
      <Status v={v} me={me} />
      <Seats v={v} />
      <div className="felt center">
        <div className="trickarea"><Backs n={v.pileN} max={10} />{v.pileN === 0 && <span className="muted small">Pile is empty</span>}</div>
        <p style={{ color: '#fff', margin: '8px 0 0' }}><b>{v.pileN} cards</b> in the pile{v.claim ? ` · ${nm(v, v.claim.by)} claims ${v.claim.n} × ${RANK_LABEL(v.claim.rank)}` : ''}</p>
        {v.last && (
          <div className="pop" style={{ marginTop: 8 }}>
            <p className="small" style={{ color: v.last.truth ? '#7dffb0' : '#ff9b9b', margin: 2 }}>{nm(v, v.last.claimant)} {v.last.truth ? 'told the truth' : 'was bluffing'}:</p>
            <PRow cards={v.last.cards} />
          </div>
        )}
      </div>
      <LogBox logs={v.logs} />
      {my && (
        <div className="card center pop">
          {v.canCall && <button className="btn" style={{ background: 'linear-gradient(135deg,#ff5b5b,#c1121f)', color: '#fff' }} onClick={() => send({ k: 'call' })}>🚨 Call bluff on {nm(v, v.claim.by)}</button>}
          <h3 style={{ marginTop: 10 }}>Or put down cards as {v.canCall ? RANK_LABEL(([14, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13][([14, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].indexOf(v.rank) + 1) % 13])) : RANK_LABEL(v.rank)}s</h3>
          <p className="muted small">Select 1 to 4 cards. You may lie!</p>
          <button className="btn" disabled={!sel.length} onClick={() => send({ k: 'play', ids: sel })}>Play {sel.length || ''} face down</button>
        </div>
      )}
      <PHand cards={v.hand} render={(c) => <PCard c={c} up={sel.includes(c.id)} onClick={my ? () => setSel((s) => (s.includes(c.id) ? s.filter((x) => x !== c.id) : s.length < 4 ? [...s, c.id] : s)) : undefined} />} />
    </div>
  )
}

/* ---------- Sevens ---------- */
const MiniTile = ({ r, s }) => (
  <span className="pc xs" style={{ width: 23, height: 31, background: '#fffdf7', color: isRed({ s }) ? '#c8102e' : '#14161f', fontWeight: 800, fontSize: 11, lineHeight: '12px', display: 'inline-flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'Georgia,serif', animation: 'none' }}>
    {RANK_LABEL(r)}<span>{SUIT_SYM[s]}</span>
  </span>
)
function SevensBoard({ v, me, send }) {
  const my = v.turnId === me && !v.over
  const none = my && !v.playable.length
  return (
    <div className="stack">
      <Status v={v} me={me} />
      <Seats v={v} />
      <div className="felt">
        {SUITS.map((s) => (
          <div key={s} style={{ display: 'flex', gap: 2, justifyContent: 'center', marginBottom: 4 }}>
            {Array.from({ length: 13 }, (_, i) => i + 2).map((r) => v.board[s].includes(r) ? <MiniTile key={r} r={r} s={s} /> : <span key={r} style={{ width: 23, height: 31, borderRadius: 3, border: '1px dashed #ffffff40', display: 'inline-block' }} />)}
          </div>
        ))}
      </div>
      <LogBox logs={v.logs} />
      {none && <button className="btn" onClick={() => send({ k: 'pass' })}>No move: pass</button>}
      <HandView cards={v.hand} legalIds={my ? v.playable : []} onPlay={(c) => send({ k: 'play', id: c.id })} />
      <p className="muted center small">{v.must ? 'The 7 of diamonds starts the game.' : 'Play a 7, or a card next to one already on the table (same suit). First to empty their hand wins.'}</p>
    </div>
  )
}

/* ---------- War ---------- */
function WarBoard({ v, me, send }) {
  const [a, b] = v.seats
  return (
    <div className="stack">
      <div className="pill">{v.over ? '🏆 ' + nm(v, v.winners[0]) + ' wins!' : `Round ${v.rounds}`}</div>
      <div className="seats">{v.seats.map((x) => <span key={x.id} className="seat">{x.name}{x.bot ? ' (bot)' : ''} <b>{x.n}</b></span>)}</div>
      <div className="felt">
        <div className="trickarea" style={{ gap: 26, alignItems: 'center' }}>
          {v.table ? (
            <>
              <span className="tc"><PCard c={v.table.a} />{a.name}</span>
              <b style={{ color: '#fff' }}>VS</b>
              <span className="tc"><PCard c={v.table.b} />{b.name}</span>
            </>
          ) : <><PCard back /><PCard back /></>}
        </div>
        {v.table?.war && <p className="center" style={{ color: '#ffd166', fontWeight: 800 }}>⚔️ WAR! {v.stash} cards on the table</p>}
      </div>
      <LogBox logs={v.logs} />
      {!v.over && <div className="hrow"><button className="btn" onClick={() => send({ k: 'flip' })}>Flip cards</button><button className="btn ghost" onClick={() => send({ k: 'flip10' })}>Flip 10 rounds</button></div>}
      <p className="muted center small">Higher card takes both. If they match, it is WAR: three cards go face down and the next flip decides.</p>
    </div>
  )
}

/* ---------- Donkey ---------- */
function DonkeyBoard({ v, me, send }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  const iGrabbed = v.seats.find((x) => x.id === me)?.grabbed
  const stuck = v.phase === 'grab' && now - v.alertAt > 8000
  return (
    <div className="stack">
      <div className="pill">{v.over ? `🫏 ${nm(v, v.donkey)} is the DONKEY!` : v.phase === 'grab' ? '🚨 Four of a kind! GRAB!' : v.phase === 'result' ? 'Round over' : `Round ${v.round} · pass a card left`}</div>
      <div className="seats">
        {v.seats.map((x) => (
          <span key={x.id} className="seat">{x.name}{x.bot ? ' (bot)' : ''} <b style={{ letterSpacing: 2 }}>{x.letters || '-'}</b>{v.phase === 'pass' && x.chosen ? ' ✓' : ''}{v.phase === 'grab' && x.grabbed ? ' ✋' : ''}</span>
        ))}
      </div>
      <LogBox logs={v.logs} />
      {v.phase === 'grab' && (
        <div className="card center pop">
          <button className="btn" style={{ fontSize: '1.6rem', padding: 22, background: iGrabbed ? undefined : 'linear-gradient(135deg,#ff5b5b,#c1121f)', color: iGrabbed ? undefined : '#fff' }} disabled={iGrabbed} onClick={() => send({ k: 'grab' })}>{iGrabbed ? 'Grabbed! Waiting for others...' : '✋ GRAB!'}</button>
          {stuck && <button className="btn ghost small" onClick={() => send({ k: 'force' })}>Someone is slow: finish round</button>}
        </div>
      )}
      {v.phase === 'result' && v.order && (
        <div className="card pop">
          <h3>Order of hands down</h3>
          {v.order.map((id, i) => <div className="row" key={id}><span>{i + 1}. {nm(v, id)}</span><b>{id === v.loser ? 'last! +letter' : ''}</b></div>)}
          {!v.over && <button className="btn" onClick={() => send({ k: 'next' })}>Next round</button>}
        </div>
      )}
      {v.phase === 'pass' && <p className="muted center small">{v.myChosen ? 'Waiting for the others to choose...' : 'Tap the card you want to pass to your left. Collect 4 of the same rank.'}</p>}
      <PHand cards={v.hand} render={(c) => <PCard c={c} hl={v.phase === 'pass' && !v.myChosen} onClick={v.phase === 'pass' && !v.myChosen ? () => send({ k: 'pass', id: c.id }) : undefined} />} />
    </div>
  )
}

const mk = (impl, Board, extra = {}) => ({ min: 1, max: 4, start: (p, m) => impl.start(p, m), act: (s, pid, d) => impl.act(s, pid, d), view: (s, pid) => impl.view(s, pid), Board, ...extra })
const BM = { modes: { standard: { name: 'With bots', desc: 'Empty seats are filled by computer players.' }, fewer: { name: 'Fewer bots', desc: 'Only as many bots as needed to start.' } } }
export const eights = mk(C.eights, EightsBoard, { id: 'eights', max: 7, ...BM })
export const gofish = mk(C.gofish, GoFishBoard, { id: 'gofish', max: 6, ...BM })
export const oldmaid = mk(C.oldmaid, OldMaidBoard, { id: 'oldmaid', max: 6, ...BM })
export const bluff = mk(C.bluff, BluffBoard, { id: 'bluff', max: 8, ...BM })
export const sevens = mk(C.sevens, SevensBoard, { id: 'sevens', max: 8, ...BM })
export const war = mk(C.war, WarBoard, { id: 'war', max: 2 })
export const donkey = mk(C.donkey, DonkeyBoard, { id: 'donkey', max: 6, ...BM })
