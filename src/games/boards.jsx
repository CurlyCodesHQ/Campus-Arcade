import { useMemo, useRef, useState, useEffect } from 'react'
import { nameOf } from '../util.js'
import { seatsFor, cellOf, ludoMovable, ludoMove, SAFE, RING, HOMECOL, SNAKES, LADDERS, slStep } from './boards.js'
import { AnimatedDice, SoundToggle, usePathWalk, Tok, Burst, VictoryOverlay, sfx } from '../anim.jsx'

const COL = ['#e5383b', '#27ae60', '#f2b705', '#2f80ed']

/* ---- classic Ludo look: SVG board + glossy pawns (visual only) ---- */
const LC = ['#e53935', '#43a047', '#fdb515', '#1e88e5']
const LD = ['#a31515', '#1b6e24', '#c98400', '#0e55a5']
const LL = ['#ff8a80', '#a5e8a0', '#ffe58a', '#9ad0ff']
const starPts = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; return (cx + q * Math.cos(a)).toFixed(3) + ',' + (cy + q * Math.sin(a)).toFixed(3) }).join(' ')
const Defs = () => (
  <defs>
    {LC.map((c, i) => (
      <radialGradient key={i} id={'lp-g' + i} cx="35%" cy="28%" r="75%">
        <stop offset="0" stopColor="#fff" />
        <stop offset="0.25" stopColor={LL[i]} />
        <stop offset="0.65" stopColor={c} />
        <stop offset="1" stopColor={LD[i]} />
      </radialGradient>
    ))}
  </defs>
)
function LudoBoardArt() {
  const cells = []
  const cell = (r, c, fill, key, star, starFill) => {
    cells.push(<rect key={key} x={c} y={r} width="1" height="1" fill={fill} stroke="#8a8f99" strokeWidth="0.04" />)
    if (star) cells.push(<polygon key={key + 's'} points={starPts(c + 0.5, r + 0.52, 0.36, 0.15)} fill={starFill} stroke="#0003" strokeWidth="0.02" />)
  }
  RING.forEach(([r, c], i) => {
    const start = i % 13 === 0, safe = SAFE.has(i)
    cell(r, c, start ? LC[i / 13] : safe ? '#d3d6de' : '#fff', 'r' + i, safe, start ? '#fff' : '#fff')
  })
  HOMECOL.forEach((hc, sd) => hc.forEach(([r, c], i) => cell(r, c, LC[sd], 'h' + sd + i)))
  const yard = []
  ;[[0, 0], [0, 9], [9, 9], [9, 0]].forEach(([r, c], sd) => {
    yard.push(<rect key={'y' + sd} x={c} y={r} width="6" height="6" fill={LC[sd]} />)
    yard.push(<rect key={'t' + sd} x={c + 1} y={r + 1} width="4" height="4" rx="0.7" fill="#fff" stroke="#0002" strokeWidth="0.04" />)
  })
  return (
    <svg viewBox="0 0 15 15" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', borderRadius: 14, display: 'block' }} aria-hidden="true">
      <Defs />
      <rect width="15" height="15" fill="#fff" />
      {yard}
      {cells}
      <polygon points="6,6 9,6 7.5,7.5" fill={LC[1]} />
      <polygon points="9,6 9,9 7.5,7.5" fill={LC[2]} />
      <polygon points="6,9 9,9 7.5,7.5" fill={LC[3]} />
      <polygon points="6,6 6,9 7.5,7.5" fill={LC[0]} />
      <path d="M6 6H9V9H6Z M6 6L9 9 M9 6L6 9" fill="none" stroke="#0003" strokeWidth="0.04" />
      <rect x="0.02" y="0.02" width="14.96" height="14.96" rx="0.6" fill="none" stroke="#0b1020" strokeWidth="0.06" />
    </svg>
  )
}
const Pawn = ({ seat }) => (
  <svg className="pawn" viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
    <ellipse cx="20" cy="35" rx="12" ry="3.6" fill="#0006" />
    <path d="M8 34 C8 27 14 25 16 20 C12 17 13 11 20 11 C27 11 28 17 24 20 C26 25 32 27 32 34 Z" fill={'url(#lp-g' + seat + ')'} stroke={LD[seat]} strokeWidth="1.1" strokeLinejoin="round" />
    <circle cx="20" cy="12" r="6.4" fill={'url(#lp-g' + seat + ')'} stroke={LD[seat]} strokeWidth="1.1" />
    <ellipse cx="17.6" cy="9.6" rx="2.4" ry="1.6" fill="#fff" opacity="0.85" />
    <ellipse cx="14.5" cy="29" rx="1.6" ry="3" fill="#fff" opacity="0.35" transform="rotate(12 14.5 29)" />
  </svg>
)
const rollDie = () => 1 + Math.floor(Math.random() * 6)

