import { useRef, useEffect } from 'react'
import { nameOf } from '../util.js'
import { SoundToggle, VictoryOverlay, sfx, usePrev } from '../anim.jsx'

const otherOf = (s, pid) => s.pl.find((i) => i !== pid)
const header = (v, me, players) => {
  if (v.winner === 'draw') return "It's a draw 🤝"
  if (v.winner) return v.winner === me ? 'You win! 🎉' : `${nameOf(players, v.winner)} wins`
  return v.turnId === me ? '👉 Your turn' : `${nameOf(players, v.turnId)}'s turn`
}
const Score = ({ v, players }) => (
  <div className="seats">
    {v.pl.map((i) => <span key={i} className="seat">{nameOf(players, i)} <b>{v.wins[i] || 0}</b></span>)}
  </div>
)

function WinFx({ winner, me, players, sub }) {
  useEffect(() => {
    if (winner && winner !== 'draw') sfx.win()
  }, [winner])
  return <VictoryOverlay show={!!winner && winner !== 'draw'} title={winner === me ? 'You win! 🏆' : winner && winner !== 'draw' ? nameOf(players, winner) + ' wins! 🏆' : ''} sub={sub || ''} />
}

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

export const tictactoe = {
  id: 'tictactoe',
  name: 'Tic-Tac-Toe',
  emoji: '❌',
  min: 2,
  max: 2,
  blurb: 'The classic 3x3. Best of as many as you like.',
  rules: 'Take turns placing X or O. First to get three in a row wins. Host can start a new game any time after it ends.',
  start(players) {
    return { pl: [players[0].id, players[1].id], board: Array(9).fill(null), turn: 0, winner: null, wins: {}, first: 0 }
  },
  act(s, pid, d, players, isHost) {
    if (d.k === 'move' && !s.winner && s.pl[s.turn] === pid && s.board[d.i] === null && d.i >= 0 && d.i < 9) {
      s.board[d.i] = s.turn
      const w = LINES.find((l) => l.every((i) => s.board[i] === s.turn))
      if (w) {
        s.winner = pid
        s.winLine = w
        s.wins[pid] = (s.wins[pid] || 0) + 1
      } else if (s.board.every((c) => c !== null)) s.winner = 'draw'
      else s.turn = 1 - s.turn
    } else if (d.k === 'again' && s.winner) {
      s.first = 1 - s.first
      s.board = Array(9).fill(null)
      s.turn = s.first
      s.winner = null
      s.winLine = null
    }
  },
  view(s) {
    return { pl: s.pl, board: s.board, turnId: s.pl[s.turn], winner: s.winner, wins: s.wins, line: s.winLine || [] }
  },
  Board({ v, me, players, send }) {
    const prev = usePrev(v.board)
    useEffect(() => {
      if (prev && prev.join() !== v.board.join()) sfx.place()
    }, [v.board])
    return (
      <div className="stack">
        <div className="pill turnpulse" key={v.turnId + String(v.winner)}>{header(v, me, players)}</div>
        <div className="ttt">
          {v.board.map((c, i) => (
            <button key={i} className={'tcell' + (v.line.includes(i) ? ' win' : '')} disabled={c !== null || v.winner || v.turnId !== me} onClick={() => send({ k: 'move', i })}>
              {c !== null && <span key={String(c) + i} className="tpop" style={{ display: 'inline-block' }}>{c === 0 ? '❌' : '⭕'}</span>}
            </button>
          ))}
        </div>
        <p className="muted center">{nameOf(players, v.pl[0])} = ❌ , {nameOf(players, v.pl[1])} = ⭕</p>
        <Score v={v} players={players} />
        {v.winner && <button className="btn" onClick={() => send({ k: 'again' })}>Play again</button>}
        <WinFx winner={v.winner} me={me} players={players} sub="Three in a row" />
      </div>
    )
  },
}

const COLS = 7
const ROWS = 6
const four = (b, c) => {
  const at = (r, k) => (r >= 0 && r < ROWS && k >= 0 && k < COLS ? b[r][k] : null)
  for (let r = 0; r < ROWS; r++)
    for (let k = 0; k < COLS; k++)
      for (const [dr, dk] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const cells = [0, 1, 2, 3].map((n) => [r + dr * n, k + dk * n])
        if (cells.every(([a, z]) => at(a, z) === c)) return cells
      }
  return null
}

