import { useState, useEffect, useRef } from 'react'
import { ArrowUp, Undo2, RotateCcw, Lightbulb, Plus } from 'lucide-react'
import { Stat, Pick, Win, COLS } from './nk.jsx'
import * as L from './logic1.js'

/* ================= Water Sort / Nuts and Bolts ================= */
function SortGame({ report, mode }) {
  const [level, setLevel] = useState(1)
  const [t, setT] = useState(null)
  const [sel, setSel] = useState(-1)
  const [hist, setHist] = useState([])
  const [moves, setMoves] = useState(0)
  const [spare, setSpare] = useState(1)
  const start = (lv) => { setT(L.makeSort(Math.min(3 + lv - 1, 9), mode)); setSel(-1); setHist([]); setMoves(0); setSpare(1) }
  useEffect(() => start(1), [])
  if (!t) return null
  const won = L.sortDone(t, 4)
  const tap = (i) => {
    if (won) return
    if (sel < 0) { if (t[i].length) setSel(i); return }
    if (sel === i) { setSel(-1); return }
    const n = L.sortMove(t, sel, i, 4, mode)
    if (n) {
      setHist([...hist, t]); setT(n); setMoves(moves + 1); setSel(-1)
      if (L.sortDone(n, 4)) report?.(level)
    } else setSel(t[i].length ? i : -1)
  }
  const water = mode === 'run'
  return (
    <div className="stack">
      <Stat items={[['Level', level], ['Moves', moves]]} />
      <div className="nk-row" style={{ gap: 14, alignItems: 'flex-end', minHeight: 170, paddingTop: 16 }}>
        {t.map((tube, i) => water ? (
          <div key={i} data-testid="tube" className={'nk-tube' + (sel === i ? ' sel' : '')} style={{ height: 4 * 33 + 10 }} onClick={() => tap(i)}>
            {tube.map((c, k) => <i key={k} style={{ background: COLS[c] }} />)}
          </div>
        ) : (
          <div key={i} data-testid="tube" className={'nk-peg' + (sel === i ? ' sel' : '')} style={{ height: 4 * 30 + 26 }} onClick={() => tap(i)}>
            {tube.map((c, k) => <i key={k} style={{ background: COLS[c] }} />)}
          </div>
        ))}
      </div>
      {won ? <Win title={`Level ${level} sorted! 🎉`} sub={`${moves} moves`}><button className="btn" onClick={() => { setLevel(level + 1); start(level + 1) }}>Next level</button></Win> : (
        <div className="nk-row">
          <button className="btn ghost" disabled={!hist.length} onClick={() => { setT(hist[hist.length - 1]); setHist(hist.slice(0, -1)); setSel(-1) }}><Undo2 size={16} />Undo</button>
          <button className="btn ghost" onClick={() => start(level)}><RotateCcw size={16} />New {water ? 'mix' : 'bolts'}</button>
          <button className="btn ghost" disabled={!spare} onClick={() => { setT([...t, []]); setSpare(0) }}><Plus size={16} />Extra {water ? 'tube' : 'bolt'}</button>
        </div>
      )}
    </div>
  )
}
export const watersort = { id: 'watersort', Solo: (p) => <SortGame {...p} mode="run" /> }
export const nutsbolts = { id: 'nutsbolts', Solo: (p) => <SortGame {...p} mode="one" /> }

