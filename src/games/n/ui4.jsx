import { useState, useRef } from 'react'
import { Stat, Win, useLoop, ptr } from './nk.jsx'
import * as L from './logic3.js'

/* ================= Darts + Archery (shared aim engine) ================= */
function Aim({ report, mode }) {
  const dart = mode === 'darts'
  const cv = useRef(null)
  const s = useRef(null)
  const [ui, setUi] = useState({ score: 0, left: dart ? 15 : 10, over: false, last: '' })
  const init = () => (s.current = { t: 0, hits: [], score: 0, left: dart ? 15 : 10, over: false, wind: dart ? 0 : (Math.random() - 0.5) * 50 })
  if (!s.current) init()
  const fire = () => {
    const g = s.current
    if (g.over) return
    const a = aimPos(g)
    const px = a.x + (dart ? 0 : g.wind), py = a.y + (dart ? 0 : 0)
    const pts = dart ? L.dartScore(px, py) : L.archeryScore(px, py)
    g.hits.push({ x: px, y: py, pts }); g.score += pts; g.left--
    if (!dart) g.wind = (Math.random() - 0.5) * 50
    if (g.left === 0) { g.over = true; report?.(g.score) }
    setUi({ score: g.score, left: g.left, over: g.over, last: `+${pts}` })
  }
  const aimPos = (g) => { const amp = dart ? 70 : 60; return { x: Math.sin(g.t * 2.3) * amp + Math.sin(g.t * 5.1) * 14, y: Math.cos(g.t * 1.7) * amp + Math.sin(g.t * 4.3) * 14 } }
  useLoop((dt) => {
    const g = s.current, c = cv.current.getContext('2d')
    g.t += dt * (g.over ? 0 : 1)
    c.fillStyle = dart ? '#0d1426' : '#78b86a'; c.fillRect(0, 0, 320, 320)
    c.save(); c.translate(160, 160); c.scale(1.04, 1.04)
    if (dart) {
      for (let i = 0; i < 20; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 140, ((i * 18 - 99) * Math.PI) / 180, ((i * 18 - 81) * Math.PI) / 180); c.closePath(); c.fillStyle = i % 2 ? '#f4efe2' : '#1b1b1b'; c.fill() }
      for (const [r0, r1, col] of [[128, 140, 0], [80, 90, 1]]) for (let i = 0; i < 20; i++) { c.beginPath(); c.arc(0, 0, r1, ((i * 18 - 99) * Math.PI) / 180, ((i * 18 - 81) * Math.PI) / 180); c.arc(0, 0, r0, ((i * 18 - 81) * Math.PI) / 180, ((i * 18 - 99) * Math.PI) / 180, true); c.closePath(); c.fillStyle = (i % 2 ? '#2fa84f' : '#d63a3a'); c.fill() }
      c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fillStyle = '#2fa84f'; c.fill(); c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fillStyle = '#d63a3a'; c.fill()
    } else {
      ;['#f4efe2', '#f4efe2', '#1b1b1b', '#1b1b1b', '#3b82f6', '#3b82f6', '#d63a3a', '#d63a3a', '#facc15', '#facc15'].forEach((col, i) => { c.beginPath(); c.arc(0, 0, 140 - i * 14, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = '#0005'; c.lineWidth = 1; c.stroke() })
    }
    g.hits.forEach((h) => { c.beginPath(); c.arc(h.x, h.y, 4, 0, 7); c.fillStyle = dart ? '#22D3EE' : '#8B5CF6'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke() })
    if (!g.over) { const a = aimPos(g); const ax = a.x + (dart ? 0 : g.wind); c.strokeStyle = '#ff4d8d'; c.lineWidth = 2.5; c.beginPath(); c.arc(ax, a.y, 13, 0, 7); c.moveTo(ax - 20, a.y); c.lineTo(ax + 20, a.y); c.moveTo(ax, a.y - 20); c.lineTo(ax, a.y + 20); c.stroke() }
    c.restore()
    if (!dart) { c.fillStyle = '#fff'; c.font = 'bold 14px sans-serif'; c.textAlign = 'left'; c.fillText(`Wind ${g.wind > 0 ? '→' : '←'} ${Math.abs(Math.round(g.wind / 5))}`, 8, 20) }
  })
  return (
    <div className="stack">
      <Stat items={[['Score', ui.score], [dart ? 'Darts left' : 'Arrows left', ui.left], ['Last', ui.last || '-']]} />
      <canvas ref={cv} className="nk-cv" width="320" height="320" data-testid="aim" onPointerDown={fire} />
      <p className="muted center small">{dart ? 'The aim wobbles around the board. Tap to throw when it is over a high score. Triple ring and double ring count 3x and 2x, bull is 50.' : 'The aim sways and the wind pushes your arrow sideways. Tap to shoot. Centre is 10 points.'}</p>
      {ui.over && <Win title={`Final score: ${ui.score} 🎯`}><button className="btn" onClick={() => { init(); setUi({ score: 0, left: dart ? 15 : 10, over: false, last: '' }) }}>Play again</button></Win>}
    </div>
  )
}
export const darts = { id: 'darts', Solo: (p) => <Aim {...p} mode="darts" /> }
export const archery = { id: 'archery', Solo: (p) => <Aim {...p} mode="archery" /> }

