import { useState, useEffect, useRef } from 'react'
import { Dices } from 'lucide-react'
import { Stat, Win, COLS } from './nk.jsx'
import { AnimatedDice, SoundToggle, useReducedMotion } from '../../anim.jsx'
import * as L from './logic3.js'

/* ================= Yatzy ================= */
const DP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
const Die = ({ n }) => <span style={{ display: 'grid', gridTemplateColumns: 'repeat(3,9px)', gap: 4, padding: 8, background: '#f5f1e6', borderRadius: 9 }}>{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ width: 9, height: 9, borderRadius: '50%', background: DP[n].includes(i) ? '#111' : 'transparent' }} />)}</span>
function Yatzy({ report }) {
  const fresh = () => ({ dice: [1, 1, 1, 1, 1], held: [false, false, false, false, false], rolls: 0, sc: Array(13).fill(null) })
  const [g, setG] = useState(fresh)
  const [rolling, setRolling] = useState(false)
  const rm = useReducedMotion()
  const rollTimer = useRef(null)
  useEffect(() => () => clearTimeout(rollTimer.current), [])
  const done = g.sc.every((v) => v != null)
  // The roll result is decided here by the game logic first; the dice animation
  // only reveals it. Input is blocked until the reveal finishes.
  const roll = () => {
    if (g.rolls >= 3 || done || rolling) return
    setRolling(true)
    setG({ ...g, dice: g.dice.map((d, i) => (g.held[i] && g.rolls > 0 ? d : 1 + Math.floor(Math.random() * 6))), rolls: g.rolls + 1 })
    rollTimer.current = setTimeout(() => setRolling(false), rm ? 80 : 1350)
  }
  const pick = (ci) => {
    if (g.rolls === 0 || g.sc[ci] != null || rolling) return
    const sc = g.sc.map((v, i) => (i === ci ? L.yScore(ci, g.dice) : v))
    setG({ ...fresh(), sc })
    if (sc.every((v) => v != null)) report?.(L.yTotal(sc))
  }
  const up = g.sc.slice(0, 6).reduce((a, v) => a + (v ?? 0), 0)
  return (
    <div className="stack">
      <Stat items={[['Total', L.yTotal(g.sc)], ['Rolls left', 3 - g.rolls], ['Turn', `${Math.min(13, g.sc.filter((v) => v != null).length + 1)}/13`]]} />
      <div className="nk-row" style={{ gap: 8 }}>
        {g.dice.map((d, i) => {
          const frozen = g.held[i] && g.rolls > 0
          return (
            <button key={i} data-testid="die" disabled={g.rolls === 0 || done || rolling} onClick={() => setG({ ...g, held: g.held.map((h, k) => (k === i ? !h : h)) })} className="chip" style={{ padding: 3, borderColor: frozen ? '#22D3EE' : undefined, background: frozen ? '#12304a' : undefined }}>
              <AnimatedDice value={d} rollSeq={frozen ? -1 : g.rolls} size={46} ms={600 + i * 90} sound={i === 0} active={!frozen} />
            </button>
          )
        })}
      </div>
      <p className="muted center small">{g.rolls === 0 ? 'Roll the dice to start your turn.' : 'Tap dice to hold them, roll again, then pick a line to score.'}</p>
      <div className="nk-row">
        <button className="btn" disabled={g.rolls >= 3 || done || rolling} onClick={roll}><Dices size={18} />{rolling ? 'Rolling...' : g.rolls === 0 ? 'Roll' : 'Roll again'}</button>
        <SoundToggle />
      </div>
      <div className="card" style={{ gap: 4 }}>
        {L.YCATS.map((n, ci) => (
          <button key={n} disabled={g.sc[ci] != null || g.rolls === 0} onClick={() => pick(ci)} className="row" style={{ background: 'transparent', border: 0, color: '#fff', padding: '6px 4px', borderBottom: '1px solid #27314a', opacity: g.sc[ci] != null ? 0.6 : 1, width: '100%', cursor: 'pointer' }}>
            <span>{n}</span><b style={{ color: g.sc[ci] != null ? '#fff' : '#FACC15' }}>{g.sc[ci] != null ? g.sc[ci] : g.rolls ? '+' + L.yScore(ci, g.dice) : '-'}</b>
          </button>
        ))}
        <p className="muted small">Upper section {up}/63 (35 bonus at 63). Full house 25, small straight 30, large straight 40, five of a kind 50.</p>
      </div>
      {done && <Win title={`Final score: ${L.yTotal(g.sc)} 🎲`}><button className="btn" onClick={() => setG(fresh())}>Play again</button></Win>}
    </div>
  )
}
export const yatzy = { id: 'yatzy', Solo: Yatzy }