/* ---------------- Ludo ---------------- */
export const ludo = {
  id: 'ludo',
  start(players) {
    const seats = seatsFor(players.length)
    const tokens = {}
    seats.forEach((sd) => (tokens[sd] = [-1, -1, -1, -1]))
    return { order: players.map((p) => p.id), seats, tokens, turn: 0, roll: null, canMove: [], note: 'Roll to start. You need a 6 to leave the yard.', winner: null, wins: {}, rollSeq: 0, moveSeq: 0, lastMove: null }
  },
  act(s, pid, d, players) {
    if (s.winner) {
      if (d.k === 'again') {
        s.seats.forEach((sd) => (s.tokens[sd] = [-1, -1, -1, -1]))
        Object.assign(s, { turn: 0, roll: null, canMove: [], winner: null, rollSeq: 0, moveSeq: 0, lastMove: null, note: 'New game. Roll!' })
      }
      return
    }
    if (s.order[s.turn] !== pid) return
    const seat = s.seats[s.turn]
    const nm = nameOf(players, pid)
    const next = () => {
      s.turn = (s.turn + 1) % s.order.length
      s.roll = null
      s.canMove = []
    }
    if (d.k === 'roll' && s.roll === null) {
      const r = rollDie()
      const mv = ludoMovable(s.tokens[seat], r)
      s.lastRoll = r
      s.rollSeq = (s.rollSeq || 0) + 1
      if (!mv.length) {
        s.note = `${nm} rolled ${r}: no move.`
        if (r === 6) {
          s.roll = null
        } else next()
      } else {
        s.roll = r
        s.canMove = mv
        s.note = `${nm} rolled ${r}.`
      }
    } else if (d.k === 'move' && s.roll !== null && s.canMove.includes(d.t)) {
      const roll = s.roll
      const from = s.tokens[seat][d.t]
      const caps = ludoMove(s.tokens, seat, d.t, roll)
      const to = s.tokens[seat][d.t]
      s.moveSeq = (s.moveSeq || 0) + 1
      s.lastMove = { seat, k: d.t, from, to, caps }
      s.note = `${nm} moved a token ${roll}.` + (caps.length ? ' Captured an enemy token! 💥' : '')
      if (s.tokens[seat].every((r) => r === 56)) {
        s.winner = pid
        s.wins[pid] = (s.wins[pid] || 0) + 1
        s.roll = null
        s.canMove = []
        return
      }
      if (roll === 6) {
        s.roll = null
        s.canMove = []
        s.note += ' Rolled a 6, roll again!'
      } else next()
    }
  },
  view(s) {
    return { order: s.order, seats: s.seats, tokens: s.tokens, turnId: s.order[s.turn], roll: s.roll, last: s.lastRoll, canMove: s.canMove, note: s.note, winner: s.winner, wins: s.wins, rollSeq: s.rollSeq || 0, moveSeq: s.moveSeq || 0, lastMove: s.lastMove }
  },
  Board({ v, me, players, send }) {
    const mine = v.turnId === me && !v.winner
    const myIdx = v.order.indexOf(me)
    const [rolling, setRolling] = useState(false)
    const [bursts, setBursts] = useState([])
    const [shakes, setShakes] = useState(() => new Set())
    const prevMoveSeq = useRef(0)
    const burstTimers = useRef([])
    useEffect(() => () => burstTimers.current.forEach(clearTimeout), [])
    useEffect(() => {
      if (v.winner) sfx.win()
    }, [v.winner])

    // Where every token ends up + which cells the moved token walks through.
    const tokensKey = JSON.stringify(v.tokens) + '|' + v.moveSeq
    const { finalCells, paths } = useMemo(() => {
      const fc = {}
      v.seats.forEach((sd) => v.tokens[sd].forEach((r, k) => (fc[sd + '-' + k] = cellOf(sd, r, k))))
      const pt = {}
      if (v.moveSeq > prevMoveSeq.current && v.lastMove) {
        const lm = v.lastMove
        const arr = []
        if (lm.from === -1) {
          for (let r = 0; r <= lm.to; r++) arr.push(cellOf(lm.seat, r, lm.k))
        } else if (lm.to >= 0) {
          for (let r = lm.from + 1; r <= lm.to; r++) arr.push(cellOf(lm.seat, r, lm.k))
        }
        if (arr.length) pt[lm.seat + '-' + lm.k] = arr
        ;(lm.caps || []).forEach((c) => (pt[c.seat + '-' + c.k] = [{ cell: cellOf(c.seat, -1, c.k), ms: 650, jump: true }]))
      }
      prevMoveSeq.current = v.moveSeq
      return { finalCells: fc, paths: pt }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tokensKey])

    const { disp, moving, stepInfo } = usePathWalk(finalCells, paths, {
      stepMs: 130,
      onStep: () => sfx.move(),
      onLand: (key) => {
        const lm = v.lastMove
        if (!lm || key !== lm.seat + '-' + lm.k) return
        const cell = cellOf(lm.seat, lm.to, lm.k)
        if (lm.caps?.length) {
          sfx.capture()
          setBursts((b) => [...b, { id: 'c' + v.moveSeq, cell, ch: '💥' }])
        }
        if (lm.to === 56) {
          sfx.home()
          setBursts((b) => [...b, { id: 'h' + v.moveSeq, cell: [7, 7], ch: '✨' }])
        }
        burstTimers.current.push(setTimeout(() => setBursts((b) => b.slice(1)), 800))
      },
    })

    // Stacking: tokens sharing a final cell shrink and fan out sideways.
    const stackOf = {}
    Object.entries(finalCells).forEach(([k, [r, c]]) => {
      const cellKey = r + ',' + c
      ;(stackOf[cellKey] = stackOf[cellKey] || []).push(k)
    })

    const bg = <LudoBoardArt />

    const shake = (key) => {
      sfx.nope()
      setShakes((s) => new Set(s).add(key))
      setTimeout(() => setShakes((s) => { const n = new Set(s); n.delete(key); return n }), 300)
    }

    const tokens = Object.keys(finalCells).map((key) => {
      const [sd, k] = key.split('-').map(Number)
      const cell = disp[key] || finalCells[key]
      const cellKey = finalCells[key][0] + ',' + finalCells[key][1]
      const stack = stackOf[cellKey] || [key]
      const idx = stack.indexOf(key)
      const count = stack.length
      const isMoving = moving.has(key)
      const belongsToMe = myIdx >= 0 && v.seats[myIdx] === sd
      const can = mine && !rolling && v.roll !== null && belongsToMe && v.canMove.includes(k)
      const si = stepInfo[key] || {}
      const dx = !isMoving && count > 1 ? (idx - (count - 1) / 2) * 34 : 0
      const scale = isMoving ? 0.92 : count > 1 ? 0.62 : 0.86
      return (
        <Tok
          key={key}
          n={15}
          cell={cell}
          dx={dx}
          scale={scale}
          ms={si.ms ?? 130}
          jump={!!si.jump}
          z={isMoving ? 9 : 2 + sd}
          cls={'tok-disc' + (can ? ' can' : '') + (isMoving ? ' moving' : '') + (shakes.has(key) ? ' shake' : '')}
          aria={`${['Red', 'Green', 'Yellow', 'Blue'][sd]} token ${k + 1}`}
          onTap={() => {
            if (can) send({ k: 'move', t: k })
            else if (mine && !rolling && v.roll !== null && belongsToMe) shake(key)
          }}
        >
          <Pawn seat={sd} />
        </Tok>
      )
    })

    return (
      <div className="stack">
        <div className="pill turnpulse" key={v.turnId + (v.winner || '')}>
          {v.winner ? (v.winner === me ? 'You win! 🎉' : nameOf(players, v.winner) + ' wins') : mine ? (v.roll ? `👉 Pick a glowing token (rolled ${v.roll})` : rolling ? '🎲 Rolling...' : '👉 Your turn: roll') : `${nameOf(players, v.turnId)}'s turn`}
        </div>
        <div className="seats">
          {v.order.map((id, i) => <span key={id} className={'seat' + (id === v.turnId && !v.winner ? ' now' : '')}><span style={{ color: COL[v.seats[i]] }}>●</span> {nameOf(players, id)}{id === me ? ' (you)' : ''} {v.tokens[v.seats[i]].filter((r) => r === 56).length}/4 home</span>)}
        </div>
        <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(15,1fr)', gridTemplateRows: 'repeat(15,1fr)', width: '100%', maxWidth: 420, aspectRatio: '1', alignSelf: 'center', gap: 0, background: '#fff', borderRadius: 14, padding: 0, boxShadow: '0 6px 22px #000a, 0 0 0 3px #0b1020' }}>
          {bg}
          <div className="toklayer">
            {tokens}
            {bursts.map((b) => <Burst key={b.id} cell={b.cell} n={15} ch={b.ch} />)}
          </div>
        </div>
        <div className="center">
          <div className="hrow" style={{ gap: 14 }}>
            <AnimatedDice value={v.roll || v.last || null} rollSeq={v.rollSeq} size={58} onRolling={setRolling} />
            <SoundToggle />
          </div>
          <p className="muted">{v.note}</p>
          {mine && v.roll === null && <button className="btn" disabled={rolling} onClick={() => send({ k: 'roll' })}>Roll 🎲</button>}
          {v.winner && <button className="btn" onClick={() => send({ k: 'again' })}>Play again</button>}
          <p className="muted small">Your color: <span style={{ color: COL[v.seats[myIdx]] }}>●</span></p>
        </div>
        <VictoryOverlay show={!!v.winner} title={v.winner === me ? 'You win! 🏆' : `${nameOf(players, v.winner)} wins! 🏆`} sub="Ludo champion" />
      </div>
    )
  },
}

