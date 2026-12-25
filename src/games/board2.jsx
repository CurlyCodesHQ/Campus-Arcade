import { useEffect } from 'react'
import { nameOf } from '../util.js'
import { SoundToggle, VictoryOverlay, sfx, usePrev } from '../anim.jsx'
import { rvStart, rvMoves, rvPlay, mcStart, mcSow, DB, dbDraw, randomFleet } from './board2.js'

const Seats = ({ pl, players, wins, extra }) => (
  <div className="seats">
    {pl.map((i, k) => <span key={i} className="seat">{extra[k]} {nameOf(players, i)} <b>{wins[i] || 0}</b></span>)}
  </div>
)
const Pill = ({ children }) => <div className="pill">{children}</div>

function WinFx2({ winner, me, players, sub }) {
  useEffect(() => {
    if (winner && winner !== 'draw') sfx.win()
  }, [winner])
  return <VictoryOverlay show={!!winner && winner !== 'draw'} title={winner === me ? 'You win! 🏆' : winner && winner !== 'draw' ? nameOf(players, winner) + ' wins! 🏆' : ''} sub={sub || ''} />
}

/* ---------------- Reversi ---------------- */
const rvCount = (b, p) => b.filter((x) => x === p).length
export const reversi = {
  id: 'reversi',
  start(players) {
    const o = Math.random() < 0.5 ? [0, 1] : [1, 0]
    return { pl: [players[o[0]].id, players[o[1]].id], b: rvStart(), turn: 1, over: null, wins: {}, note: '' }
  },
  act(s, pid, d, players) {
    if (d.k === 'move' && !s.over && s.pl[s.turn - 1] === pid) {
      const nb = rvPlay(s.b, d.i, s.turn)
      if (!nb) return
      s.b = nb
      s.last = d.i
      const other = 3 - s.turn
      if (rvMoves(s.b, other).length) {
        s.turn = other
        s.note = ''
      } else if (rvMoves(s.b, s.turn).length) s.note = nameOf(players, s.pl[other - 1]) + ' had no move and passed.'
      else {
        const a = rvCount(s.b, 1), b = rvCount(s.b, 2)
        s.over = { winner: a === b ? 'draw' : a > b ? s.pl[0] : s.pl[1] }
        if (s.over.winner !== 'draw') s.wins[s.over.winner] = (s.wins[s.over.winner] || 0) + 1
      }
    } else if (d.k === 'again' && s.over) {
      s.pl = [s.pl[1], s.pl[0]]
      s.b = rvStart()
      s.turn = 1
      s.over = null
      s.note = ''
      s.last = null
    }
  },
  view(s) {
    return { pl: s.pl, b: s.b, turn: s.turn, over: s.over, wins: s.wins, note: s.note, last: s.last, legal: s.over ? [] : rvMoves(s.b, s.turn) }
  },
  Board({ v, me, players, send }) {
    const mine = v.pl[v.turn - 1] === me
    const prev = usePrev(v.b)
    const flipped = new Set()
    if (prev && prev !== v.b)
      v.b.forEach((c, i) => {
        if (prev[i] !== c) flipped.add(i)
      })
    useEffect(() => {
      if (flipped.size) sfx.place()
    })
    return (
      <div className="stack">
        <Pill>{v.over ? (v.over.winner === 'draw' ? "It's a draw 🤝" : v.over.winner === me ? 'You win! 🎉' : nameOf(players, v.over.winner) + ' wins') : mine ? '👉 Your turn' : `${nameOf(players, v.pl[v.turn - 1])}'s turn`}</Pill>
        <Seats pl={v.pl} players={players} wins={v.wins} extra={[`⚫ ${rvCount(v.b, 1)}`, `⚪ ${rvCount(v.b, 2)}`]} />
        {v.note && <p className="muted center">{v.note}</p>}
        <div className="board" style={{ gridTemplateColumns: 'repeat(8,1fr)', width: '100%', maxWidth: 420, gap: 2 }}>
          {v.b.map((c, i) => {
            const ok = mine && !v.over && v.legal.includes(i)
            return (
              <button key={i} className="sq" disabled={!ok} onClick={() => send({ k: 'move', i })} style={{ background: i === v.last ? '#2f7a4f' : '#1f6b45', borderRadius: 4 }}>
                {c ? <span className={flipped.has(i) ? 'rvflip' : ''} style={{ display: 'block', margin: 'auto', width: '80%', height: '80%', borderRadius: '50%', background: c === 1 ? '#111' : '#f5f5f5', boxShadow: '0 2px 4px #0008' }} /> : ok ? <span style={{ width: '25%', height: '25%', borderRadius: '50%', background: '#ffffff66' }} /> : null}
              </button>
            )
          })}
        </div>
        <p className="muted center small">Black moves first. Green dots show where you can play.</p>
        {v.over && <button className="btn" onClick={() => send({ k: 'again' })}>Play again (swap colors)</button>}
        <WinFx2 winner={v.over?.winner} me={me} players={players} sub="Reversi" />
      </div>
    )
  },
}