/* ================= Dominoes (vs computer) ================= */
const Pip = ({ n }) => { const P = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n]; return <span style={{ display: 'grid', gridTemplateColumns: 'repeat(3,5px)', gap: 1.5, padding: 2 }}>{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ width: 5, height: 5, borderRadius: '50%', background: P.includes(i) ? '#111' : 'transparent' }} />)}</span> }
const Tile = ({ t, onClick, hl, v, dim }) => <button onClick={onClick} className="nk-cell" style={{ display: 'flex', flexDirection: v ? 'column' : 'row', background: '#f5f1e6', borderRadius: 6, padding: 2, gap: 2, boxShadow: hl ? '0 0 0 3px #22D3EE' : 'inset 0 -2px #0003', opacity: dim ? 0.5 : 1, cursor: onClick ? 'pointer' : 'default' }}><Pip n={t[0]} /><span style={{ width: v ? '80%' : 1, height: v ? 1 : '80%', background: '#999' }} /><Pip n={t[1]} /></button>
function Dominoes({ report }) {
  const [st, setSt] = useState(() => L.dealDominoes())
  const [msg, setMsg] = useState('Your move.')
  const [pickSide, setPickSide] = useState(null)
  const over = L.domOver(st)
  const rep = useRef(false)
  useEffect(() => { if (over && !rep.current) { rep.current = true; if (over.winner === 0) report?.(over.pts) } }, [over])
  useEffect(() => {
    if (over || st.turn !== 1) return
    const id = setTimeout(() => { const before = st.hands[1].length + st.stock.length; const n = L.domStep(st, 1, L.botChoose); setMsg(n.passes > st.passes ? 'Computer passed.' : n.hands[1].length > st.hands[1].length ? 'Computer drew and played.' : 'Computer played.'); setSt(n) }, 600)
    return () => clearTimeout(id)
  }, [st, over])
  const plays = L.playsFor(st, 0)
  const mine = st.turn === 0 && !over
  const doPlay = (i, side) => { setPickSide(null); setSt(L.playTile(st, 0, i, side)); setMsg('Computer thinking...') }
  const tapTile = (i) => {
    if (!mine) return
    const opts = plays.filter((p) => p.i === i)
    if (!opts.length) return
    if (opts.length === 1) doPlay(i, opts[0].side)
    else setPickSide(i)
  }
  const canDraw = mine && !plays.length && st.stock.length > 0
  const mustPass = mine && !plays.length && !st.stock.length
  return (
    <div className="stack">
      <Stat items={[['Computer tiles', st.hands[1].length], ['Boneyard', st.stock.length]]} />
      <div className="card dark" style={{ minHeight: 120, flexDirection: 'row', flexWrap: 'wrap', gap: 3, alignContent: 'flex-start' }}>
        {st.chain.length ? st.chain.map((t, i) => <Tile key={i} t={t} v={false} />) : <span className="muted">Play any tile to start the line.</span>}
      </div>
      <p className="muted center">{over ? '' : msg}</p>
      <div className="nk-row" style={{ gap: 6 }}>
        {st.hands[0].map((t, i) => <Tile key={i + '-' + t.join()} t={t} v onClick={() => tapTile(i)} hl={mine && plays.some((p) => p.i === i)} dim={mine && !plays.some((p) => p.i === i)} />)}
      </div>
      {pickSide != null && <div className="nk-row"><button className="btn ghost" onClick={() => doPlay(pickSide, 'L')}>◀ Left end</button><button className="btn ghost" onClick={() => doPlay(pickSide, 'R')}>Right end ▶</button></div>}
      {canDraw && <button className="btn" onClick={() => setSt(L.drawTile(st, 0))}>Draw from boneyard</button>}
      {mustPass && <button className="btn" onClick={() => setSt(L.passTurn(st, 0))}>Pass (no moves)</button>}
      {over && <Win title={over.winner === 0 ? `You win! +${over.pts} 🎉` : over.winner === 1 ? `Computer wins by ${over.pts}` : 'Draw'} sub={`Left in your hand: ${L.pips(st.hands[0])}, computer: ${L.pips(st.hands[1])}`}><button className="btn" onClick={() => { rep.current = false; setSt(L.dealDominoes()); setMsg('Your move.') }}>Play again</button></Win>}
    </div>
  )
}
export const dominoes = { id: 'dominoes', Solo: Dominoes }