/* ---------------- Snakes and Ladders ---------------- */
const slCell = (n) => {
  const r = Math.floor((n - 1) / 10), c = (n - 1) % 10
  return [9 - r, r % 2 ? 9 - c : c]
}
export const snakes = {
  id: 'snakes',
  start(players) {
    const pos = {}
    players.forEach((p) => (pos[p.id] = 0))
    return { order: players.map((p) => p.id), pos, turn: 0, note: 'Roll the die!', last: null, winner: null, wins: {}, rollSeq: 0, lastMove: null }
  },
  act(s, pid, d, players) {
    if (s.winner) {
      if (d.k === 'again') {
        s.order.forEach((id) => (s.pos[id] = 0))
        Object.assign(s, { turn: 0, winner: null, note: 'New game!', last: null, rollSeq: 0, lastMove: null })
      }
      return
    }
    if (d.k !== 'roll' || s.order[s.turn] !== pid) return
    const r = rollDie()
    const from = s.pos[pid]
    const res = slStep(from, r)
    const nm = nameOf(players, pid)
    s.last = r
    s.rollSeq = (s.rollSeq || 0) + 1
    s.pos[pid] = res.pos
    s.lastMove = { pid, from, mid: res.jump ? res.jump.from : res.pos, to: res.pos, jump: res.jump }
    s.note = `${nm} rolled ${r}` + (res.jump ? (res.jump.type === 'snake' ? ` and a snake took them from ${res.jump.from} to ${res.jump.to} 🐍` : ` and a ladder took them from ${res.jump.from} to ${res.jump.to} 🪜`) : '.')
    if (res.pos === 100) {
      s.winner = pid
      s.wins[pid] = (s.wins[pid] || 0) + 1
    } else s.turn = (s.turn + 1) % s.order.length
  },
  view(s) {
    return { order: s.order, pos: s.pos, turnId: s.order[s.turn], note: s.note, last: s.last, winner: s.winner, wins: s.wins, rollSeq: s.rollSeq || 0, lastMove: s.lastMove }
  },
  Board({ v, me, players, send }) {
    const mine = v.turnId === me && !v.winner
    const colors = ['#ff4d8d', '#4da3ff', '#2fd48a', '#ffc83d']
    const [rolling, setRolling] = useState(false)
    const prevSeq = useRef(0)
    useEffect(() => {
      if (v.winner) sfx.win()
    }, [v.winner])

    const posKey = JSON.stringify(v.pos) + '|' + v.rollSeq
    const { finalCells, paths } = useMemo(() => {
      const fc = {}
      v.order.forEach((id) => {
        if (v.pos[id] >= 1) fc[id] = slCell(v.pos[id])
      })
      const pt = {}
      const lm = v.lastMove
      if (v.rollSeq > prevSeq.current && lm && lm.to >= 1) {
        const arr = []
        for (let p = Math.max(1, lm.from + 1); p <= lm.mid; p++) arr.push(slCell(p))
        if (lm.jump) arr.push({ cell: slCell(lm.to), ms: 650, jump: true })
        else if (!arr.length) arr.push(slCell(lm.to))
        if (arr.length) pt[lm.pid] = arr
      }
      prevSeq.current = v.rollSeq
      return { finalCells: fc, paths: pt }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [posKey])

    const { disp, moving, stepInfo } = usePathWalk(finalCells, paths, {
      stepMs: 140,
      onStep: () => sfx.move(),
      onLand: (key) => {
        const lm = v.lastMove
        if (lm && lm.pid === key && lm.jump) sfx[lm.jump.type === 'snake' ? 'capture' : 'home']()
      },
    })

    const stackOf = {}
    Object.entries(finalCells).forEach(([k, [r, c]]) => {
      const ck = r + ',' + c
      ;(stackOf[ck] = stackOf[ck] || []).push(k)
    })

    const cells = []
    for (let n = 1; n <= 100; n++) {
      const [r, c] = slCell(n)
      cells.push(
        <div key={n} style={{ gridRow: r + 1, gridColumn: c + 1, background: SNAKES[n] ? '#6b2230' : LADDERS[n] ? '#1f5a3d' : (r + c) % 2 ? '#1d2646' : '#232c52', fontSize: '.55rem', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#c8d0f0', minHeight: 0 }}>
          <span style={{ position: 'absolute', top: 1, left: 2 }}>{n}</span>
          {SNAKES[n] && <span style={{ fontSize: '.8rem' }}>🐍→{SNAKES[n]}</span>}
          {LADDERS[n] && <span style={{ fontSize: '.8rem' }}>🪜→{LADDERS[n]}</span>}
        </div>,
      )
    }
    return (
      <div className="stack">
        <div className="pill turnpulse" key={v.turnId + (v.winner || '')}>
          {v.winner ? (v.winner === me ? 'You win! 🎉' : nameOf(players, v.winner) + ' wins') : mine ? (rolling ? '🎲 Rolling...' : '👉 Your turn') : `${nameOf(players, v.turnId)}'s turn`}
        </div>
        <div className="seats">
          {v.order.map((id, i) => <span key={id} className={'seat' + (id === v.turnId && !v.winner ? ' now' : '')}><span style={{ color: colors[i] }}>●</span> {nameOf(players, id)} @ {v.pos[id] || 'start'}</span>)}
        </div>
        <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(10,1fr)', gridTemplateRows: 'repeat(10,1fr)', width: '100%', maxWidth: 420, aspectRatio: '1', alignSelf: 'center', gap: 1 }}>
          {cells}
          <div className="toklayer">
            {v.order.map((id, i) => {
              if (!finalCells[id]) return null
              const cell = disp[id] || finalCells[id]
              const ck = finalCells[id][0] + ',' + finalCells[id][1]
              const stack = stackOf[ck] || [id]
              const idx = stack.indexOf(id)
              const isMoving = moving.has(id)
              const si = stepInfo[id] || {}
              return (
                <Tok key={id} n={10} cell={cell} dx={!isMoving && stack.length > 1 ? (idx - (stack.length - 1) / 2) * 40 : 0} scale={isMoving ? 0.8 : stack.length > 1 ? 0.55 : 0.66} ms={si.ms ?? 140} jump={!!si.jump} z={isMoving ? 9 : 2} cls={isMoving ? 'moving' : ''} aria={nameOf(players, id)}>
                  <span className="disc" style={{ background: colors[i], border: '2px solid #000a' }} />
                </Tok>
              )
            })}
          </div>
        </div>
        <div className="center">
          <div className="hrow" style={{ gap: 14 }}>
            <AnimatedDice value={v.last} rollSeq={v.rollSeq} size={58} onRolling={setRolling} />
            <SoundToggle />
          </div>
          <p className="muted">{v.note}</p>
          {mine && <button className="btn" disabled={rolling} onClick={() => send({ k: 'roll' })}>Roll 🎲</button>}
          {v.winner && <button className="btn" onClick={() => send({ k: 'again' })}>Play again</button>}
        </div>
        <VictoryOverlay show={!!v.winner} title={v.winner === me ? 'You win! 🏆' : `${nameOf(players, v.winner)} wins! 🏆`} sub="First to 100" />
      </div>
    )
  },
}
