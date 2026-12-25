import { useEffect, useRef, useState, useCallback } from 'react'
import { shuffle } from '../util.js'

/* ---------- 2048 ---------- */
const N = 4
const emptyGrid = () => Array.from({ length: N }, () => Array(N).fill(0))
const addTile = (g) => {
  const free = []
  g.forEach((r, i) => r.forEach((v, j) => !v && free.push([i, j])))
  if (!free.length) return g
  const [i, j] = free[Math.floor(Math.random() * free.length)]
  const n = g.map((r) => [...r])
  n[i][j] = Math.random() < 0.9 ? 2 : 4
  return n
}
const slideRow = (row) => {
  const a = row.filter(Boolean)
  let gain = 0
  for (let i = 0; i < a.length - 1; i++)
    if (a[i] === a[i + 1]) {
      a[i] *= 2
      gain += a[i]
      a.splice(i + 1, 1)
    }
  while (a.length < N) a.push(0)
  return [a, gain]
}
const move = (g, dir) => {
  // dir: 0 left, 1 right, 2 up, 3 down
  let grid = g.map((r) => [...r])
  const rot = dir === 2 || dir === 3
  if (rot) grid = grid[0].map((_, c) => grid.map((r) => r[c]))
  let gain = 0
  grid = grid.map((row) => {
    const r = dir === 1 || dir === 3 ? [...row].reverse() : row
    const [out, g2] = slideRow(r)
    gain += g2
    return dir === 1 || dir === 3 ? out.reverse() : out
  })
  if (rot) grid = grid[0].map((_, c) => grid.map((r) => r[c]))
  return [grid, gain]
}
const same = (a, b) => a.every((r, i) => r.every((v, j) => v === b[i][j]))
const dead = (g) => [0, 1, 2, 3].every((d) => same(move(g, d)[0], g))

function Game2048() {
  const [grid, setGrid] = useState(() => addTile(addTile(emptyGrid())))
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('best2048') || 0))
  const touch = useRef(null)
  const go = useCallback(
    (d) => {
      setGrid((g) => {
        const [n, gain] = move(g, d)
        if (same(n, g)) return g
        setScore((s) => {
          const ns = s + gain
          setBest((b) => {
            const nb = Math.max(b, ns)
            localStorage.setItem('best2048', nb)
            return nb
          })
          return ns
        })
        return addTile(n)
      })
    },
    [],
  )
  useEffect(() => {
    const h = (e) => {
      const d = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 }[e.key]
      if (d !== undefined) {
        e.preventDefault()
        go(d)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [go])
  const over = dead(grid)
  const reset = () => {
    setGrid(addTile(addTile(emptyGrid())))
    setScore(0)
  }
  return (
    <div className="stack">
      <div className="seats"><span className="seat">Score <b>{score}</b></span><span className="seat">Best <b>{best}</b></span></div>
      <div
        className="g2048"
        onTouchStart={(e) => (touch.current = [e.touches[0].clientX, e.touches[0].clientY])}
        onTouchEnd={(e) => {
          if (!touch.current) return
          const dx = e.changedTouches[0].clientX - touch.current[0]
          const dy = e.changedTouches[0].clientY - touch.current[1]
          if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 0) : dy > 0 ? 3 : 2)
          touch.current = null
        }}
      >
        {grid.flat().map((v, i) => <div key={i + '-' + v} className={'t t' + Math.min(v, 4096) + (v ? ' tpop' : '')}>{v || ''}</div>)}
      </div>
      <p className="muted center">Swipe to slide tiles. Merge equal numbers to reach 2048.</p>
      {over && <div className="card center pop"><h3>No moves left 😵</h3></div>}
      <button className="btn ghost" onClick={reset}>New game</button>
    </div>
  )
}

