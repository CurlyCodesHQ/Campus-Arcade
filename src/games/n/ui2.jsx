import { useState, useEffect, useRef } from 'react'
import { RotateCcw, Lightbulb, Shuffle } from 'lucide-react'
import { Stat, Pick, Win, COLS, useLoop, ptr } from './nk.jsx'
import * as L from './logic2.js'

/* ================= Word Finder ================= */
function WordFinder({ report }) {
  const [lv, setLv] = useState(null)
  const [p, setP] = useState(null)
  const [found, setFound] = useState([])
  const [a, setA] = useState(-1)
  const [t0, setT0] = useState(0)
  const [now, setNow] = useState(0)
  const rep = useRef(false)
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id) }, [])
  if (lv == null) return <Pick levels={['Easy', 'Medium', 'Hard']} onPick={(i) => { setP(L.makeWords([8, 9, 10][i], [5, 6, 8][i], i === 2)); setLv(i); setFound([]); setA(-1); setT0(Date.now()); setNow(Date.now()); rep.current = false }} />
  const n = p.n
  const won = found.length === p.words.length
  const tap = (i) => {
    if (won) return
    if (a < 0) { setA(i); return }
    if (a === i) { setA(-1); return }
    const cells = L.lineCells(n, a, i)
    const w = cells && L.wordAt(p, cells)
    if (w && !found.includes(w.w)) {
      const nf = [...found, w.w]; setFound(nf); setA(-1)
      if (nf.length === p.words.length && !rep.current) { rep.current = true; report?.(Math.floor((Date.now() - t0) / 1000)) }
    } else setA(i)
  }
  const hit = new Set(p.words.filter((w) => found.includes(w.w)).flatMap((w) => L.lineCells(n, w.a, w.b)))
  return (
    <div className="stack">
      <Stat items={[['Found', `${found.length}/${p.words.length}`], ['Time', Math.floor((now - t0) / 1000) + 's']]} />
      <div className="nk-board" style={{ maxWidth: 360, display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 2 }}>
        {p.g.map((ch, i) => <button key={i} className="nk-cell" onClick={() => tap(i)} style={{ aspectRatio: '1', fontSize: '1rem', background: a === i ? '#22D3EE' : hit.has(i) ? '#7c3aed' : '#1b2440', color: a === i ? '#0b1020' : '#fff' }}>{ch}</button>)}
      </div>
      <div className="nk-row">{p.words.map((w) => <span key={w.w} className="chip" style={{ padding: '4px 10px', fontSize: '.85rem', textDecoration: found.includes(w.w) ? 'line-through' : 'none', opacity: found.includes(w.w) ? 0.5 : 1 }}>{w.w}</span>)}</div>
      <p className="muted center small">Tap the first letter of a word, then its last letter.</p>
      {won && <Win title={`All found in ${Math.floor((now - t0) / 1000)}s 🎉`}><button className="btn" onClick={() => setLv(null)}>New puzzle</button></Win>}
    </div>
  )
}
export const wordfinder = { id: 'wordfinder', Solo: WordFinder }