export const connect4 = {
  id: 'connect4',
  name: 'Four in a Row',
  emoji: '🔴',
  min: 2,
  max: 2,
  blurb: 'Drop discs, connect four in any direction.',
  rules: 'Take turns dropping a disc into a column. First to line up four of their discs horizontally, vertically or diagonally wins.',
  start(players) {
    return { pl: [players[0].id, players[1].id], board: Array.from({ length: ROWS }, () => Array(COLS).fill(null)), turn: 0, winner: null, wins: {}, first: 0 }
  },
  act(s, pid, d) {
    if (d.k === 'drop' && !s.winner && s.pl[s.turn] === pid && d.col >= 0 && d.col < COLS) {
      let r = ROWS - 1
      while (r >= 0 && s.board[r][d.col] !== null) r--
      if (r < 0) return
      s.board[r][d.col] = s.turn
      const w = four(s.board, s.turn)
      if (w) {
        s.winner = pid
        s.winLine = w
        s.wins[pid] = (s.wins[pid] || 0) + 1
      } else if (s.board[0].every((c) => c !== null)) s.winner = 'draw'
      else s.turn = 1 - s.turn
    } else if (d.k === 'again' && s.winner) {
      s.first = 1 - s.first
      s.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
      s.turn = s.first
      s.winner = null
      s.winLine = null
    }
  },
  view(s) {
    return { pl: s.pl, board: s.board, turnId: s.pl[s.turn], winner: s.winner, wins: s.wins, line: s.winLine || [] }
  },
  Board({ v, me, players, send }) {
    const isWin = (r, c) => v.line.some(([a, b]) => a === r && b === c)
    const prev = usePrev(v.board)
    let drop = null
    if (prev)
      for (let r = 0; r < v.board.length && !drop; r++)
        for (let c = 0; c < v.board[0].length; c++)
          if (prev[r][c] === null && v.board[r][c] !== null) {
            drop = { r, c }
            break
          }
    useEffect(() => {
      if (drop) sfx.place()
    })
    return (
      <div className="stack">
        <div className="pill turnpulse" key={v.turnId + String(v.winner)}>{header(v, me, players)}</div>
        <div className="c4">
          {Array.from({ length: COLS }, (_, c) => (
            <button key={c} className="c4col" disabled={v.winner || v.turnId !== me || v.board[0][c] !== null} onClick={() => send({ k: 'drop', col: c })}>
              {v.board.map((row, r) => (
                <span key={r} className={'disc' + (row[c] === 0 ? ' p0' : row[c] === 1 ? ' p1' : '') + (isWin(r, c) ? ' win' : '') + (drop && drop.r === r && drop.c === c ? ' c4drop' : '')} style={drop && drop.r === r && drop.c === c ? { '--fall': r + 1 } : undefined} />
              ))}
            </button>
          ))}
        </div>
        <p className="muted center">{nameOf(players, v.pl[0])} = 🔴 , {nameOf(players, v.pl[1])} = 🟡</p>
        <Score v={v} players={players} />
        {v.winner && <button className="btn" onClick={() => send({ k: 'again' })}>Play again</button>}
        <WinFx winner={v.winner} me={me} players={players} sub="Four connected" />
      </div>
    )
  },
}

const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' }
const EMO = { rock: '🪨', paper: '📄', scissors: '✂️' }

export const rps = {
  id: 'rps',
  name: 'Rock Paper Scissors',
  emoji: '✊',
  min: 2,
  max: 2,
  blurb: 'Best of 5, picks revealed together.',
  rules: 'Both players secretly pick rock, paper or scissors. Picks are revealed at the same time. First to 3 round wins takes the match.',
  start(players) {
    return { pl: [players[0].id, players[1].id], picks: {}, last: null, wins: {}, winner: null, round: 1 }
  },
  act(s, pid, d, players, isHost) {
    if (d.k === 'pick' && EMO[d.v] && !s.winner && !s.picks[pid] && !s.last?.show) {
      s.picks[pid] = d.v
      if (s.pl.every((i) => s.picks[i])) {
        const [a, b] = s.pl
        let w = null
        if (BEATS[s.picks[a]] === s.picks[b]) w = a
        else if (BEATS[s.picks[b]] === s.picks[a]) w = b
        if (w) s.wins[w] = (s.wins[w] || 0) + 1
        s.last = { picks: { ...s.picks }, w, show: true }
        if (w && s.wins[w] >= 3) s.winner = w
      }
    } else if (d.k === 'next' && s.last?.show && !s.winner) {
      s.picks = {}
      s.last = null
      s.round += 1
    }
  },
  view(s, pid) {
    return { pl: s.pl, mine: s.picks[pid] || null, waiting: !!s.picks[pid] && !s.last, last: s.last, wins: s.wins, winner: s.winner, round: s.round }
  },
  Board({ v, me, players, send, isHost }) {
    const other = v.pl.find((i) => i !== me)
    useEffect(() => {
      if (v.last?.show) sfx.place()
    }, [v.last])
    return (
      <div className="stack">
        <div className="pill">{v.winner ? (v.winner === me ? 'You win the match! 🏆' : nameOf(players, v.winner) + ' wins the match') : `Round ${v.round}`}</div>
        <Score v={v} players={players} />
        {v.last ? (
          <div className="card center pop">
            <div className="rpsrow">
              <span>{EMO[v.last.picks[me]]}</span>
              <span>vs</span>
              <span>{EMO[v.last.picks[other]]}</span>
            </div>
            <h3>{v.last.w ? (v.last.w === me ? 'You win this round' : nameOf(players, v.last.w) + ' wins this round') : 'Tie'}</h3>
            {!v.winner && <button className="btn" onClick={() => send({ k: 'next' })}>Next round</button>}
          </div>
        ) : (
          <div className="card center">
            <h3>{v.waiting ? 'Waiting for the other player...' : 'Pick one'}</h3>
            <div className="hrow">
              {Object.entries(EMO).map(([k, e]) => (
                <button key={k} className={'rpsbtn' + (v.mine === k ? ' on' : '')} disabled={!!v.mine} onClick={() => send({ k: 'pick', v: k })}>{e}</button>
              ))}
            </div>
          </div>
        )}
        <WinFx winner={v.winner} me={me} players={players} sub="Best of 5" />
      </div>
    )
  },
}