/* ================= Block Fill ================= */
function BlockFill({ report }) {
  const [level, setLevel] = useState(1)
  const [g, setG] = useState(null)
  const [path, setPath] = useState([])
  const drag = useRef(false)
  const start = (lv) => { const p = L.makeFill(Math.min(3 + lv, 8)); setG(p); setPath([p.start]) }
  useEffect(() => start(1), [])
  if (!g) return null
  const { n } = g
  const won = path.length === g.open.length
  const step = (c) => {
    if (won || !g.open.includes(c)) return
    const last = path[path.length - 1]
    if (c === last) return
    const at = path.indexOf(c)
    if (at >= 0) { setPath(path.slice(0, at + 1)); return }
    if (!L.fillAdj(n, last, c)) return
    const np = [...path, c]
    setPath(np)
    if (np.length === g.open.length) report?.(level)
  }
  const cellAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); const v = el?.dataset?.c; return v == null ? null : +v }
  return (
    <div className="stack">
      <Stat items={[['Level', level], ['Filled', `${path.length}/${g.open.length}`]]} />
      <div className="nk-board" style={{ maxWidth: 340, display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 4 }}
        onPointerDown={(e) => { drag.current = true; const c = cellAt(e); if (c != null) step(c) }}
        onPointerMove={(e) => { if (!drag.current) return; const c = cellAt(e); if (c != null) step(c) }}
        onPointerUp={() => (drag.current = false)} onPointerLeave={() => (drag.current = false)}>
        {Array.from({ length: n * n }, (_, c) => {
          const open = g.open.includes(c), on = path.includes(c), head = path[path.length - 1] === c
          return <div key={c} data-c={c} className="nk-cell" style={{ aspectRatio: '1', background: !open ? '#0a0e1a' : head ? '#22D3EE' : on ? '#8B5CF6' : '#27314A', border: open ? 0 : '1px solid #151b2e' }}>{c === g.start ? '●' : ''}</div>
        })}
      </div>
      <p className="muted center small">Drag from the dot through every open square. Go back over your path to undo.</p>
      {won ? <Win title={`Level ${level} filled! 🎉`}><button className="btn" onClick={() => { setLevel(level + 1); start(level + 1) }}>Next level</button></Win> : <div className="nk-row"><button className="btn ghost" onClick={() => setPath([g.start])}><RotateCcw size={16} />Restart</button></div>}
    </div>
  )
}
export const blockfill = { id: 'blockfill', Solo: BlockFill }

/* ================= Color Connect (flow) ================= */
function ColorConnect({ report }) {
  const [level, setLevel] = useState(1)
  const [g, setG] = useState(null)
  const [paths, setPaths] = useState([])
  const act = useRef(-1)
  const start = (lv) => { const n = Math.min(4 + Math.floor((lv - 1) / 2), 7); const p = L.makeFlow(n, Math.min(3 + Math.floor(lv / 2), n)); setG(p); setPaths(p.pairs.map(() => [])) }
  useEffect(() => start(1), [])
  if (!g) return null
  const { n } = g
  const won = L.flowSolved(g, paths)
  const endOf = (c) => g.pairs.findIndex(([a, b]) => a === c || b === c)
  const owner = (c) => paths.findIndex((p) => p.includes(c))
  const cellAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); const v = el?.dataset?.c; return v == null ? null : +v }
  const down = (c) => {
    if (won) return
    const e = endOf(c), o = owner(c)
    let i = -1
    if (e >= 0) { i = e; setPaths(paths.map((p, k) => (k === i ? [c] : p))) }
    else if (o >= 0 && paths[o][paths[o].length - 1] === c) i = o
    act.current = i
  }
  const move = (c) => {
    const i = act.current
    if (i < 0) return
    const p = paths[i]
    if (!p.length) return
    const last = p[p.length - 1]
    if (c === last || !L.fillAdj(n, last, c)) return
    const at = p.indexOf(c)
    if (at >= 0) { setPaths(paths.map((x, k) => (k === i ? p.slice(0, at + 1) : x))); return }
    const ee = endOf(c)
    if (ee >= 0 && ee !== i) return // never over another colour's end dot
    const complete = p.length > 1 && (last === g.pairs[i][0] || last === g.pairs[i][1]) && last !== p[0]
    if (complete) return
    const np = paths.map((x, k) => (k === i ? [...p, c] : x.includes(c) ? x.slice(0, x.indexOf(c)) : x))
    setPaths(np)
    if (L.flowSolved(g, np)) { act.current = -1; report?.(level) }
  }
  return (
    <div className="stack">
      <Stat items={[['Level', level], ['Linked', `${paths.filter((p, i) => L.flowSolved({ pairs: [g.pairs[i]] }, [p])).length}/${g.pairs.length}`]]} />
      <div className="nk-board" style={{ maxWidth: 340, display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 3 }}
        onPointerDown={(e) => { const c = cellAt(e); if (c != null) down(c) }}
        onPointerMove={(e) => { if (act.current < 0) return; const c = cellAt(e); if (c != null) move(c) }}
        onPointerUp={() => (act.current = -1)} onPointerLeave={() => (act.current = -1)}>
        {Array.from({ length: n * n }, (_, c) => {
          const e = endOf(c), o = owner(c)
          const col = e >= 0 ? COLS[e] : o >= 0 ? COLS[o] : null
          return <div key={c} data-c={c} className="nk-cell" style={{ aspectRatio: '1', background: o >= 0 && e < 0 ? col + '88' : '#151b2e', border: '1px solid #27314a' }}>{e >= 0 && <span data-c={c} style={{ width: '62%', height: '62%', borderRadius: '50%', background: col, pointerEvents: 'none' }} />}</div>
        })}
      </div>
      <p className="muted center small">Drag from a dot to its twin. Lines cannot cross: a new line cuts the old one.</p>
      {won ? <Win title={`Level ${level} connected! 🎉`}><button className="btn" onClick={() => { setLevel(level + 1); start(level + 1) }}>Next level</button></Win> : <div className="nk-row"><button className="btn ghost" onClick={() => setPaths(g.pairs.map(() => []))}><RotateCcw size={16} />Clear</button></div>}
    </div>
  )
}
export const colorconnect = { id: 'colorconnect', Solo: ColorConnect }