/* ================= Fruit Merge ================= */
const FCOL = ['#a855f7', '#ec4899', '#f97316', '#facc15', '#ef4444', '#84cc16', '#22c55e', '#06b6d4']
const FEM = ['🫐', '🍓', '🍊', '🍋', '🍎', '🍐', '🍈', '🍉']
function FruitMerge({ report }) {
  const cv = useRef(null)
  const s = useRef(null)
  const [ui, setUi] = useState({ score: 0, over: false })
  const init = () => (s.current = { bs: [], score: 0, next: Math.floor(Math.random() * 3), x: 160, cool: 0, over: false, over_t: 0 })
  if (!s.current) init()
  const drop = (x) => {
    const g = s.current
    if (g.over || g.cool > 0) return
    const r = L.FR[g.next]
    g.bs.push({ x: Math.max(r, Math.min(L.FW - r, x)), y: 30, vx: 0, vy: 0, k: g.next, age: 0 })
    g.next = Math.floor(Math.random() * 3); g.cool = 0.5
  }
  useLoop((dt) => {
    const g = s.current, c = cv.current.getContext('2d')
    if (!g.over) {
      for (let i = 0; i < 2; i++) { const r = L.stepWorld(g.bs, dt / 2); g.bs = r.bs; g.score += r.gained }
      g.cool -= dt
      g.bs.forEach((b) => (b.age = (b.age || 0) + dt))
      const danger = g.bs.some((b) => b.age > 1.2 && b.y - L.FR[b.k] < 60 && Math.abs(b.vy) < 40)
      g.over_t = danger ? g.over_t + dt : 0
      if (g.over_t > 2) { g.over = true; report?.(g.score); setUi({ score: g.score, over: true }) }
      else if (g.score !== ui.score) setUi({ score: g.score, over: false })
    }
    c.fillStyle = '#0d1426'; c.fillRect(0, 0, 320, 440)
    c.strokeStyle = g.over_t > 0 ? '#ff5b5b' : '#3b4666'; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(0, 60); c.lineTo(320, 60); c.stroke(); c.setLineDash([])
    g.bs.forEach((b) => { const r = L.FR[b.k]; c.beginPath(); c.arc(b.x, b.y, r, 0, 7); c.fillStyle = FCOL[b.k]; c.fill(); c.strokeStyle = '#fff6'; c.lineWidth = 2; c.stroke(); c.font = `${Math.round(r * 1.1)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(FEM[b.k], b.x, b.y + 1) })
    if (!g.over && g.cool <= 0) { const r = L.FR[g.next]; c.globalAlpha = 0.6; c.beginPath(); c.arc(g.x, 30, r, 0, 7); c.fillStyle = FCOL[g.next]; c.fill(); c.globalAlpha = 1 }
  })
  return (
    <div className="stack">
      <Stat items={[['Score', ui.score]]} />
      <canvas ref={cv} className="nk-cv" width="320" height="440" data-testid="fm" onPointerMove={(e) => (s.current.x = ptr(e, cv.current).x)} onPointerDown={(e) => { s.current.x = ptr(e, cv.current).x }} onPointerUp={(e) => drop(ptr(e, cv.current).x)} />
      <p className="muted center small">Slide your finger to aim, lift to drop. Two of the same fruit that touch merge into the next fruit. Do not let the pile reach the dotted line.</p>
      {ui.over && <Win title="Pile too high!" sub={`Score: ${ui.score}`}><button className="btn" onClick={() => { init(); setUi({ score: 0, over: false }) }}>Play again</button></Win>}
    </div>
  )
}
export const fruitmerge = { id: 'fruitmerge', Solo: FruitMerge }

/* ================= Ball Run ================= */
function BallRun({ report }) {
  const cv = useRef(null)
  const s = useRef(null)
  const [ui, setUi] = useState({ score: 0, over: false })
  const init = () => (s.current = { lane: 1, x: 1, obs: [], t: 0, dist: 0, spd: 200, next: 0, over: false, coins: 0 })
  if (!s.current) init()
  const go = (d) => { const g = s.current; if (!g.over) g.lane = Math.max(0, Math.min(2, g.lane + d)) }
  const sx = useRef(0)
  useLoop((dt) => {
    const g = s.current, c = cv.current.getContext('2d')
    if (!g.over) {
      g.dist += g.spd * dt; g.spd = Math.min(480, 200 + g.dist / 40); g.t += dt
      g.x += (g.lane - g.x) * Math.min(1, dt * 14)
      g.next -= g.spd * dt
      if (g.next <= 0) { const free = Math.floor(Math.random() * 3); for (let l = 0; l < 3; l++) if (l !== free && Math.random() < 0.7) g.obs.push({ l, y: -30, coin: false }); g.obs.push({ l: free, y: -30, coin: true }); g.next = 150 + Math.random() * 90 }
      g.obs.forEach((o) => (o.y += g.spd * dt))
      for (const o of g.obs) if (Math.abs(o.y - 400) < 24 && Math.abs(o.l - g.x) < 0.55) { if (o.coin) { if (!o.got) { o.got = true; g.coins++ } } else { g.over = true; report?.(Math.floor(g.dist / 10) + g.coins * 10); setUi({ score: Math.floor(g.dist / 10) + g.coins * 10, over: true }) } }
      g.obs = g.obs.filter((o) => o.y < 500 && !o.got)
      if (!g.over && Math.floor(g.t * 5) !== g.last) { g.last = Math.floor(g.t * 5); setUi({ score: Math.floor(g.dist / 10) + g.coins * 10, over: false }) }
    }
    c.fillStyle = '#12082e'; c.fillRect(0, 0, 320, 480)
    c.strokeStyle = '#8B5CF6'; c.lineWidth = 2
    for (let i = 0; i < 12; i++) { const y = ((i * 50 + g.dist) % 600) - 50; c.globalAlpha = 0.25; c.beginPath(); c.moveTo(20, y); c.lineTo(300, y); c.stroke() }
    c.globalAlpha = 1
    for (let l = 0; l <= 3; l++) { c.beginPath(); c.moveTo(20 + l * 93.3, 0); c.lineTo(20 + l * 93.3, 480); c.stroke() }
    g.obs.forEach((o) => { const x = 20 + o.l * 93.3 + 46; if (o.coin) { c.beginPath(); c.arc(x, o.y, 9, 0, 7); c.fillStyle = '#FACC15'; c.fill() } else { c.fillStyle = '#ef4444'; c.fillRect(x - 30, o.y - 18, 60, 36); c.strokeStyle = '#fff'; c.strokeRect(x - 30, o.y - 18, 60, 36) } })
    const bx = 20 + g.x * 93.3 + 46
    const gr = c.createRadialGradient(bx - 5, 395, 2, bx, 400, 20); gr.addColorStop(0, '#f0abfc'); gr.addColorStop(1, '#a21caf')
    c.beginPath(); c.arc(bx, 400, 20, 0, 7); c.fillStyle = gr; c.fill()
    c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.textAlign = 'left'; c.fillText(String(Math.floor(g.dist / 10) + g.coins * 10), 10, 24)
  })
  return (
    <div className="stack">
      <canvas ref={cv} className="nk-cv" width="320" height="480" data-testid="br" onPointerDown={(e) => { sx.current = e.clientX }} onPointerUp={(e) => { const dx = e.clientX - sx.current; if (Math.abs(dx) > 25) go(dx > 0 ? 1 : -1); else { const r = cv.current.getBoundingClientRect(); go(e.clientX < r.left + r.width / 2 ? -1 : 1) } }} />
      <div className="nk-row"><button className="btn ghost" onClick={() => go(-1)}>◀ Left</button><button className="btn ghost" onClick={() => go(1)}>Right ▶</button></div>
      <p className="muted center small">Tap the left or right half (or swipe) to change lane. Dodge the red blocks, grab gold coins.</p>
      {ui.over && <Win title="Crashed!" sub={`Score: ${ui.score}`}><button className="btn" onClick={() => { init(); setUi({ score: 0, over: false }) }}>Run again</button></Win>}
    </div>
  )
}
export const ballrun = { id: 'ballrun', Solo: BallRun }
