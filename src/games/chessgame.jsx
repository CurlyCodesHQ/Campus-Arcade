import { useState, useEffect, useRef } from 'react'
import { fromFen, legalMoves, applyMove, status, aiMove, PIECE, isW, toState } from './chess.js'
import { nameOf } from '../util.js'
import { SoundToggle, VictoryOverlay, sfx, usePrev } from '../anim.jsx'

function ChessBoardUI({ s, white, last, canMove, onMove }) {
  const [sel, setSel] = useState(-1)
  const prevB = usePrev(s.b)
  useEffect(() => {
    if (!last) return
    if (prevB && prevB[last.to]) sfx.capture()
    else sfx.move()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last])
  const moves = legalMoves(s)
  const targets = sel >= 0 ? moves.filter((m) => m.from === sel) : []
  const kingCheck = (() => {
    const k = s.b.indexOf(s.turn === 'w' ? 'K' : 'k')
    return moves.length === 0 || status(s) === 'check' ? k : -1
  })()
  useEffect(() => setSel(-1), [s])
  const order = [...Array(64).keys()]
  if (!white) order.reverse()
  const tap = (i) => {
    if (!canMove) return
    const t = targets.find((m) => m.to === i)
    if (t) return onMove(t)
    const p = s.b[i]
    setSel(p && isW(p) === (s.turn === 'w') ? i : -1)
  }
  return (
    <div className="board" style={{ gridTemplateColumns: 'repeat(8,1fr)', width: '100%', maxWidth: 420, gap: 0 }}>
      {order.map((i) => {
        const r = Math.floor(i / 8), c = i % 8, dark = (r + c) % 2
        const tg = targets.find((m) => m.to === i)
        const bg = i === sel ? '#f2d64b' : last && (last.from === i || last.to === i) ? (dark ? '#b8a64a' : '#e6dc8c') : i === kingCheck ? '#ff7b7b' : dark ? '#7a8fb5' : '#dfe6f3'
        const p = s.b[i]
        const movedHere = !!(last && last.to === i && p)
        const mvStyle = movedHere ? { '--dx': ((last.from % 8) - (i % 8)) * 100 + '%', '--dy': (Math.floor(last.from / 8) - Math.floor(i / 8)) * 100 + '%' } : undefined
        return (
          <button key={i} className={'sq' + (i === kingCheck ? ' checkpulse' : '')} onClick={() => tap(i)} style={{ background: bg, position: 'relative', fontSize: 'min(8.5vw,36px)', color: p && isW(p) ? '#fff' : '#111', textShadow: p && isW(p) ? '0 0 2px #000,0 0 2px #000,0 0 3px #000' : 'none' }}>
            {p ? <span key={last ? last.from + '-' + last.to : 'still'} className={movedHere ? 'chmove' : ''} style={{ display: 'inline-block', ...mvStyle }}>{PIECE[p]}</span> : ''}
            {tg && <span style={{ position: 'absolute', width: p ? '90%' : '30%', height: p ? '90%' : '30%', borderRadius: '50%', background: p ? 'transparent' : '#2fd48a99', border: p ? '3px solid #2fd48a' : 'none', pointerEvents: 'none' }} />}
          </button>
        )
      })}
    </div>
  )
}
// pieces: white shown as filled glyphs with outline, black as filled dark. Use solid glyphs for both for readability.
const SOLID = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
Object.assign(PIECE, SOLID)

function ChessWinFx({ over, me, players }) {
  useEffect(() => {
    if (over?.winner) sfx.win()
  }, [over])
  return <VictoryOverlay show={!!over?.winner} title={over?.winner === me ? 'You win! 🏆' : over?.winner ? nameOf(players, over.winner) + ' wins! 🏆' : ''} sub={over?.text || ''} />
}

const endText = (st, turn) => ({ mate: turn === 'w' ? 'Checkmate. Black wins' : 'Checkmate. White wins', stalemate: 'Stalemate: draw', insufficient: 'Draw: not enough pieces', fifty: 'Draw: 50-move rule' }[st])