/* ================= Cross Sums ================= */
function CrossSums({ report }) {
  const [level, setLevel] = useState(1)
  const [p, setP] = useState(null)
  const [rm, setRm] = useState([])
  const start = (lv) => { const q = L.makeCross(Math.min(3 + lv, 7)); setP(q); setRm(Array(q.n * q.n).fill(false)) }
  useEffect(() => start(1), [])
  if (!p) return null
  const { n } = p
  const won = L.crossSolved(p, rm)
  const rs = (r) => p.g.reduce((s, v, i) => s + (Math.floor(i / n) === r && !rm[i] ? v : 0), 0)
  const cs = (c) => p.g.reduce((s, v, i) => s + (i % n === c && !rm[i] ? v : 0), 0)
  const toggle = (i) => { if (won) return; const nr = rm.map((x, k) => (k === i ? !x : x)); setRm(nr); if (L.crossSolved(p, nr)) report?.(level) }
  const hint = (v, t) => (v === t ? '#2fd48a' : v < t ? '#ff5b5b' : '#FACC15')
  return (
    <div className="stack">
      <Stat items={[['Level', level]]} />
      <div className="nk-board" style={{ maxWidth: 360, display: 'grid', gridTemplateColumns: `repeat(${n},1fr) 44px`, gap: 4 }}>
        {Array.from({ length: n }, (_, r) => [
          ...Array.from({ length: n }, (_, c) => { const i = r * n + c; return <button key={i} className="nk-cell" onClick={() => toggle(i)} style={{ aspectRatio: '1', background: rm[i] ? '#0a0e1a' : '#27314A', color: rm[i] ? '#3b4666' : '#fff', textDecoration: rm[i] ? 'line-through' : 'none', fontSize: '1.3rem' }}>{p.g[i]}</button> }),
          <div key={'r' + r} className="nk-cell" style={{ color: hint(rs(r), p.rows[r]), background: '#151b2e' }}>{p.rows[r]}</div>,
        ])}
        {Array.from({ length: n }, (_, c) => <div key={'c' + c} className="nk-cell" style={{ height: 40, color: hint(cs(c), p.cols[c]), background: '#151b2e' }}>{p.cols[c]}</div>)}
      </div>
      <p className="muted center small">Cross out numbers so each row and column adds up to its target. Green = right, red = too low, yellow = too high.</p>
      {won ? <Win title={`Level ${level} solved! 🎉`}><button className="btn" onClick={() => { setLevel(level + 1); start(level + 1) }}>Next level</button></Win> : <div className="nk-row"><button className="btn ghost" onClick={() => setRm(Array(n * n).fill(false))}><RotateCcw size={16} />Reset</button></div>}
    </div>
  )
}
export const crosssums = { id: 'crosssums', Solo: CrossSums }

