import { useState, useEffect, useRef } from 'react'
import { W, H, SHAPES, COLORS, rotate, emptyBoard, collides, lock, clearLines, bag, LINE_POINTS } from './blocks.js'

function useLoop(fn) {
  const f = useRef(fn)
  f.current = fn
  useEffect(() => {
    let id, last = performance.now()
    const loop = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      f.current(dt)
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [])
}
const ptr = (e, cv) => {
  const r = cv.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * cv.width, y: ((e.clientY - r.top) / r.height) * cv.height }
}
const Over = ({ score, onAgain, extra }) => (
  <div className="card center pop"><h3>Game over</h3><p className="big small">Score: {score}</p>{extra}<button className="btn" onClick={onAgain}>Play again</button></div>
)

/* ---------------- Flap Glide ---------------- */
function Flap({ report }) {
  const cv = useRef(null)
  const g = useRef(null)
  const [ui, setUi] = useState({ phase: 'ready', score: 0 })
  const reset = () => (g.current = { y: 220, vy: 0, pipes: [], t: 0, score: 0, phase: 'ready', next: 90 })
  if (!g.current) reset()
  const flap = () => {
    const s = g.current
    if (s.phase === 'over') return
    if (s.phase === 'ready') { s.phase = 'play'; setUi({ phase: 'play', score: 0 }) }
    s.vy = -330
  }
  useEffect(() => {
    const k = (e) => (e.code === 'Space' || e.key === 'ArrowUp') && (e.preventDefault(), flap())
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  useLoop((dt) => {
    const s = g.current, c = cv.current.getContext('2d')
    if (s.phase === 'play') {
      s.vy += 950 * dt
      s.y += s.vy * dt
      s.t += dt
      s.pipes.forEach((p) => (p.x -= 130 * dt))
      s.next -= 130 * dt
      if (s.next <= 0) { s.pipes.push({ x: 340, gap: 150 + Math.random() * 190, passed: false }); s.next = 190 }
      s.pipes = s.pipes.filter((p) => p.x > -60)
      for (const p of s.pipes) {
        if (!p.passed && p.x + 50 < 80) { p.passed = true; s.score++; setUi({ phase: 'play', score: s.score }) }
        if (80 + 14 > p.x && 80 - 14 < p.x + 50 && (s.y - 14 < p.gap - 70 || s.y + 14 > p.gap + 70)) s.phase = 'hit'
      }
      if (s.y > 456 || s.y < 0) s.phase = 'hit'
      if (s.phase === 'hit') { s.phase = 'over'; report?.(s.score); setUi({ phase: 'over', score: s.score }) }
    } else if (s.phase === 'ready') s.y = 220 + Math.sin(performance.now() / 250) * 8
    c.fillStyle = '#74c7f0'
    c.fillRect(0, 0, 320, 480)
    c.fillStyle = '#3fae4a'
    s.pipes.forEach((p) => { c.fillRect(p.x, 0, 50, p.gap - 70); c.fillRect(p.x, p.gap + 70, 50, 480 - p.gap - 70); c.fillStyle = '#2d8a39'; c.fillRect(p.x - 3, p.gap - 90, 56, 20); c.fillRect(p.x - 3, p.gap + 70, 56, 20); c.fillStyle = '#3fae4a' })
    c.fillStyle = '#d9b35a'
    c.fillRect(0, 466, 320, 14)
    c.save()
    c.translate(80, s.y)
    c.rotate(Math.max(-0.5, Math.min(1, s.vy / 500)))
    c.fillStyle = '#ffd23f'
    c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill()
    c.fillStyle = '#fff'; c.beginPath(); c.arc(5, -4, 5, 0, 7); c.fill()
    c.fillStyle = '#000'; c.beginPath(); c.arc(7, -4, 2, 0, 7); c.fill()
    c.fillStyle = '#ff7b2e'; c.fillRect(10, 2, 10, 5)
    c.restore()
    c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 4; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'
    c.strokeText(String(s.score), 160, 60); c.fillText(String(s.score), 160, 60)
    if (s.phase === 'ready') { c.font = 'bold 20px sans-serif'; c.strokeText('Tap to flap', 160, 300); c.fillText('Tap to flap', 160, 300) }
  })
  return (
    <div className="stack">
      <canvas ref={cv} className="gc" width={320} height={480} onPointerDown={flap} />
      {ui.phase === 'over' && <Over score={ui.score} onAgain={() => { reset(); setUi({ phase: 'ready', score: 0 }) }} />}
    </div>
  )
}
export const flap = { id: 'flap', Solo: Flap }

/* ---------------- Block Drop ---------------- */
function BlockDrop({ report }) {
  const cv = useRef(null)
  const g = useRef(null)
  const [ui, setUi] = useState({ score: 0, lines: 0, over: false })
  const newPiece = (s) => {
    if (s.queue.length < 2) s.queue.push(...bag())
    const t = s.queue.shift()
    s.p = { t, m: SHAPES[t], x: Math.floor((W - SHAPES[t][0].length) / 2), y: -1 }
    if (collides(s.board, s.p.m, s.p.x, s.p.y)) { s.over = true; report?.(s.score); setUi({ score: s.score, lines: s.lines, over: true }) }
  }
  const reset = () => { g.current = { board: emptyBoard(), queue: bag(), score: 0, lines: 0, acc: 0, over: false, p: null }; newPiece(g.current); setUi({ score: 0, lines: 0, over: false }) }
  if (!g.current) { g.current = { board: emptyBoard(), queue: bag(), score: 0, lines: 0, acc: 0, over: false, p: null }; newPiece(g.current) }
  const settle = (s) => {
    s.board = lock(s.board, s.p.m, s.p.x, s.p.y, s.p.t)
    const r = clearLines(s.board)
    s.board = r.board
    s.lines += r.n
    s.score += LINE_POINTS[r.n] * (1 + Math.floor(s.lines / 10)) + 10
    setUi({ score: s.score, lines: s.lines, over: false })
    newPiece(s)
  }
  const act = (a, auto) => {
    const s = g.current
    if (s.over) return
    const p = s.p
    if (a === 'L' && !collides(s.board, p.m, p.x - 1, p.y)) p.x--
    else if (a === 'R' && !collides(s.board, p.m, p.x + 1, p.y)) p.x++
    else if (a === 'D') { if (!collides(s.board, p.m, p.x, p.y + 1)) { p.y++; if (!auto) s.score++ } else settle(s) }
    else if (a === 'rot') {
      const m = rotate(p.m)
      for (const k of [0, -1, 1, -2, 2]) if (!collides(s.board, m, p.x + k, p.y)) { p.m = m; p.x += k; break }
    } else if (a === 'drop') {
      while (!collides(s.board, p.m, p.x, p.y + 1)) { p.y++; s.score += 2 }
      settle(s)
    }
  }
  useEffect(() => {
    const k = (e) => {
      const m = { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'D', ArrowUp: 'rot', ' ': 'drop' }[e.key]
      if (m) { e.preventDefault(); act(m) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  useLoop((dt) => {
    const s = g.current
    if (!s.over) {
      s.acc += dt
      const delay = Math.max(0.08, 0.8 - Math.floor(s.lines / 10) * 0.07)
      if (s.acc >= delay) { s.acc = 0; act('D', true) }
    }
    const c = cv.current.getContext('2d'), S = 24
    c.fillStyle = '#05070f'; c.fillRect(0, 0, 340, 480)
    c.strokeStyle = '#151c33'
    for (let x = 0; x <= W; x++) { c.beginPath(); c.moveTo(x * S, 0); c.lineTo(x * S, H * S); c.stroke() }
    for (let y = 0; y <= H; y++) { c.beginPath(); c.moveTo(0, y * S); c.lineTo(W * S, y * S); c.stroke() }
    const cell = (x, y, t) => { c.fillStyle = COLORS[t]; c.fillRect(x * S + 1, y * S + 1, S - 2, S - 2) }
    s.board.forEach((row, y) => row.forEach((t, x) => t && cell(x, y, t)))
    if (!s.over) {
      let gy = s.p.y
      while (!collides(s.board, s.p.m, s.p.x, gy + 1)) gy++
      c.globalAlpha = 0.25
      s.p.m.forEach((row, r) => row.forEach((v, cc) => v && gy + r >= 0 && cell(s.p.x + cc, gy + r, s.p.t)))
      c.globalAlpha = 1
      s.p.m.forEach((row, r) => row.forEach((v, cc) => v && s.p.y + r >= 0 && cell(s.p.x + cc, s.p.y + r, s.p.t)))
    }
    c.fillStyle = '#9aa4c7'; c.font = '14px sans-serif'; c.fillText('NEXT', 258, 24)
    const nt = s.queue[0], nm = SHAPES[nt]
    nm.forEach((row, r) => row.forEach((v, cc) => v && (c.fillStyle = COLORS[nt], c.fillRect(256 + cc * 18, 36 + r * 18, 16, 16))))
    c.fillStyle = '#f1f3ff'; c.font = 'bold 14px sans-serif'
    c.fillText('SCORE', 258, 150); c.fillText(String(s.score), 258, 170)
    c.fillText('LINES', 258, 210); c.fillText(String(s.lines), 258, 230)
    c.fillText('LEVEL', 258, 270); c.fillText(String(1 + Math.floor(s.lines / 10)), 258, 290)
  })
  const B = ({ a, children }) => <button className="btn ghost" style={{ fontSize: '1.4rem', padding: 12 }} onPointerDown={(e) => { e.preventDefault(); act(a) }}>{children}</button>
  return (
    <div className="stack">
      <canvas ref={cv} className="gc" width={340} height={480} />
      {ui.over ? <Over score={ui.score} onAgain={reset} /> : (
        <div className="hrow"><B a="L">◀</B><B a="rot">⟳</B><B a="R">▶</B><B a="D">▼</B><B a="drop">⏬</B></div>
      )}
      <p className="muted small center">⟳ rotate · ▼ soft drop · ⏬ hard drop. Keyboard: arrows and space.</p>
    </div>
  )
}
export const blockdrop = { id: 'blockdrop', Solo: BlockDrop }

/* ---------------- Brick Breaker ---------------- */
const mkBricks = (lvl) => {
  const rows = Math.min(8, 4 + lvl), out = []
  const cols = ['#e5383b', '#ff8c42', '#f2b705', '#27ae60', '#2f80ed', '#9b51e0', '#ff4d8d', '#38d9e8']
  for (let r = 0; r < rows; r++) for (let c = 0; c < 8; c++) out.push({ x: 8 + c * 38, y: 50 + r * 20, w: 34, h: 16, col: cols[r % 8], hp: 1 })
  return out
}
function Brick({ report }) {
  const cv = useRef(null)
  const g = useRef(null)
  const [ui, setUi] = useState({ score: 0, over: false, lives: 3, level: 1 })
  const launch = (s) => { s.ball = { x: s.px, y: 440, vx: 0, vy: 0, stuck: true } }
  const init = () => { g.current = { px: 160, pw: 64, bricks: mkBricks(1), lives: 3, score: 0, level: 1, over: false, ball: null }; launch(g.current) }
  if (!g.current) init()
  const move = (e) => { const s = g.current; s.px = Math.max(s.pw / 2, Math.min(320 - s.pw / 2, ptr(e, cv.current).x)); if (s.ball?.stuck) s.ball.x = s.px }
  const go = () => { const b = g.current.ball; if (b?.stuck) { b.stuck = false; const sp = 280 + g.current.level * 20; b.vx = sp * 0.4; b.vy = -sp } }
  useLoop((dt) => {
    const s = g.current
    const b = s.ball
    if (!s.over && b && !b.stuck) {
      const steps = 3
      for (let i = 0; i < steps; i++) {
        b.x += (b.vx * dt) / steps
        b.y += (b.vy * dt) / steps
        if (b.x < 5) { b.x = 5; b.vx = Math.abs(b.vx) }
        if (b.x > 315) { b.x = 315; b.vx = -Math.abs(b.vx) }
        if (b.y < 5) { b.y = 5; b.vy = Math.abs(b.vy) }
        if (b.vy > 0 && b.y > 444 && b.y < 458 && Math.abs(b.x - s.px) < s.pw / 2 + 5) {
          const hit = (b.x - s.px) / (s.pw / 2)
          const sp = Math.hypot(b.vx, b.vy) * 1.005
          const ang = hit * 1.05
          b.vx = Math.sin(ang) * sp
          b.vy = -Math.cos(ang) * sp
          b.y = 443
        }
        const k = s.bricks.findIndex((r) => b.x > r.x - 4 && b.x < r.x + r.w + 4 && b.y > r.y - 4 && b.y < r.y + r.h + 4)
        if (k >= 0) {
          const r = s.bricks[k]
          const fromSide = b.x < r.x || b.x > r.x + r.w
          if (fromSide) b.vx = -b.vx
          else b.vy = -b.vy
          s.bricks.splice(k, 1)
          s.score += 10 * s.level
          setUi({ score: s.score, over: false, lives: s.lives, level: s.level })
          break
        }
      }
      if (b.y > 490) {
        s.lives--
        if (s.lives <= 0) { s.over = true; report?.(s.score) } else launch(s)
        setUi({ score: s.score, over: s.over, lives: s.lives, level: s.level })
      }
      if (!s.bricks.length) { s.level++; s.bricks = mkBricks(s.level); launch(s); setUi({ score: s.score, over: false, lives: s.lives, level: s.level }) }
    }
    const c = cv.current.getContext('2d')
    c.fillStyle = '#05070f'; c.fillRect(0, 0, 320, 480)
    s.bricks.forEach((r) => { c.fillStyle = r.col; c.fillRect(r.x, r.y, r.w, r.h) })
    c.fillStyle = '#f1f3ff'; c.fillRect(s.px - s.pw / 2, 458, s.pw, 10)
    if (s.ball) { c.beginPath(); c.arc(s.ball.x, s.ball.y, 6, 0, 7); c.fillStyle = '#ffc83d'; c.fill() }
    c.fillStyle = '#9aa4c7'; c.font = '14px sans-serif'; c.textAlign = 'left'
    c.fillText(`Score ${s.score}`, 8, 20); c.textAlign = 'right'; c.fillText(`Lives ${'❤'.repeat(s.lives)}  Lvl ${s.level}`, 312, 20)
    if (s.ball?.stuck && !s.over) { c.textAlign = 'center'; c.fillText('Drag to move, tap to launch', 160, 300) }
  })
  return (
    <div className="stack">
      <canvas ref={cv} className="gc" width={320} height={480} onPointerMove={move} onPointerDown={(e) => { move(e); go() }} />
      {ui.over && <Over score={ui.score} onAgain={() => { init(); setUi({ score: 0, over: false, lives: 3, level: 1 }) }} />}
    </div>
  )
}
export const brick = { id: 'brick', Solo: Brick }

/* ---------------- Whack-a-Mole ---------------- */
function Whack({ report }) {
  const [t, setT] = useState(-1)
  const [score, setScore] = useState(0)
  const [holes, setHoles] = useState(Array(9).fill(0)) // 0 empty, 1 mole, 2 bomb
  const sc = useRef(0)
  useEffect(() => {
    if (t < 0) return
    if (t === 0) { report?.(sc.current); setHoles(Array(9).fill(0)); return }
    const id = setTimeout(() => setT(t - 1), 1000)
    return () => clearTimeout(id)
  }, [t])
  useEffect(() => {
    if (t <= 0) return
    const rate = 750 - (30 - t) * 12
    const id = setInterval(() => {
      setHoles((h) => {
        const n = [...h]
        const free = n.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)
        if (free.length) n[free[Math.floor(Math.random() * free.length)]] = Math.random() < 0.18 ? 2 : 1
        return n
      })
      setTimeout(() => setHoles((h) => { const n = [...h]; const i = n.findIndex((v) => v); if (i >= 0 && Math.random() < 0.7) n[i] = 0; return n }), rate * 0.9)
    }, rate)
    return () => clearInterval(id)
  }, [t > 0])
  const hit = (i) => {
    if (t <= 0 || !holes[i]) return
    sc.current += holes[i] === 1 ? 1 : -3
    setScore(sc.current)
    setHoles((h) => h.map((v, k) => (k === i ? 0 : v)))
  }
  const start = () => { sc.current = 0; setScore(0); setT(30) }
  return (
    <div className="stack">
      <div className="stat"><span>⏱ {Math.max(t, 0)}s</span><span>Score: {score}</span></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, width: '100%', maxWidth: 340, alignSelf: 'center' }}>
        {holes.map((v, i) => <button key={i} onPointerDown={() => hit(i)} style={{ aspectRatio: '1', borderRadius: '50%', border: '4px solid #3b2a1a', background: '#24160b', fontSize: '2.6rem', cursor: 'pointer' }}>{v === 1 ? '🐹' : v === 2 ? '💣' : ''}</button>)}
      </div>
      {t <= 0 && <div className="card center pop">{t === 0 && <h3>Time! You scored {score}</h3>}<button className="btn" onClick={start}>{t === 0 ? 'Play again' : 'Start (30 s)'}</button></div>}
    </div>
  )
}
export const whack = { id: 'whack', Solo: Whack }

/* ---------------- Pong ---------------- */
function Pong() {
  const [mode, setMode] = useState(0)
  if (!mode) return (
    <div className="card center pop">
      <h3>Who is playing?</h3>
      <div className="hrow"><button className="btn" onClick={() => setMode(1)}>1 player vs computer</button><button className="btn ghost" onClick={() => setMode(2)}>2 players, one phone</button></div>
      <p className="muted small">In 2 player mode each person uses one thumb on their own half of the screen (top and bottom).</p>
    </div>
  )
  return <PongGame mode={mode} onBack={() => setMode(0)} />
}
function PongGame({ mode, onBack }) {
  const cv = useRef(null)
  const g = useRef({ top: 150, bot: 150, ball: { x: 150, y: 240, vx: 120, vy: 200 }, sc: [0, 0], serve: 1, pause: 1, over: null, hits: 0 })
  const [ui, setUi] = useState({ sc: [0, 0], over: null })
  const PW = 70
  const servef = (s, dir) => { s.ball = { x: 150, y: 240, vx: (Math.random() - 0.5) * 200, vy: 200 * dir }; s.hits = 0; s.pause = 1 }
  const ptrMove = (e) => {
    const s = g.current, p = ptr(e, cv.current)
    const x = Math.max(PW / 2, Math.min(300 - PW / 2, p.x))
    if (mode === 2 && p.y < 240) s.top = x
    else s.bot = x
  }
  useLoop((dt) => {
    const s = g.current, b = s.ball
    if (!s.over) {
      if (s.pause > 0) s.pause -= dt
      else {
        b.x += b.vx * dt
        b.y += b.vy * dt
        if (b.x < 6) { b.x = 6; b.vx = Math.abs(b.vx) }
        if (b.x > 294) { b.x = 294; b.vx = -Math.abs(b.vx) }
        const sp = Math.min(560, Math.hypot(b.vx, b.vy) * 1.03)
        if (b.vy > 0 && b.y > 448 && b.y < 462 && Math.abs(b.x - s.bot) < PW / 2 + 6) { const h = (b.x - s.bot) / (PW / 2); b.vx = h * sp * 0.7; b.vy = -Math.sqrt(Math.max(1, sp * sp - b.vx * b.vx)); b.y = 447; s.hits++ }
        if (b.vy < 0 && b.y < 32 && b.y > 18 && Math.abs(b.x - s.top) < PW / 2 + 6) { const h = (b.x - s.top) / (PW / 2); b.vx = h * sp * 0.7; b.vy = Math.sqrt(Math.max(1, sp * sp - b.vx * b.vx)); b.y = 33; s.hits++ }
        if (b.y < -10 || b.y > 490) {
          const who = b.y < 0 ? 0 : 1
          s.sc[who]++
          if (s.sc[who] >= 7) s.over = who
          else servef(s, who === 0 ? -1 : 1)
          setUi({ sc: [...s.sc], over: s.over })
        }
      }
      if (mode === 1) { const d = b.x - s.top; s.top += Math.max(-1, Math.min(1, d / 20)) * 200 * dt * (b.vy < 0 ? 1 : 0.4); s.top = Math.max(PW / 2, Math.min(300 - PW / 2, s.top)) }
    }
    const c = cv.current.getContext('2d')
    c.fillStyle = '#0a3d2a'; c.fillRect(0, 0, 300, 480)
    c.strokeStyle = '#ffffff55'; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(0, 240); c.lineTo(300, 240); c.stroke(); c.setLineDash([])
    c.fillStyle = '#ff4d8d'; c.fillRect(s.top - PW / 2, 18, PW, 10)
    c.fillStyle = '#4da3ff'; c.fillRect(s.bot - PW / 2, 452, PW, 10)
    c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 6, 0, 7); c.fill()
    c.fillStyle = '#ffffff99'; c.font = 'bold 36px sans-serif'; c.textAlign = 'left'; c.fillText(s.sc[1], 14, 220); c.fillText(s.sc[0], 14, 280)
  })
  // sc[0]=points scored by bottom, sc[1]= by top
  return (
    <div className="stack">
      <canvas ref={cv} className="gc" width={300} height={480} onPointerMove={ptrMove} onPointerDown={ptrMove} />
      {ui.over !== null ? (
        <div className="card center pop"><h3>{mode === 1 ? (ui.over === 0 ? 'You win! 🎉' : 'Computer wins') : ui.over === 0 ? 'Bottom player wins! 🎉' : 'Top player wins! 🎉'}</h3><button className="btn" onClick={() => { const s = g.current; s.sc = [0, 0]; s.over = null; servef(s, 1); setUi({ sc: [0, 0], over: null }) }}>Rematch</button><button className="btn ghost" onClick={onBack}>Change mode</button></div>
      ) : <p className="muted center small">First to 7. Slide your finger to move your paddle.</p>}
    </div>
  )
}
export const pong = { id: 'pong', Solo: Pong }