/* ================= Escape ================= */
function Escape({ report }) {
  const [level, setLevel] = useState(1)
  const [cars, setCars] = useState(null)
  const [best, setBest] = useState(0)
  const [moves, setMoves] = useState(0)
  const [drag, setDrag] = useState(null)
  const [seed, setSeed] = useState(0)
  const bd = useRef(null)
  const start = (lv) => { const q = L.makeEscape(Math.min(4 + lv * 2, 12)); setSeed((x) => x + 1); setCars(q.cars); setBest(q.best); setMoves(0) }
  useEffect(() => start(1), [])
  if (!cars) return null
  const won = L.carsWon(cars)
  const colour = (i) => (i === 0 ? '#ef4444' : COLS[1 + (i % 8)])
  const range = (idx) => { const k = cars[idx]; const mv = L.carMoves(cars).filter((m) => m[0] === idx).map((m) => m[1]); const cur = k.h ? k.c : k.r; return [Math.min(cur, ...mv), Math.max(cur, ...mv)] }
  const down = (e, idx) => { if (won) return; e.currentTarget.setPointerCapture?.(e.pointerId); setDrag({ idx, x: e.clientX, y: e.clientY, off: 0, r: range(idx) }) }
  const move = (e) => {
    if (!drag) return
    const cell = bd.current.getBoundingClientRect().width / 6
    const k = cars[drag.idx]
    const raw = (k.h ? e.clientX - drag.x : e.clientY - drag.y) / cell
    const cur = k.h ? k.c : k.r
    const target = Math.max(drag.r[0], Math.min(drag.r[1], Math.round(cur + raw)))
    setDrag({ ...drag, off: target - cur })
  }
  const up = () => {
    if (!drag) return
    const k = cars[drag.idx], cur = k.h ? k.c : k.r, to = cur + drag.off
    setDrag(null)
    if (!drag.off) return
    const nc = cars.map((c, j) => (j === drag.idx ? (c.h ? { ...c, c: to } : { ...c, r: to }) : c))
    setCars(nc); setMoves(moves + 1)
    if (L.carsWon(nc)) report?.(level)
  }
  return (
    <div className="stack">
      <Stat items={[['Level', level], ['Moves', moves], ['Best possible', best]]} />
      <div ref={bd} className="nk-board" style={{ maxWidth: 340, aspectRatio: '1', position: 'relative', background: '#0d1426', borderRadius: 12, border: '3px solid #3b4666', borderRight: '3px solid #22D3EE' }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {cars.map((k, i) => {
          const off = drag && drag.idx === i ? drag.off : 0
          const r = k.h ? k.r : k.r + off, c = k.h ? k.c + off : k.c
          return <div key={seed + '-' + i} onPointerDown={(e) => down(e, i)} style={{ position: 'absolute', left: `${(c / 6) * 100}%`, top: `${(r / 6) * 100}%`, width: `${((k.h ? k.len : 1) / 6) * 100}%`, height: `${((k.h ? 1 : k.len) / 6) * 100}%`, padding: 2, transition: drag ? 'none' : 'left .12s,top .12s' }}><div style={{ width: '100%', height: '100%', background: colour(i), borderRadius: 10, boxShadow: 'inset 0 -4px #0004', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>{i === 0 ? '🚗' : ''}</div></div>
        })}
      </div>
      <p className="muted center small">Drag the blocks along their lanes to clear a path. Slide the red car out through the right side.</p>
      {won ? <Win title={`Level ${level} escaped! 🎉`} sub={`${moves} moves (best possible ${best})`}><button className="btn" onClick={() => { setLevel(level + 1); start(level + 1) }}>Next level</button></Win> : <div className="nk-row"><button className="btn ghost" onClick={() => start(level)}><RotateCcw size={16} />New layout</button></div>}
    </div>
  )
}
export const escape = { id: 'escape', Solo: Escape }

/* ================= Tap Match ================= */
const TILES = ['🍎', '🍋', '🍇', '🍓', '🍊', '🍉', '🍒', '🥝', '🍍', '🥕', '🌽', '🍄']
function TapMatch({ report }) {
  const [lv, setLv] = useState(null)
  const [b, setB] = useState(null)
  const [sel, setSel] = useState(-1)
  const [hint, setHint] = useState(null)
  const [shuf, setShuf] = useState(3)
  const [t0, setT0] = useState(0)
  const [now, setNow] = useState(0)
  const rep = useRef(false)
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id) }, [])
  if (lv == null) return <Pick levels={['Easy 6x6', 'Medium 7x8', 'Hard 8x8']} onPick={(i) => { const [R, C, K] = [[6, 6, 9], [7, 8, 11], [8, 8, 12]][i]; setB(L.makeTiles(R, C, K)); setLv(i); setSel(-1); setShuf(3); setT0(Date.now()); setNow(Date.now()); rep.current = false }} />
  const { g, W } = b
  const left = g.filter((v) => v != null).length
  const won = left === 0
  const stuck = !won && !L.findLink(g, W)
  const tap = (i) => {
    if (g[i] == null || won) return
    setHint(null)
    if (sel < 0 || sel === i) { setSel(sel === i ? -1 : i); return }
    if (L.linkable(g, W, sel, i)) {
      const n = [...g]; n[sel] = null; n[i] = null; setB({ g: n, W }); setSel(-1)
      if (n.every((x) => x == null) && !rep.current) { rep.current = true; report?.(Math.floor((Date.now() - t0) / 1000)) }
    } else setSel(i)
  }
  return (
    <div className="stack">
      <Stat items={[['Tiles left', left], ['Time', Math.floor((now - t0) / 1000) + 's'], ['Shuffles', shuf]]} />
      <div className="nk-board" style={{ maxWidth: 380, display: 'grid', gridTemplateColumns: `repeat(${W - 2},1fr)`, gap: 3 }}>
        {Array.from({ length: g.length / W - 2 }, (_, r) => Array.from({ length: W - 2 }, (_, c) => { const i = (r + 1) * W + c + 1; return <button key={i} className="nk-cell" onClick={() => tap(i)} style={{ aspectRatio: '1', fontSize: '1.5rem', opacity: g[i] == null ? 0 : 1, background: sel === i ? '#22D3EE' : hint?.includes(i) ? '#FACC15' : '#27314A' }}>{g[i] != null ? TILES[g[i]] : ''}</button> })).flat()}
      </div>
      <p className="muted center small">Tap two matching tiles. They link if a line with at most two turns can join them through empty space (the outside edge counts).</p>
      {won ? <Win title={`Board cleared in ${Math.floor((now - t0) / 1000)}s 🎉`}><button className="btn" onClick={() => setLv(null)}>Play again</button></Win> : (
        <div className="nk-row">
          <button className="btn ghost" onClick={() => setHint(L.findLink(g, W))}><Lightbulb size={16} />Hint</button>
          <button className="btn ghost" disabled={!shuf && !stuck} onClick={() => { setB({ g: L.reshuffle(g, W), W }); if (!stuck) setShuf(shuf - 1); setSel(-1) }}><Shuffle size={16} />Shuffle{stuck ? ' (stuck!)' : ''}</button>
        </div>
      )}
    </div>
  )
}
export const tapmatch = { id: 'tapmatch', Solo: TapMatch }