/* ================= Matching Numbers ================= */
function MatchNums({ report }) {
  const [g, setG] = useState(L.startNums())
  const [sel, setSel] = useState(-1)
  const [adds, setAdds] = useState(4)
  const [score, setScore] = useState(0)
  const [bad, setBad] = useState(-1)
  const [hint, setHint] = useState(null)
  const left = g.filter((v) => v != null).length
  const stuck = !L.findPair(g) && adds === 0
  const won = left === 0
  const done = useRef(false)
  useEffect(() => { if ((won || stuck) && !done.current) { done.current = true; report?.(score) } }, [won, stuck])
  const tap = (i) => {
    if (g[i] == null || won || stuck) return
    setHint(null)
    if (sel < 0 || sel === i) { setSel(sel === i ? -1 : i); return }
    if (L.canPair(g, sel, i)) { const n = [...g]; n[sel] = null; n[i] = null; setG(n); setSel(-1); setScore(score + 2) } else { setBad(i); setTimeout(() => setBad(-1), 300); setSel(i) }
  }
  const rows = Math.ceil(g.length / 9)
  return (
    <div className="stack">
      <Stat items={[['Cleared', score], ['Left', left], ['Adds', adds]]} />
      <div className="nk-board" style={{ maxWidth: 360, display: 'grid', gridTemplateColumns: 'repeat(9,1fr)', gap: 3 }}>
        {Array.from({ length: rows * 9 }, (_, i) => (
          <button key={i} className={'nk-cell' + (bad === i ? ' nk-shake' : '')} onClick={() => tap(i)} style={{ aspectRatio: '1', fontSize: '1.05rem', background: g[i] == null ? 'transparent' : sel === i ? '#22D3EE' : hint?.includes(i) ? '#FACC15' : '#27314A', color: hint?.includes(i) || sel === i ? '#0b1020' : '#fff' }}>{g[i] ?? ''}</button>
        ))}
      </div>
      <p className="muted center small">Pair two equal numbers or two numbers that add up to 10. They must be neighbours, in line, or only empty squares between them (the end of a row connects to the next row).</p>
      {won ? <Win title="Board cleared! 🎉" /> : stuck ? <Win title="No moves left" sub={`You cleared ${score} numbers.`}><button className="btn" onClick={() => { done.current = false; setG(L.startNums()); setAdds(4); setScore(0); setSel(-1) }}>Try again</button></Win> : (
        <div className="nk-row">
          <button className="btn ghost" disabled={!adds} onClick={() => { setG(L.addNums(g)); setAdds(adds - 1); setSel(-1) }}><Plus size={16} />Add numbers</button>
          <button className="btn ghost" onClick={() => setHint(L.findPair(g))}><Lightbulb size={16} />Hint</button>
        </div>
      )}
    </div>
  )
}
export const matchnums = { id: 'matchnums', Solo: MatchNums }