/* ---------------- Dots and Boxes ---------------- */
export const dots = {
  id: 'dots',
  start(players) {
    return { pl: [players[0].id, players[1].id], h: Array(DB * (DB + 1)).fill(0), v: Array(DB * (DB + 1)).fill(0), box: Array(DB * DB).fill(0), turn: 0, over: null, wins: {} }
  },
  act(s, pid, d) {
    if (d.k === 'line' && !s.over && s.pl[s.turn] === pid && (d.t === 'h' || d.t === 'v') && d.i >= 0 && d.i < 30) {
      const got = dbDraw(s, d.t, d.i, pid)
      if (got < 0) return
      s.last = d.t + d.i
      if (!got) s.turn = 1 - s.turn
      if (s.box.every(Boolean)) {
        const a = s.box.filter((x) => x === s.pl[0]).length, b = s.box.filter((x) => x === s.pl[1]).length
        s.over = { winner: a === b ? 'draw' : a > b ? s.pl[0] : s.pl[1] }
        if (s.over.winner !== 'draw') s.wins[s.over.winner] = (s.wins[s.over.winner] || 0) + 1
      }
    } else if (d.k === 'again' && s.over) {
      Object.assign(s, { h: Array(30).fill(0), v: Array(30).fill(0), box: Array(25).fill(0), turn: 1 - s.turn, over: null, last: null })
    }
  },
  view(s) {
    return { pl: s.pl, h: s.h, v: s.v, box: s.box, turnId: s.pl[s.turn], over: s.over, wins: s.wins, last: s.last }
  },
  Board({ v, me, players, send }) {
    const col = (id) => (id === v.pl[0] ? '#4da3ff' : '#ff4d8d')
    const prevBox = usePrev(v.box)
    const newBoxes = new Set()
    if (prevBox && prevBox !== v.box)
      v.box.forEach((o, i) => {
        if (!prevBox[i] && o) newBoxes.add(i)
      })
    useEffect(() => {
      if (newBoxes.size) sfx.place()
    })
    const cells = []
    const N = 2 * DB + 1
    for (let R = 0; R < N; R++)
      for (let C = 0; C < N; C++) {
        const key = R + '-' + C
        if (R % 2 === 0 && C % 2 === 0) cells.push(<div key={key} style={{ width: 10, height: 10, borderRadius: '50%', background: '#f1f3ff', alignSelf: 'center', justifySelf: 'center' }} />)
        else if (R % 2 === 0) {
          const idx = (R / 2) * DB + (C - 1) / 2, o = v.h[idx]
          cells.push(<button key={key} disabled={!!o || v.over || v.turnId !== me} onClick={() => send({ k: 'line', t: 'h', i: idx })} style={{ border: 0, height: 14, alignSelf: 'center', borderRadius: 6, background: o ? col(o) : '#2a3560', outline: v.last === 'h' + idx ? '2px solid #fff' : 'none', cursor: 'pointer' }} />)
        } else if (C % 2 === 0) {
          const idx = ((R - 1) / 2) * (DB + 1) + C / 2, o = v.v[idx]
          cells.push(<button key={key} disabled={!!o || v.over || v.turnId !== me} onClick={() => send({ k: 'line', t: 'v', i: idx })} style={{ border: 0, width: 14, justifySelf: 'center', borderRadius: 6, background: o ? col(o) : '#2a3560', outline: v.last === 'v' + idx ? '2px solid #fff' : 'none', cursor: 'pointer' }} />)
        } else {
          const bi = ((R - 1) / 2) * DB + (C - 1) / 2
          const o = v.box[bi]
          cells.push(<div key={key} style={{ background: o ? col(o) + '66' : 'transparent', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{o ? <span key={o + bi} className={newBoxes.has(bi) ? 'tpop' : ''} style={{ display: 'inline-block' }}>{nameOf(players, o).slice(0, 1).toUpperCase()}</span> : ''}</div>)
        }
      }
    const score = (id) => v.box.filter((x) => x === id).length
    return (
      <div className="stack">
        <Pill>{v.over ? (v.over.winner === 'draw' ? "It's a draw 🤝" : v.over.winner === me ? 'You win! 🎉' : nameOf(players, v.over.winner) + ' wins') : v.turnId === me ? '👉 Your turn' : `${nameOf(players, v.turnId)}'s turn`}</Pill>
        <Seats pl={v.pl} players={players} wins={v.wins} extra={v.pl.map((i, k) => (k ? '🟣' : '🔵') + ' boxes ' + score(i) + ' |')} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,10px 1fr) 10px', gridTemplateRows: 'repeat(5,10px 1fr) 10px', gap: 2, width: '100%', maxWidth: 380, aspectRatio: '1', alignSelf: 'center', gridAutoRows: 'auto' }}>{cells}</div>
        <p className="muted center small">Close a box to take it and play again.</p>
        {v.over && <button className="btn" onClick={() => send({ k: 'again' })}>Play again</button>}
        <WinFx2 winner={v.over?.winner} me={me} players={players} sub="Dots and Boxes" />
      </div>
    )
  },
}

/* ---------------- Mancala ---------------- */
export const mancala = {
  id: 'mancala',
  start(players) {
    return { pl: [players[0].id, players[1].id], pits: mcStart(), turn: 0, over: null, wins: {}, note: '' }
  },
  act(s, pid, d, players) {
    if (d.k === 'pit' && !s.over && s.pl[s.turn] === pid) {
      const r = mcSow(s.pits, d.i, s.turn)
      if (!r) return
      s.pits = r.pits
      s.note = r.again ? nameOf(players, pid) + ' gets another turn!' : ''
      if (r.over) {
        const a = s.pits[6], b = s.pits[13]
        s.over = { winner: a === b ? 'draw' : a > b ? s.pl[0] : s.pl[1] }
        if (s.over.winner !== 'draw') s.wins[s.over.winner] = (s.wins[s.over.winner] || 0) + 1
      } else if (!r.again) s.turn = 1 - s.turn
    } else if (d.k === 'again' && s.over) {
      s.pits = mcStart()
      s.turn = 1 - s.turn
      s.over = null
      s.note = ''
    }
  },
  view(s) {
    return { pl: s.pl, pits: s.pits, turnId: s.pl[s.turn], turn: s.turn, over: s.over, wins: s.wins, note: s.note }
  },
  Board({ v, me, players, send }) {
    const prevPits = usePrev(v.pits)
    const changed = new Set()
    if (prevPits && prevPits !== v.pits)
      v.pits.forEach((x, i) => {
        if (prevPits[i] !== x) changed.add(i)
      })
    useEffect(() => {
      if (changed.size) sfx.move()
    })
    const side = v.pl[0] === me ? 0 : 1, my = side * 7, opp = (1 - side) * 7
    const bottom = [0, 1, 2, 3, 4, 5].map((k) => my + k)
    const top = [5, 4, 3, 2, 1, 0].map((k) => opp + k)
    const myTurn = v.turnId === me && !v.over
    const pit = (i, clickable, row, col) => (
      <button key={i} className={changed.has(i) ? 'tpop' : ''} disabled={!clickable || !v.pits[i]} onClick={() => send({ k: 'pit', i })} style={{ gridRow: row, gridColumn: col, aspectRatio: '1', borderRadius: '50%', border: '3px solid ' + (clickable && v.pits[i] ? '#ffc83d' : '#33407a'), background: '#3b2a1a', color: '#fff', fontWeight: 900, fontSize: '1.3rem', cursor: clickable ? 'pointer' : 'default' }}>{v.pits[i]}</button>
    )
    const store = (i, label, col) => <div style={{ gridRow: '1 / span 2', gridColumn: col, background: '#2a1d10', border: '3px solid #33407a', borderRadius: 30, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><small>{label}</small><b style={{ fontSize: '1.6rem' }}>{v.pits[i]}</b></div>
    return (
      <div className="stack">
        <Pill>{v.over ? (v.over.winner === 'draw' ? "It's a draw 🤝" : v.over.winner === me ? 'You win! 🎉' : nameOf(players, v.over.winner) + ' wins') : myTurn ? '👉 Your turn' : `${nameOf(players, v.turnId)}'s turn`}</Pill>
        <Seats pl={v.pl} players={players} wins={v.wins} extra={['A', 'B']} />
        {v.note && <p className="muted center">{v.note}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr repeat(6,1fr) 1.1fr', gap: 6, background: '#5a3d22', padding: 10, borderRadius: 20 }}>
          {store(opp + 6, 'Them', 1)}
          {top.map((i, k) => pit(i, false, 1, k + 2))}
          {store(my + 6, 'You', 8)}
          {bottom.map((i, k) => pit(i, myTurn, 2, k + 2))}
        </div>
        <p className="muted center small">Your pits are the bottom row, your store is on the right. Seeds move counter-clockwise.</p>
        {v.over && <button className="btn" onClick={() => send({ k: 'again' })}>Play again</button>}
        <WinFx2 winner={v.over?.winner} me={me} players={players} sub="Mancala" />
      </div>
    )
  },
}

/* ---------------- Battleship ---------------- */
const sunkCells = (ships, shots) => ships.filter((sh) => sh.every((c) => shots.includes(c))).flat()
export const battleship = {
  id: 'battleship',
  start(players) {
    const ids = [players[0].id, players[1].id]
    return { pl: ids, fleet: { [ids[0]]: randomFleet(), [ids[1]]: randomFleet() }, ready: {}, shots: { [ids[0]]: [], [ids[1]]: [] }, turn: 0, phase: 'setup', over: null, wins: {} }
  },
  act(s, pid, d) {
    if (!s.pl.includes(pid)) return
    const foe = s.pl.find((i) => i !== pid)
    if (s.phase === 'setup') {
      if (d.k === 'shuffle' && !s.ready[pid]) s.fleet[pid] = randomFleet()
      else if (d.k === 'ready') {
        s.ready[pid] = true
        if (s.ready[s.pl[0]] && s.ready[s.pl[1]]) s.phase = 'play'
      }
    } else if (s.phase === 'play' && d.k === 'fire' && !s.over && s.pl[s.turn] === pid && d.i >= 0 && d.i < 100 && !s.shots[pid].includes(d.i)) {
      s.shots[pid].push(d.i)
      const hit = s.fleet[foe].flat().includes(d.i)
      s.last = { by: pid, i: d.i, hit }
      if (s.fleet[foe].flat().every((c) => s.shots[pid].includes(c))) {
        s.over = { winner: pid }
        s.wins[pid] = (s.wins[pid] || 0) + 1
      } else s.turn = 1 - s.turn
    } else if (d.k === 'again' && s.over) {
      const ids = s.pl
      Object.assign(s, { fleet: { [ids[0]]: randomFleet(), [ids[1]]: randomFleet() }, ready: {}, shots: { [ids[0]]: [], [ids[1]]: [] }, turn: 1 - s.turn, phase: 'setup', over: null, last: null })
    }
  },
  view(s, pid) {
    const foe = s.pl.find((i) => i !== pid)
    const mine = s.fleet[pid]
    const shotsOnMe = s.shots[foe]
    const myShots = s.shots[pid]
    const enemyAll = s.fleet[foe]
    return {
      pl: s.pl, phase: s.phase, turnId: s.pl[s.turn], wins: s.wins, over: s.over, ready: s.ready, last: s.last,
      mine: mine.flat(), shotsOnMe, myShots,
      hits: myShots.filter((c) => enemyAll.flat().includes(c)),
      sunk: sunkCells(enemyAll, myShots),
      mySunk: sunkCells(mine, shotsOnMe),
      enemyShips: s.over ? enemyAll.flat() : [],
      shipsLeft: enemyAll.filter((sh) => !sh.every((c) => myShots.includes(c))).length,
      myLeft: mine.filter((sh) => !sh.every((c) => shotsOnMe.includes(c))).length,
    }
  },
  Board({ v, me, players, send }) {
    const foeId = v.pl.find((i) => i !== me)
    useEffect(() => {
      if (!v.last) return
      if (v.last.hit) sfx.capture()
      else sfx.move()
    }, [v.last])
    const cell = (i, bg, content, onClick, dis) => <button key={i} className="sq" disabled={dis} onClick={onClick} style={{ background: bg, fontSize: '.7rem', border: '1px solid #0b1020' }}>{content}</button>
    const mineGrid = Array.from({ length: 100 }, (_, i) => {
      const ship = v.mine.includes(i), shot = v.shotsOnMe.includes(i)
      return cell(i, v.mySunk.includes(i) ? '#7a1f1f' : ship ? (shot ? '#d33' : '#5d7ea8') : '#12304f', shot ? (ship ? '💥' : '•') : '', null, true)
    })
    if (v.phase === 'setup')
      return (
        <div className="stack">
          <Pill>Place your fleet</Pill>
          <div className="board" style={{ gridTemplateColumns: 'repeat(10,1fr)', width: '100%', maxWidth: 380, gap: 0 }}>{mineGrid}</div>
          {v.ready[me] ? <p className="muted center">Ready. Waiting for {nameOf(players, foeId)}...</p> : (
            <div className="hrow">
              <button className="btn ghost" onClick={() => send({ k: 'shuffle' })}>Shuffle</button>
              <button className="btn" onClick={() => send({ k: 'ready' })}>Ready</button>
            </div>
          )}
        </div>
      )
    const enemyGrid = Array.from({ length: 100 }, (_, i) => {
      const shot = v.myShots.includes(i), hit = v.hits.includes(i)
      const ok = !v.over && v.turnId === me && !shot
      const bg = v.sunk.includes(i) ? '#7a1f1f' : hit ? '#d33' : shot ? '#cfd8e8' : v.enemyShips.includes(i) ? '#5d7ea8' : '#12304f'
      const btn = cell(i, bg, hit ? '💥' : shot ? '•' : '', () => send({ k: 'fire', i }), !ok)
      return v.last && v.last.by === me && v.last.i === i ? { ...btn, props: { ...btn.props, className: 'sq tpop' } } : btn
    })
    return (
      <div className="stack">
        <Pill>{v.over ? (v.over.winner === me ? 'You sank the fleet! 🎉' : nameOf(players, v.over.winner) + ' sank your fleet') : v.turnId === me ? '👉 Fire at the enemy sea' : `${nameOf(players, v.turnId)} is aiming...`}</Pill>
        <Seats pl={v.pl} players={players} wins={v.wins} extra={['', '']} />
        <h3 className="center">Enemy sea (ships left: {v.shipsLeft})</h3>
        <div className="board" style={{ gridTemplateColumns: 'repeat(10,1fr)', width: '100%', maxWidth: 380, gap: 0 }}>{enemyGrid}</div>
        <h3 className="center">Your fleet (ships left: {v.myLeft})</h3>
        <div className="board" style={{ gridTemplateColumns: 'repeat(10,1fr)', width: '70%', maxWidth: 280, gap: 0 }}>{mineGrid}</div>
        {v.last && !v.over && <p className="muted center">Last shot: {v.last.by === me ? 'you' : nameOf(players, v.last.by)} {v.last.hit ? 'HIT 💥' : 'missed'}</p>}
        {v.over && <button className="btn" onClick={() => send({ k: 'again' })}>Play again</button>}
        <WinFx2 winner={v.over?.winner} me={me} players={players} sub="Fleet sunk" />
      </div>
    )
  },
}