/* ================= Color Blocks (tap blast) ================= */
function ColorBlocks({ report }) {
  const R = 10, C = 8
  const fresh = () => Array.from({ length: R * C }, () => Math.floor(Math.random() * 5))
  const [g, setG] = useState(fresh)
  const [score, setScore] = useState(0)
  const [hl, setHl] = useState([])
  const over = !L.blastMoves(g, R, C)
  const rep = useRef(false)
  useEffect(() => { if (over && !rep.current) { rep.current = true; report?.(score) } }, [over])
  const tap = (i) => {
    if (over) return
    const grp = L.groupAt(g, R, C, i)
    if (grp.length < 2) { setHl([]); return }
    if (hl.includes(i)) { setScore(score + L.blastScore(grp.length)); setG(L.popGroup(g, R, C, grp)); setHl([]) } else setHl(grp)
  }
  return (
    <div className="stack">
      <Stat items={[['Score', score], ['Blocks', g.filter((v) => v != null).length]]} />
      <div className="nk-board" style={{ maxWidth: 340, display: 'grid', gridTemplateColumns: `repeat(${C},1fr)`, gap: 3 }}>
        {g.map((v, i) => <button key={i} className="nk-cell" onClick={() => tap(i)} style={{ aspectRatio: '1', borderRadius: 8, background: v == null ? 'transparent' : COLS[[0, 1, 2, 4, 5][v]], boxShadow: v == null ? 'none' : hl.includes(i) ? 'inset 0 0 0 3px #fff' : 'inset 0 -4px #0003' }} />)}
      </div>
      <p className="muted center small">Tap a group of 2 or more same-colour blocks to highlight it, tap again to pop it. Bigger groups score a lot more.</p>
      {over && <Win title="No more groups" sub={`Score: ${score}`}><button className="btn" onClick={() => { rep.current = false; setG(fresh()); setScore(0) }}>Play again</button></Win>}
    </div>
  )
}
export const colorblocks = { id: 'colorblocks', Solo: ColorBlocks }