/* ================= Pointers ================= */
function Pointers({ report }) {
  const [level, setLevel] = useState(1)
  const [p, setP] = useState(null)
  const [arrows, setArrows] = useState({})
  const [lives, setLives] = useState(3)
  const [bad, setBad] = useState(-1)
  const over = useRef(false)
  const start = (lv) => { const n = Math.min(3 + lv, 8); const q = L.makePointers(n, 0.7); setP(q); setArrows(q.arrows) }
  useEffect(() => start(1), [])
  if (!p) return null
  const { n } = p
  const won = Object.keys(arrows).length === 0
  const dead = lives <= 0
  const tap = (c) => {
    if (won || dead || arrows[c] == null) return
    if (L.rayFree(n, arrows, c)) { const a = { ...arrows }; delete a[c]; setArrows(a); if (!Object.keys(a).length) report?.(level) } else { setBad(c); setTimeout(() => setBad(-1), 300); setLives(lives - 1) }
  }
  return (
    <div className="stack">
      <Stat items={[['Level', level], ['Lives', '❤️'.repeat(Math.max(0, lives))], ['Arrows', Object.keys(arrows).length]]} />
      <div className="nk-board" style={{ maxWidth: 360, display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 3 }}>
        {Array.from({ length: n * n }, (_, c) => (
          <button key={c} className={'nk-cell' + (bad === c ? ' nk-shake' : '')} onClick={() => tap(c)} style={{ aspectRatio: '1', background: arrows[c] == null ? 'transparent' : bad === c ? '#ff5b5b' : '#27314A', color: '#22D3EE' }}>
            {arrows[c] != null && <ArrowUp size={26} style={{ transform: `rotate(${arrows[c] * 90}deg)`, pointerEvents: 'none' }} />}
          </button>
        ))}
      </div>
      <p className="muted center small">Tap an arrow to fly it off the board. It only leaves if nothing is in its way. A blocked arrow costs a life.</p>
      {won ? <Win title={`Level ${level} cleared! 🎉`}><button className="btn" onClick={() => { setLevel(level + 1); setLives(Math.min(3, lives + 1)); start(level + 1) }}>Next level</button></Win> : dead ? <Win title="Out of lives" sub={`You reached level ${level}.`}><button className="btn" onClick={() => { setLevel(1); setLives(3); start(1) }}>Play again</button></Win> : null}
    </div>
  )
}
export const pointers = { id: 'pointers', Solo: Pointers }

