import { useState, useEffect } from 'react'
import { initial, legalMoves, applyMove, aiMove } from './checkers.js'
import { nameOf } from '../util.js'
import { SoundToggle, VictoryOverlay, sfx, usePrev } from '../anim.jsx'

function CheckersUI({ b, side, white, last, canMove, onMove }) {
  const [sel, setSel] = useState(-1)
  const prevB = usePrev(b)
  useEffect(() => {
    if (!last) return
    if (prevB && prevB.filter(Boolean).length > b.filter(Boolean).length) sfx.capture()
    else sfx.move()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last])
  const moves = legalMoves(b, side)
  const movable = new Set(moves.map((m) => m.from))
  const targets = sel >= 0 ? moves.filter((m) => m.from === sel) : []
  useEffect(() => setSel(-1), [b])
  const order = [...Array(64).keys()]
  if (!white) order.reverse()
  const tap = (i) => {
    if (!canMove) return
    const t = targets.find((m) => m.path[m.path.length - 1] === i)
    if (t) return onMove(t)
    setSel(movable.has(i) ? i : -1)
  }
  return (
    <div className="board" style={{ gridTemplateColumns: 'repeat(8,1fr)', width: '100%', maxWidth: 420, gap: 0 }}>
      {order.map((i) => {
        const r = Math.floor(i / 8), c = i % 8, dark = (r + c) % 2
        const p = b[i]
        const tg = targets.some((m) => m.path[m.path.length - 1] === i)
        const bg = !dark ? '#e8dcc0' : i === sel ? '#c9a227' : last && (last.from === i || last.to === i) ? '#6b8f5e' : '#4a5a7a'
        const movedHere = !!(last && last.to === i && p)
        const mvStyle = movedHere ? { '--dx': ((last.from % 8) - (i % 8)) * 100 + '%', '--dy': (Math.floor(last.from / 8) - Math.floor(i / 8)) * 100 + '%' } : undefined
        return (
          <button key={i} className="sq" onClick={() => tap(i)} style={{ background: bg, position: 'relative' }}>
            {p && (
              <span key={last ? last.from + '-' + last.to : 'still'} className={movedHere ? 'chmove' : ''} style={{ width: '78%', height: '78%', borderRadius: '50%', background: p.toLowerCase() === 'w' ? '#f7f3ea' : '#222', border: '3px solid ' + (p.toLowerCase() === 'w' ? '#bbb' : '#000'), boxShadow: movable.has(i) && canMove ? '0 0 0 3px #2fd48a' : '0 2px 4px #0006', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d4a017', ...mvStyle }}>
                {p === 'W' || p === 'B' ? '♛' : ''}
              </span>
            )}
            {tg && <span style={{ position: 'absolute', width: '30%', height: '30%', borderRadius: '50%', background: '#2fd48a', pointerEvents: 'none' }} />}
          </button>
        )
      })}
    </div>
  )
}
function CheckersWinFx({ winner, me, players }) {
  useEffect(() => {
    if (winner) sfx.win()
  }, [winner])
  return <VictoryOverlay show={!!winner} title={winner === me ? 'You win! 🏆' : winner ? nameOf(players, winner) + ' wins! 🏆' : ''} sub="Draughts champion" />
}

const count = (b, s) => b.filter((p) => p && p.toLowerCase() === s).length

export const checkers = {
  id: 'checkers',
  start(players) {
    const o = Math.random() < 0.5 ? [0, 1] : [1, 0]
    return { pl: [players[o[0]].id, players[o[1]].id], b: initial(), turn: 'w', last: null, winner: null, wins: {} }
  },
  act(s, pid, d) {
    if (d.k === 'move' && !s.winner && s.pl[s.turn === 'w' ? 0 : 1] === pid) {
      const m = legalMoves(s.b, s.turn).find((x) => x.from === d.m.from && x.path.join() === d.m.path.join())
      if (!m) return
      s.b = applyMove(s.b, m)
      s.last = { from: m.from, to: m.path[m.path.length - 1] }
      s.turn = s.turn === 'w' ? 'b' : 'w'
      if (!legalMoves(s.b, s.turn).length) {
        s.winner = pid
        s.wins[pid] = (s.wins[pid] || 0) + 1
      }
    } else if (d.k === 'again' && s.winner) {
      s.pl = [s.pl[1], s.pl[0]]
      s.b = initial()
      s.turn = 'w'
      s.last = null
      s.winner = null
    }
  },
  view(s) {
    return { pl: s.pl, b: s.b, turn: s.turn, last: s.last, winner: s.winner, wins: s.wins }
  },
  Board({ v, me, players, send }) {
    const myWhite = v.pl[0] === me
    const turnId = v.pl[v.turn === 'w' ? 0 : 1]
    return (
      <div className="stack">
        <div className="pill">{v.winner ? (v.winner === me ? 'You win! 🎉' : nameOf(players, v.winner) + ' wins') : turnId === me ? '👉 Your turn' : `${nameOf(players, turnId)}'s turn`}</div>
        <div className="seats">
          {v.pl.map((i, k) => <span key={i} className="seat">{k === 0 ? '⚪' : '⚫'} {nameOf(players, i)} ({count(v.b, k === 0 ? 'w' : 'b')}) <b>{v.wins[i] || 0}</b></span>)}
        </div>
        <CheckersUI b={v.b} side={v.turn} white={myWhite} last={v.last} canMove={!v.winner && turnId === me} onMove={(m) => send({ k: 'move', m: { from: m.from, path: m.path } })} />
        <div className="hrow"><SoundToggle /></div>
        {v.winner && <button className="btn" onClick={() => send({ k: 'again' })}>Play again (swap colors)</button>}
        <CheckersWinFx winner={v.winner} me={me} players={players} />
        <p className="muted center small">Captures are compulsory. White moves first.</p>
      </div>
    )
  },
}

function CheckersAI() {
  const [level, setLevel] = useState(0)
  const [b, setB] = useState(initial())
  const [turn, setTurn] = useState('w')
  const [last, setLast] = useState(null)
  const over = !legalMoves(b, turn).length
  const onMove = (m) => {
    setB(applyMove(b, m))
    setLast({ from: m.from, to: m.path[m.path.length - 1] })
    setTurn('b')
  }
  useEffect(() => {
    if (!level || over || turn !== 'b') return
    const t = setTimeout(() => {
      const m = aiMove(b, level)
      if (m) {
        setB(applyMove(b, m))
        setLast({ from: m.from, to: m.path[m.path.length - 1] })
      }
      setTurn('w')
    }, 400)
    return () => clearTimeout(t)
  }, [b, turn, level])
  if (!level)
    return (
      <div className="card center pop">
        <h3>Pick a level</h3>
        <div className="hrow">
          {[['Easy', 1], ['Medium', 2], ['Hard', 3]].map(([n, l]) => <button key={l} className="btn" onClick={() => setLevel(l)}>{n}</button>)}
        </div>
        <p className="muted small">You play the light pieces and move first.</p>
      </div>
    )
  return (
    <div className="stack">
      <div className="pill">{over ? (turn === 'b' ? 'You win! 🎉' : 'Computer wins') : turn === 'w' ? '👉 Your turn' : 'Computer is thinking...'}</div>
      <div className="seats"><span className="seat">⚪ You ({count(b, 'w')})</span><span className="seat">⚫ Computer ({count(b, 'b')})</span></div>
      <CheckersUI b={b} side={turn} white last={last} canMove={!over && turn === 'w'} onMove={onMove} />
      <button className="btn ghost" onClick={() => { setB(initial()); setTurn('w'); setLast(null); setLevel(0) }}>New game</button>
    </div>
  )
}
export const checkersai = { id: 'checkersai', Solo: CheckersAI }