/* ================= Wooden Blocks ================= */
const WCOL = ['#c98f4f', '#b5733a', '#d9a066', '#a8662f']
function WoodenBlocks({ report }) {
  const [b, setB] = useState(Array(100).fill(0))
  const [tray, setTray] = useState(() => L.dealPieces())
  const [score, setScore] = useState(0)
  const [drag, setDrag] = useState(null)
  const bd = useRef(null)
  const over = tray.every((x) => x == null || !L.canPlaceAnywhere(b, L.PIECES[x])) && tray.some((x) => x != null) || false
  const rep = useRef(false)
  useEffect(() => { if (over && !rep.current) { rep.current = true; report?.(score) } }, [over])
  const cellOf = (d) => {
    const r = bd.current.getBoundingClientRect(), cs = r.width / 10
    const p = L.PIECES[d.piece]
    const h = Math.max(...p.map((x) => x[0])) + 1, w = Math.max(...p.map((x) => x[1])) + 1
    return { r: Math.round((d.y - 70 - r.top) / cs - h / 2), c: Math.round((d.x - r.left) / cs - w / 2) }
  }
  const down = (e, slot) => { if (tray[slot] == null || over) return; setDrag({ slot, piece: tray[slot], x: e.clientX, y: e.clientY }); e.currentTarget.setPointerCapture?.(e.pointerId) }
  const move = (e) => drag && setDrag({ ...drag, x: e.clientX, y: e.clientY })
  const up = () => {
    if (!drag) return
    const { r, c } = cellOf(drag), p = L.PIECES[drag.piece]
    if (L.canPlace(b, p, r, c)) {
      const res = L.placePiece(b, p, r, c, 1 + (drag.piece % 4))
      let nt = tray.map((x, i) => (i === drag.slot ? null : x))
      if (nt.every((x) => x == null)) nt = L.dealPieces()
      setB(res.b); setScore(score + res.gained); setTray(nt)
    }
    setDrag(null)
  }
  const ghost = drag && bd.current ? (() => { const { r, c } = cellOf(drag); const p = L.PIECES[drag.piece]; return L.canPlace(b, p, r, c) ? new Set(p.map(([dr, dc]) => (r + dr) * 10 + c + dc)) : new Set() })() : new Set()
  const mini = (pi, s) => { const p = L.PIECES[pi], h = Math.max(...p.map((x) => x[0])) + 1, w = Math.max(...p.map((x) => x[1])) + 1; return <div style={{ display: 'grid', gridTemplateColumns: `repeat(${w},${s}px)`, gap: 2 }}>{Array.from({ length: h * w }, (_, k) => <div key={k} style={{ height: s, borderRadius: 3, background: p.some(([dr, dc]) => dr * w + dc === k) ? WCOL[pi % 4] : 'transparent' }} />)}</div> }
  return (
    <div className="stack" onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}>
      <Stat items={[['Score', score]]} />
      <div ref={bd} className="nk-board" style={{ maxWidth: 340, display: 'grid', gridTemplateColumns: 'repeat(10,1fr)', gap: 2, background: '#5a3a1e', padding: 4, borderRadius: 10 }}>
        {b.map((v, i) => <div key={i} style={{ aspectRatio: '1', borderRadius: 4, background: ghost.has(i) ? '#e7c08a88' : v ? WCOL[(v - 1) % 4] : '#3b2812', boxShadow: v ? 'inset 0 -3px #0004' : 'none' }} />)}
      </div>
      <div className="nk-row" style={{ minHeight: 100, alignItems: 'center', gap: 22, touchAction: 'none' }}>
        {tray.map((x, s) => <div key={s} data-testid="piece" onPointerDown={(e) => down(e, s)} style={{ padding: 10, minWidth: 70, display: 'flex', justifyContent: 'center', touchAction: 'none', opacity: drag?.slot === s ? 0.3 : 1 }}>{x != null && mini(x, 18)}</div>)}
      </div>
      {drag && <div style={{ position: 'fixed', left: drag.x, top: drag.y - 70, transform: 'translate(-50%,-50%)', pointerEvents: 'none', zIndex: 50 }}>{mini(drag.piece, 28)}</div>}
      <p className="muted center small">Drag a piece onto the board. Fill a whole row or column to clear it. No rotating.</p>
      {over && <Win title="No room left" sub={`Score: ${score}`}><button className="btn" onClick={() => { rep.current = false; setB(Array(100).fill(0)); setTray(L.dealPieces()); setScore(0) }}>Play again</button></Win>}
    </div>
  )
}
export const woodenblocks = { id: 'woodenblocks', Solo: WoodenBlocks }