/* ================= Petdoku ================= */
const PETS = ['🐶', '🐱', '🐰', '🐸', '🐼', '🦊']
function Petdoku({ report }) {
  const [lv, setLv] = useState(null)
  const [p, setP] = useState(null)
  const [cur, setCur] = useState([])
  const [sel, setSel] = useState(-1)
  const [t0, setT0] = useState(0)
  const [now, setNow] = useState(0)
  const reported = useRef(false)
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id) }, [])
  if (lv == null) return <Pick levels={['Easy', 'Medium', 'Hard']} onPick={(i) => { const q = L.makePetdoku([14, 19, 23][i]); setLv(i); setP(q); setCur([...q.puz]); setT0(Date.now()); setNow(Date.now()); reported.current = false }} />
  const won = cur.every((v, i) => v === p.sol[i])
  const secs = Math.floor((now - t0) / 1000)
  const put = (v) => {
    if (sel < 0 || p.puz[sel] || won) return
    const nc = [...cur]; nc[sel] = v; setCur(nc)
    if (nc.every((x, i) => x === p.sol[i]) && !reported.current) { reported.current = true; report?.(Math.floor((Date.now() - t0) / 1000)) }
  }
  const wrong = (i) => cur[i] && cur[i] !== p.sol[i]
  return (
    <div className="stack">
      <Stat items={[['Time', won ? secs + 's' : secs + 's'], ['Level', ['Easy', 'Medium', 'Hard'][lv]]]} />
      <div className="nk-board" style={{ maxWidth: 340, display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', border: '3px solid #8B5CF6', borderRadius: 12, overflow: 'hidden' }}>
        {cur.map((v, i) => (
          <button key={i} onClick={() => setSel(i)} className="nk-cell" style={{ aspectRatio: '1', borderRadius: 0, fontSize: '1.6rem', background: sel === i ? '#3a2b73' : p.puz[i] ? '#1b2440' : '#0d1426', borderRight: i % 3 === 2 ? 0 : '1px solid #27314a', borderBottom: '1px solid #27314a', borderTop: 0, borderLeft: 0, boxShadow: `${i % 6 === 2 ? 'inset -3px 0 #8B5CF6,' : ''}${Math.floor(i / 6) % 2 === 1 && Math.floor(i / 6) < 5 ? 'inset 0 -3px #8B5CF6,' : ''}inset 0 0 0 ${wrong(i) ? 3 : 0}px #ff5b5b`, color: '#fff' }}>{v ? PETS[v - 1] : ''}</button>
        ))}
      </div>
      <div className="nk-row">{PETS.map((e, k) => <button key={k} className="chip" style={{ fontSize: '1.5rem', padding: '8px 12px' }} onClick={() => put(k + 1)}>{e}</button>)}<button className="chip" onClick={() => put(0)}>✕</button></div>
      <p className="muted center small">Every row, column and 2x3 box must hold each pet exactly once. Tap a square, then a pet.</p>
      {won && <Win title={`Solved in ${secs}s 🎉`}><button className="btn" onClick={() => setLv(null)}>New puzzle</button></Win>}
    </div>
  )
}
export const petdoku = { id: 'petdoku', Solo: Petdoku }

/* ================= Maze Paint ================= */
function MazePaint({ report }) {
  const [level, setLevel] = useState(1)
  const [p, setP] = useState(null)
  const [pos, setPos] = useState(0)
  const [painted, setPainted] = useState(new Set())
  const [moves, setMoves] = useState(0)
  const touch = useRef(null)
  const start = (lv) => { const q = L.makePaint(Math.min(4 + Math.floor(lv / 2), 7)); setP(q); setPos(q.start); setPainted(new Set([q.start])); setMoves(0) }
  useEffect(() => start(1), [])
  if (!p) return null
  const { n } = p
  const total = n * n - p.blocked.size
  const won = painted.size === total
  const slide = (d) => {
    if (won) return
    const path = L.slideTo(n, p.blocked, pos, d)
    if (!path.length) return
    const np = new Set(painted); path.forEach((c) => np.add(c))
    setPainted(np); setPos(path[path.length - 1]); setMoves(moves + 1)
    if (np.size === total) report?.(level)
  }
  const swipe = (e) => {
    const s = touch.current; touch.current = null
    if (!s) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return
    slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0)
  }
  return (
    <div className="stack">
      <Stat items={[['Level', level], ['Painted', `${painted.size}/${total}`], ['Moves', moves]]} />
      <div className="nk-board" style={{ maxWidth: 340, display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 3 }} onPointerDown={(e) => (touch.current = { x: e.clientX, y: e.clientY })} onPointerUp={swipe}>
        {Array.from({ length: n * n }, (_, c) => (
          <div key={c} className="nk-cell" style={{ aspectRatio: '1', background: p.blocked.has(c) ? '#3b4666' : painted.has(c) ? '#ec4899' : '#151b2e', border: p.blocked.has(c) ? '2px solid #5b6688' : '1px solid #27314a' }}>{pos === c && <span style={{ width: '70%', height: '70%', borderRadius: '50%', background: '#FACC15', boxShadow: '0 0 10px #FACC15' }} />}</div>
        ))}
      </div>
      <div className="nk-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,56px)', justifyContent: 'center' }}>
        <span /><button className="btn ghost" aria-label="up" onClick={() => slide(0)}>▲</button><span />
        <button className="btn ghost" aria-label="left" onClick={() => slide(3)}>◀</button><button className="btn ghost" aria-label="down" onClick={() => slide(2)}>▼</button><button className="btn ghost" aria-label="right" onClick={() => slide(1)}>▶</button>
      </div>
      <p className="muted center small">Swipe (or use the arrows). The ball rolls until it hits a wall and paints every square on the way. Paint them all.</p>
      {won ? <Win title={`Level ${level} painted! 🎉`} sub={`${moves} moves`}><button className="btn" onClick={() => { setLevel(level + 1); start(level + 1) }}>Next level</button></Win> : <div className="nk-row"><button className="btn ghost" onClick={() => { setPos(p.start); setPainted(new Set([p.start])); setMoves(0) }}><RotateCcw size={16} />Restart</button></div>}
    </div>
  )
}
export const mazepaint = { id: 'mazepaint', Solo: MazePaint }