/* ================= Guess the Person ================= */
const Face = ({ f, size = 56 }) => (
  <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true">
    {f.long && <rect x="9" y="14" width="42" height="40" rx="14" fill={L.HAIR[f.hair]} />}
    <circle cx="30" cy="31" r="17" fill={L.SKIN[f.skin]} />
    {f.beard && <path d="M14 34 Q30 62 46 34 Q30 46 14 34" fill={L.HAIR[f.hair]} />}
    <path d={f.long ? 'M12 30 Q12 10 30 10 Q48 10 48 30 Q40 18 30 20 Q20 18 12 30' : 'M13 28 Q14 12 30 13 Q46 12 47 28 Q38 20 30 21 Q22 20 13 28'} fill={L.HAIR[f.hair]} />
    <circle cx="23" cy="30" r="2" fill="#222" /><circle cx="37" cy="30" r="2" fill="#222" />
    <path d="M25 39 Q30 42 35 39" stroke="#7a3b2e" strokeWidth="2" fill="none" strokeLinecap="round" />
    {f.glasses && <g fill="none" stroke="#111" strokeWidth="1.8"><circle cx="23" cy="30" r="5.5" /><circle cx="37" cy="30" r="5.5" /><line x1="28.5" y1="30" x2="31.5" y2="30" /></g>}
    {f.hat && <g><rect x="10" y="15" width="40" height="5" rx="2.5" fill="#3b82f6" /><path d="M17 16 Q30 0 43 16 Z" fill="#3b82f6" /></g>}
  </svg>
)
function GuessPerson({ report }) {
  const init = () => { const faces = L.makeFaces(24); return { faces, secret: Math.floor(Math.random() * 24), out: new Set(), asked: [], over: null } }
  const [g, setG] = useState(init)
  const [last, setLast] = useState('')
  const ask = (qi) => {
    if (g.over || g.asked.includes(qi)) return
    const q = L.QUESTIONS[qi], ans = q.f(g.faces[g.secret])
    const out = new Set(g.out)
    g.faces.forEach((f, i) => { if (q.f(f) !== ans) out.add(i) })
    setG({ ...g, out, asked: [...g.asked, qi] })
    setLast(`${q.t} ${ans ? 'YES' : 'NO'}`)
  }
  const guess = (i) => {
    if (g.over || g.out.has(i)) return
    if (i === g.secret) { setG({ ...g, over: 'win' }); report?.(g.asked.length) } else { const out = new Set(g.out); out.add(i); setG({ ...g, out, over: 'lose' }) }
  }
  return (
    <div className="stack">
      <Stat items={[['Questions', g.asked.length], ['Left', 24 - g.out.size]]} />
      <p className="center" style={{ fontWeight: 700, minHeight: 24 }}>{last || 'The computer picked a secret person. Ask questions to narrow it down.'}</p>
      <div className="nk-board" style={{ maxWidth: 360, display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 4 }}>
        {g.faces.map((f, i) => <button key={i} onClick={() => guess(i)} className="nk-cell" style={{ background: g.over && i === g.secret ? '#2fd48a' : '#1b2440', opacity: g.out.has(i) ? 0.15 : 1, padding: 2 }}><Face f={f} size={50} /></button>)}
      </div>
      <div className="nk-row">{L.QUESTIONS.map((q, i) => <button key={i} className="chip" disabled={g.asked.includes(i) || !!g.over} style={{ padding: '6px 10px', fontSize: '.8rem' }} onClick={() => ask(i)}>{q.t}</button>)}</div>
      <p className="muted center small">Faces that do not fit an answer fade out. When you are sure, tap the face you think is the secret person. Fewer questions is better.</p>
      {g.over && <Win title={g.over === 'win' ? `Got them in ${g.asked.length} questions! 🎉` : 'Wrong guess'} sub={g.over === 'lose' ? 'The secret person is highlighted in green.' : ''}><button className="btn" onClick={() => { setG(init()); setLast('') }}>Play again</button></Win>}
    </div>
  )
}
export const guesswho = { id: 'guesswho', Solo: GuessPerson }