/* ================= Number Merge ================= */
const NCOL = { 2: '#3b82f6', 4: '#06b6d4', 8: '#22c55e', 16: '#84cc16', 32: '#f59e0b', 64: '#f97316', 128: '#ef4444', 256: '#ec4899', 512: '#a855f7', 1024: '#8b5cf6', 2048: '#facc15' }
function NumberMerge({ report }) {
  const [cols, setCols] = useState([[], [], [], [], []])
  const [next, setNext] = useState(2)
  const [score, setScore] = useState(0)
  const over = L.nmStuck(cols, next)
  const rep = useRef(false)
  useEffect(() => { if (over && !rep.current) { rep.current = true; report?.(score) } }, [over])
  const drop = (c) => {
    if (over) return
    const r = L.dropNum(cols, c, next)
    if (!r) return
    setCols(r.cols); setScore(score + r.gained); setNext(L.nextNum(r.cols))
  }
  return (
    <div className="stack">
      <Stat items={[['Score', score]]} />
      <div className="nk-row" style={{ alignItems: 'center' }}><span className="muted">Next:</span><div className="nk-cell" style={{ width: 58, height: 46, background: NCOL[next] || '#a855f7' }}>{next}</div></div>
      <div className="nk-board" style={{ maxWidth: 330, display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 4 }}>
        {cols.map((col, c) => (
          <button key={c} data-testid="col" onClick={() => drop(c)} style={{ border: '1px solid #27314a', background: '#0d1426', borderRadius: 10, padding: 3, display: 'flex', flexDirection: 'column-reverse', gap: 3, height: 7 * 44 + 6, justifyContent: 'flex-start' }}>
            {col.map((v, k) => <div key={k} className="nk-cell" style={{ height: 41, width: '100%', fontSize: v > 999 ? '.8rem' : '1rem', background: NCOL[v] || '#facc15', color: v >= 2048 ? '#000' : '#fff' }}>{v}</div>)}
          </button>
        ))}
      </div>
      <p className="muted center small">Tap a column to drop the next number. Equal numbers that touch merge into their double, and chains keep going.</p>
      {over && <Win title="Columns full" sub={`Score: ${score}`}><button className="btn" onClick={() => { rep.current = false; setCols([[], [], [], [], []]); setScore(0); setNext(2) }}>Play again</button></Win>}
    </div>
  )
}
export const numbermerge = { id: 'numbermerge', Solo: NumberMerge }

/* ================= Number Connect ================= */
function NumberConnect({ report }) {
  const N = L.NC
  const fresh = () => Array.from({ length: N * N }, () => 2 * (1 + Math.floor(Math.random() * 3)))
  const [g, setG] = useState(fresh)
  const [chain, setChain] = useState([])
  const [score, setScore] = useState(0)
  const down = useRef(false)
  const over = !L.ncMoves(g)
  const rep = useRef(false)
  useEffect(() => { if (over && !rep.current) { rep.current = true; report?.(score) } }, [over])
  const cellAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); const v = el?.dataset?.c; return v == null ? null : +v }
  const add = (c) => {
    if (c == null || over) return
    if (!chain.length) { setChain([c]); return }
    const last = chain[chain.length - 1]
    if (c === last) return
    if (chain.length > 1 && c === chain[chain.length - 2]) { setChain(chain.slice(0, -1)); return }
    if (g[c] === g[chain[0]] && !chain.includes(c) && L.chainValid(g, [last, c].map((x) => x)) ) setChain([...chain, c])
  }
  const end = () => {
    down.current = false
    if (L.chainValid(g, chain)) { const r = L.collapse(g, chain); setG(r.g); setScore(score + r.gained) }
    setChain([])
  }
  return (
    <div className="stack">
      <Stat items={[['Score', score]]} />
      <div className="nk-board" style={{ maxWidth: 330, display: 'grid', gridTemplateColumns: `repeat(${N},1fr)`, gap: 5 }}
        onPointerDown={(e) => { down.current = true; add(cellAt(e)) }} onPointerMove={(e) => down.current && add(cellAt(e))} onPointerUp={end} onPointerLeave={() => down.current && end()}>
        {g.map((v, i) => <div key={i} data-c={i} className="nk-cell" style={{ aspectRatio: '1', background: NCOL[v] || '#facc15', boxShadow: chain.includes(i) ? 'inset 0 0 0 4px #fff' : 'inset 0 -4px #0003', fontSize: v > 99 ? '1rem' : '1.4rem' }}>{v}</div>)}
      </div>
      <p className="muted center small">Drag through touching tiles (diagonals count) that show the same number. Let go and they merge into one bigger tile.</p>
      {over && <Win title="No more matches" sub={`Score: ${score}`}><button className="btn" onClick={() => { rep.current = false; setG(fresh()); setScore(0) }}>Play again</button></Win>}
    </div>
  )
}
export const numberconnect = { id: 'numberconnect', Solo: NumberConnect }