/* ---------- Memory match ---------- */
const EMOJIS = ['🍕', '🚀', '🐯', '🎸', '⚽', '🍉', '🦋', '🎲']
function Memory() {
  const deal = () => shuffle([...EMOJIS, ...EMOJIS]).map((e, i) => ({ id: i, e }))
  const [cards, setCards] = useState(deal)
  const [open, setOpen] = useState([])
  const [done, setDone] = useState([])
  const [moves, setMoves] = useState(0)
  const flip = (id) => {
    if (open.length === 2 || open.includes(id) || done.includes(id)) return
    const next = [...open, id]
    setOpen(next)
    if (next.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = next.map((i) => cards.find((c) => c.id === i))
      if (a.e === b.e) {
        setDone((d) => [...d, a.id, b.id])
        setOpen([])
      } else setTimeout(() => setOpen([]), 800)
    }
  }
  return (
    <div className="stack">
      <div className="pill">Moves: {moves} - Pairs: {done.length / 2}/{EMOJIS.length}</div>
      <div className="mem">
        {cards.map((c) => {
          const up = open.includes(c.id) || done.includes(c.id)
          return <button key={c.id} className={'mcard' + (up ? ' up' : '') + (done.includes(c.id) ? ' done' : '')} onClick={() => flip(c.id)}>{up ? c.e : '?'}</button>
        })}
      </div>
      {done.length === cards.length && <div className="card center pop"><h3>Cleared in {moves} moves 🎉</h3></div>}
      <button className="btn ghost" onClick={() => { setCards(deal()); setOpen([]); setDone([]); setMoves(0) }}>New game</button>
    </div>
  )
}

/* ---------- Minesweeper ---------- */
const MR = 9, MC = 7, MINES = 9
function makeMines(safe) {
  const mines = new Set()
  while (mines.size < MINES) {
    const k = Math.floor(Math.random() * MR * MC)
    if (k !== safe) mines.add(k)
  }
  return mines
}
const neighbors = (k) => {
  const r = Math.floor(k / MC), c = k % MC, out = []
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue
    const rr = r + dr, cc = c + dc
    if (rr >= 0 && rr < MR && cc >= 0 && cc < MC) out.push(rr * MC + cc)
  }
  return out
}
function Minesweeper() {
  const [mines, setMines] = useState(null)
  const [shown, setShown] = useState(new Set())
  const [flags, setFlags] = useState(new Set())
  const [flagMode, setFlagMode] = useState(false)
  const [state, setState] = useState('play')
  const count = (k) => neighbors(k).filter((n) => mines.has(n)).length
  const reveal = (k) => {
    if (state !== 'play' || shown.has(k)) return
    if (flagMode) {
      const f = new Set(flags)
      f.has(k) ? f.delete(k) : f.add(k)
      return setFlags(f)
    }
    if (flags.has(k)) return
    let m = mines
    if (!m) {
      m = makeMines(k)
      setMines(m)
    }
    if (m.has(k)) return setState('lost')
    const s = new Set(shown)
    const stack = [k]
    while (stack.length) {
      const x = stack.pop()
      if (s.has(x)) continue
      s.add(x)
      const n = neighbors(x)
      if (n.filter((i) => m.has(i)).length === 0) n.forEach((i) => !s.has(i) && !m.has(i) && stack.push(i))
    }
    setShown(s)
    if (s.size === MR * MC - MINES) setState('won')
  }
  const reset = () => { setMines(null); setShown(new Set()); setFlags(new Set()); setState('play') }
  return (
    <div className="stack">
      <div className="pill">💣 {MINES - flags.size} mines left</div>
      <div className="mines" style={{ gridTemplateColumns: `repeat(${MC}, 1fr)` }}>
        {Array.from({ length: MR * MC }, (_, k) => {
          const isShown = shown.has(k) || (state === 'lost' && mines?.has(k))
          let label = ''
          if (isShown) label = mines?.has(k) ? '💣' : count(k) || ''
          else if (flags.has(k)) label = '🚩'
          return <button key={k} className={'mine' + (isShown ? ' open' : '') + (isShown && !mines.has(k) ? ' n' + count(k) : '')} onClick={() => reveal(k)}>{label}</button>
        })}
      </div>
      <button className={'btn ghost' + (flagMode ? ' on' : '')} onClick={() => setFlagMode(!flagMode)}>{flagMode ? '🚩 Flag mode ON' : '🚩 Flag mode off'}</button>
      {state === 'won' && <div className="card center pop"><h3>Cleared! 🎉</h3></div>}
      {state === 'lost' && <div className="card center pop"><h3>Boom 💥</h3></div>}
      <button className="btn" onClick={reset}>New game</button>
    </div>
  )
}