export const chess = {
  id: 'chess',
  start(players) {
    const o = Math.random() < 0.5 ? [0, 1] : [1, 0]
    return { pl: [players[o[0]].id, players[o[1]].id], st: toState(fromFen()), last: null, over: null, wins: {}, flip: false }
  },
  act(s, pid, d, players, isHost) {
    const white = s.st.turn === 'w'
    if (d.k === 'move' && !s.over && s.pl[white ? 0 : 1] === pid) {
      const m = legalMoves(s.st).find((x) => x.from === d.m.from && x.to === d.m.to && (x.promo || '') === (d.m.promo || ''))
      if (!m) return
      s.st = toState(applyMove(s.st, m))
      s.last = { from: m.from, to: m.to }
      const st = status(s.st)
      if (['mate', 'stalemate', 'insufficient', 'fifty'].includes(st)) {
        s.over = { st, text: endText(st, s.st.turn) }
        if (st === 'mate') {
          const w = s.pl[white ? 0 : 1]
          s.over.winner = w
          s.wins[w] = (s.wins[w] || 0) + 1
        }
      }
    } else if (d.k === 'resign' && !s.over && s.pl.includes(pid)) {
      const w = s.pl.find((i) => i !== pid)
      s.over = { st: 'resign', text: 'Resigned', winner: w }
      s.wins[w] = (s.wins[w] || 0) + 1
    } else if (d.k === 'again' && s.over) {
      s.pl = [s.pl[1], s.pl[0]]
      s.st = toState(fromFen())
      s.last = null
      s.over = null
    }
  },
  view(s) {
    return { pl: s.pl, st: s.st, last: s.last, over: s.over, wins: s.wins, check: status(s.st) === 'check' }
  },
  Board({ v, me, players, send }) {
    const myWhite = v.pl[0] === me
    const turnId = v.pl[v.st.turn === 'w' ? 0 : 1]
    const head = v.over ? (v.over.winner ? (v.over.winner === me ? 'You win! 🎉 ' : nameOf(players, v.over.winner) + ' wins. ') : '') + v.over.text : turnId === me ? (v.check ? '👉 Your turn (you are in check!)' : '👉 Your turn') : `${nameOf(players, turnId)}'s turn`
    return (
      <div className="stack">
        <div className="pill">{head}</div>
        <div className="seats">
          {v.pl.map((i, k) => <span key={i} className="seat">{k === 0 ? '⬜' : '⬛'} {nameOf(players, i)} <b>{v.wins[i] || 0}</b></span>)}
        </div>
        <ChessBoardUI s={v.st} white={myWhite} last={v.last} canMove={!v.over && turnId === me} onMove={(m) => send({ k: 'move', m: { from: m.from, to: m.to, promo: m.promo === 'q' || !m.promo ? m.promo : undefined } })} />
        <p className="muted center small">You are {myWhite ? 'white (bottom)' : 'black (bottom)'}. Pawns promote to a queen.</p>
        <div className="hrow"><SoundToggle /></div>
        {v.over ? <button className="btn" onClick={() => send({ k: 'again' })}>Play again (swap colors)</button> : <button className="btn ghost" onClick={() => confirm('Resign this game?') && send({ k: 'resign' })}>Resign</button>}
        <ChessWinFx over={v.over} me={me} players={players} />
      </div>
    )
  },
}

function ChessAI({ report }) {
  const [level, setLevel] = useState(0)
  const [s, setS] = useState(fromFen())
  const [last, setLast] = useState(null)
  const [thinking, setThinking] = useState(false)
  const done = useRef(false)
  const st = status(s)
  const over = ['mate', 'stalemate', 'insufficient', 'fifty'].includes(st)
  const onMove = (m) => {
    const mm = m.promo && m.promo !== 'q' ? legalMoves(s).find((x) => x.from === m.from && x.to === m.to && x.promo === 'q') : m
    setS(applyMove(s, mm))
    setLast({ from: mm.from, to: mm.to })
  }
  useEffect(() => {
    if (!level || over || s.turn !== 'b') return
    setThinking(true)
    const t = setTimeout(() => {
      const m = aiMove(s, level)
      if (m) {
        setS(applyMove(s, m))
        setLast({ from: m.from, to: m.to })
      }
      setThinking(false)
    }, 300)
    return () => clearTimeout(t)
  }, [s, level])
  if (!level)
    return (
      <div className="card center pop">
        <h3>Pick a level</h3>
        <div className="hrow">
          {[['Easy', 1], ['Medium', 2], ['Hard', 3]].map(([n, l]) => <button key={l} className="btn" onClick={() => setLevel(l)}>{n}</button>)}
        </div>
        <p className="muted small">You play white. Easy makes mistakes, Hard thinks 3 moves ahead (it is still a small engine, not a grandmaster).</p>
      </div>
    )
  const won = st === 'mate' && s.turn === 'b'
  return (
    <div className="stack">
      <div className="pill">{over ? (st === 'mate' ? (won ? 'Checkmate! You win 🎉' : 'Checkmate. Computer wins') : 'Draw') : thinking ? 'Computer is thinking...' : st === 'check' ? 'Your turn (check!)' : 'Your turn'}</div>
      <ChessBoardUI s={s} white last={last} canMove={!over && s.turn === 'w'} onMove={onMove} />
      <button className="btn ghost" onClick={() => { setS(fromFen()); setLast(null); setLevel(0) }}>New game</button>
      <VictoryOverlay show={over && st === 'mate'} title={won ? 'You win! 🏆' : 'Computer wins'} sub="Checkmate" />
    </div>
  )
}
export const chessai = { id: 'chessai', Solo: ChessAI }