/* ================= Tower ================= */
function Tower({ report }) {
  const cv = useRef(null)
  const s = useRef(null)
  const [ui, setUi] = useState({ score: 0, over: false })
  const init = () => (s.current = { stack: [{ x: 90, w: 140, c: 0 }], cur: { x: 0, w: 140, dir: 1, c: 1 }, speed: 110, score: 0, over: false, cam: 0, fall: null })
  if (!s.current) init()
  const tap = () => {
    const g = s.current
    if (g.over) return
    const prev = g.stack[g.stack.length - 1]
    const r = L.stackPlace(prev, g.cur)
    if (!r) { g.over = true; g.fall = { ...g.cur, y: 0 }; report?.(g.score); setUi({ score: g.score, over: true }); return }
    g.stack.push({ x: r.x, w: r.w, c: g.stack.length })
    g.score++
    g.speed = Math.min(260, g.speed + 5)
    g.cur = { x: g.cur.dir > 0 ? 0 : 320 - r.w, w: r.w, dir: -g.cur.dir, c: g.stack.length }
    setUi({ score: g.score, over: false })
  }
  useLoop((dt) => {
    const g = s.current, c = cv.current.getContext('2d')
    if (!g.over) { g.cur.x += g.cur.dir * g.speed * dt; if (g.cur.x < 0) { g.cur.x = 0; g.cur.dir = 1 } if (g.cur.x + g.cur.w > 320) { g.cur.x = 320 - g.cur.w; g.cur.dir = -1 } }
    else if (g.fall) g.fall.y += 300 * dt
    const camT = Math.max(0, (g.stack.length - 7) * 30)
    g.cam += (camT - g.cam) * Math.min(1, dt * 6)
    c.fillStyle = '#0d1426'; c.fillRect(0, 0, 320, 480)
    const col = (i) => `hsl(${(i * 22 + 250) % 360} 75% 58%)`
    g.stack.forEach((b, i) => { c.fillStyle = col(i); c.fillRect(b.x, 450 - (i + 1) * 30 + g.cam, b.w, 28) })
    const y = 450 - (g.stack.length + 1) * 30 + g.cam
    if (!g.over) { c.fillStyle = col(g.cur.c); c.fillRect(g.cur.x, y, g.cur.w, 28) } else if (g.fall) { c.fillStyle = col(g.cur.c); c.fillRect(g.fall.x, y + g.fall.y, g.fall.w, 28) }
    c.fillStyle = '#fff'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText(String(g.score), 160, 50)
  })
  return (
    <div className="stack">
      <canvas ref={cv} className="nk-cv" width="320" height="480" onPointerDown={tap} />
      {ui.over ? <Win title="Tower fell!" sub={`Height: ${ui.score}`}><button className="btn" onClick={() => { init(); setUi({ score: 0, over: false }) }}>Play again</button></Win> : <p className="muted center small">Tap to drop the sliding block. Only the part that lands on the tower stays.</p>}
    </div>
  )
}
export const tower = { id: 'tower', Solo: Tower }