/* ---------- Snake ---------- */
const SW = 16, SH = 20
function Snake() {
  const [snake, setSnake] = useState([[10, 8], [10, 7], [10, 6]])
  const [food, setFood] = useState([5, 12])
  const [dir, setDir] = useState([0, 1])
  const [dead, setDead] = useState(false)
  const [started, setStarted] = useState(false)
  const dirRef = useRef([0, 1])
  const touch = useRef(null)
  const turn = (d) => {
    const cur = dirRef.current
    if (d[0] === -cur[0] && d[1] === -cur[1]) return
    dirRef.current = d
    setDir(d)
    setStarted(true)
  }
  useEffect(() => {
    const h = (e) => {
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]
      if (d) { e.preventDefault(); turn(d) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => {
    if (!started || dead) return
    const t = setInterval(() => {
      setSnake((sn) => {
        const d = dirRef.current
        const head = [sn[0][0] + d[0], sn[0][1] + d[1]]
        if (head[0] < 0 || head[0] >= SH || head[1] < 0 || head[1] >= SW || sn.some((c) => c[0] === head[0] && c[1] === head[1])) {
          setDead(true)
          return sn
        }
        const ate = head[0] === food[0] && head[1] === food[1]
        const next = [head, ...sn]
        if (!ate) next.pop()
        else {
          let f
          do f = [Math.floor(Math.random() * SH), Math.floor(Math.random() * SW)]
          while (next.some((c) => c[0] === f[0] && c[1] === f[1]))
          setFood(f)
        }
        return next
      })
    }, 140)
    return () => clearInterval(t)
  }, [started, dead, food])
  const reset = () => { dirRef.current = [0, 1]; setDir([0, 1]); setSnake([[10, 8], [10, 7], [10, 6]]); setFood([5, 12]); setDead(false); setStarted(false) }
  const cells = []
  for (let r = 0; r < SH; r++) for (let c = 0; c < SW; c++) {
    let cls = 'sc'
    if (snake.some((s) => s[0] === r && s[1] === c)) cls += snake[0][0] === r && snake[0][1] === c ? ' head' : ' body'
    else if (food[0] === r && food[1] === c) cls += ' food'
    cells.push(<div key={r * SW + c} className={cls} />)
  }
  return (
    <div className="stack">
      <div className="pill">Score: {snake.length - 3}</div>
      <div
        className="snake"
        style={{ gridTemplateColumns: `repeat(${SW}, 1fr)` }}
        onTouchStart={(e) => (touch.current = [e.touches[0].clientX, e.touches[0].clientY])}
        onTouchEnd={(e) => {
          if (!touch.current) return
          const dx = e.changedTouches[0].clientX - touch.current[0]
          const dy = e.changedTouches[0].clientY - touch.current[1]
          if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) turn(Math.abs(dx) > Math.abs(dy) ? [0, dx > 0 ? 1 : -1] : [dy > 0 ? 1 : -1, 0])
          touch.current = null
        }}
      >
        {cells}
      </div>
      <p className="muted center">{started ? 'Swipe on the board to steer.' : 'Swipe or use the arrows to start.'}</p>
      <div className="dpad">
        <button onClick={() => turn([-1, 0])}>▲</button>
        <div><button onClick={() => turn([0, -1])}>◀</button><button onClick={() => turn([1, 0])}>▼</button><button onClick={() => turn([0, 1])}>▶</button></div>
      </div>
      {dead && <div className="card center pop"><h3>Game over 🐍</h3></div>}
      <button className="btn ghost" onClick={reset}>New game</button>
    </div>
  )
}

export const soloGames = [
  { id: 'g2048', name: '2048', emoji: '🔢', min: 1, max: 1, solo: true, blurb: 'Swipe, merge, reach 2048.', Solo: Game2048 },
  { id: 'memory', name: 'Memory Match', emoji: '🧩', min: 1, max: 1, solo: true, blurb: 'Flip cards, find all the pairs.', Solo: Memory },
  { id: 'mines', name: 'Minesweeper', emoji: '💣', min: 1, max: 1, solo: true, blurb: 'Clear the field without hitting a mine.', Solo: Minesweeper },
  { id: 'snake', name: 'Snake', emoji: '🐍', min: 1, max: 1, solo: true, blurb: 'Eat, grow, do not crash.', Solo: Snake },
]
