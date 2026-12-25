import { useState, useEffect, useRef, useCallback } from 'react'
import { makePuzzle } from './sudoku.js'
import { FIVE, HANG } from './words.js'
import { shuffle, pick } from '../util.js'

const LevelPick = ({ levels, onPick, label = 'Pick a level' }) => (
  <div className="card center pop">
    <h3>{label}</h3>
    <div className="hrow">{levels.map((l, i) => <button key={l} className="btn" onClick={() => onPick(i)}>{l}</button>)}</div>
  </div>
)
const Stat = ({ items }) => <div className="stat">{items.map(([k, v]) => <span key={k}>{k}: {v}</span>)}</div>

/* ---------------- Sudoku ---------------- */
function Sudoku({ report }) {
  const [lvl, setLvl] = useState(null)
  const [g, setG] = useState(null)
  const [cur, setCur] = useState(-1)
  const [notes, setNotes] = useState({})
  const [noteMode, setNoteMode] = useState(false)
  const [t0, setT0] = useState(0)
  const [now, setNow] = useState(0)
  const [done, setDone] = useState(null)
  useEffect(() => {
    if (!g || done) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [g, done])
  if (lvl === null)
    return <LevelPick levels={['Easy', 'Medium', 'Hard']} onPick={(l) => { const p = makePuzzle(l); setLvl(l); setG({ ...p, cur: [...p.puz] }); setT0(Date.now()); setNow(Date.now()) }} />
  const { puz, sol, cur: vals } = g
  const set = (i, n) => {
    if (puz[i] || done) return
    if (noteMode && n) {
      const s = new Set(notes[i] || [])
      s.has(n) ? s.delete(n) : s.add(n)
      setNotes({ ...notes, [i]: [...s] })
      return
    }
    const nv = [...vals]
    nv[i] = n
    setG({ ...g, cur: nv })
    if (n && nv.every((x, k) => x === sol[k])) {
      const sec = Math.round((Date.now() - t0) / 1000)
      setDone(sec)
      report?.(sec)
    }
  }
  const sameNum = cur >= 0 && vals[cur] ? vals[cur] : 0
  const wrongs = vals.filter((v, i) => v && v !== sol[i]).length
  return (
    <div className="stack">
      <Stat items={[['Time', `${Math.floor(((done ? done * 1000 : now - t0)) / 60000)}:${String(Math.floor((((done ? done * 1000 : now - t0)) / 1000) % 60)).padStart(2, '0')}`], ['Mistakes shown', wrongs]]} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9,1fr)', width: '100%', maxWidth: 400, alignSelf: 'center', border: '3px solid #8a93b8', background: '#8a93b8', gap: 0 }}>
        {vals.map((v, i) => {
          const r = Math.floor(i / 9), c = i % 9
          const bad = v && !puz[i] && v !== sol[i]
          return (
            <button key={i} onClick={() => setCur(i)} style={{ aspectRatio: '1', border: 0, borderRight: c % 3 === 2 && c < 8 ? '3px solid #8a93b8' : '1px solid #33407a', borderBottom: r % 3 === 2 && r < 8 ? '3px solid #8a93b8' : '1px solid #33407a', background: i === cur ? '#f2d64b' : sameNum && v === sameNum ? '#5b6ea8' : cur >= 0 && (Math.floor(cur / 9) === r || cur % 9 === c) ? '#232c52' : '#151c33', color: bad ? '#ff5b5b' : puz[i] ? '#f1f3ff' : '#4da3ff', fontWeight: puz[i] ? 900 : 700, fontSize: 'min(5vw,22px)', padding: 0, cursor: 'pointer', lineHeight: 1 }}>
              {v || (notes[i]?.length ? <span style={{ fontSize: 'min(2.2vw,9px)', color: '#9aa4c7', display: 'block', wordBreak: 'break-all' }}>{[...notes[i]].sort().join('')}</span> : '')}
            </button>
          )
        })}
      </div>
      {done ? <div className="card center pop"><h3>Solved in {done} seconds 🎉</h3><button className="btn" onClick={() => { setLvl(null); setG(null); setDone(null); setNotes({}); setCur(-1) }}>New puzzle</button></div> : (
        <>
          <div className="keyrow">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} className="key" onClick={() => cur >= 0 && set(cur, n)}>{n}</button>)}</div>
          <div className="hrow">
            <button className={'btn small ' + (noteMode ? '' : 'ghost')} onClick={() => setNoteMode(!noteMode)}>✏️ Notes {noteMode ? 'on' : 'off'}</button>
            <button className="btn small ghost" onClick={() => cur >= 0 && set(cur, 0)}>Erase</button>
            <button className="btn small ghost" onClick={() => { const e = vals.map((v, i) => (v !== sol[i] ? i : -1)).filter((i) => i >= 0); if (e.length) { const i = pick(e); const nv = [...vals]; nv[i] = sol[i]; setG({ ...g, cur: nv, puz: puz.map((p, k) => (k === i ? sol[i] : p)) }); setCur(i); if (nv.every((x, k) => x === sol[k])) { const sec = Math.round((Date.now() - t0) / 1000); setDone(sec) } } }}>💡 Hint</button>
          </div>
        </>
      )}
    </div>
  )
}
export const sudoku = { id: 'sudoku', Solo: Sudoku }

/* ---------------- Word Guess ---------------- */
const scoreGuess = (guess, word) => {
  const res = Array(5).fill('x'), left = {}
  for (let i = 0; i < 5; i++) if (guess[i] === word[i]) res[i] = 'g'
  else left[word[i]] = (left[word[i]] || 0) + 1
  for (let i = 0; i < 5; i++) if (res[i] === 'x' && left[guess[i]] > 0) { res[i] = 'y'; left[guess[i]]-- }
  return res
}
function WordGuess({ report }) {
  const [word, setWord] = useState(() => pick(FIVE))
  const [rows, setRows] = useState([])
  const [cur, setCur] = useState('')
  const [msg, setMsg] = useState('')
  const won = rows.length && rows[rows.length - 1] === word
  const over = won || rows.length >= 6
  const type = useCallback((k) => {
    if (over) return
    if (k === '⌫') setCur((c) => c.slice(0, -1))
    else if (k === 'ENTER') {
      setCur((c) => {
        if (c.length < 5) { setMsg('Type 5 letters'); return c }
        setMsg('')
        setRows((r) => {
          const nr = [...r, c]
          if (c === word) report?.(nr.length)
          return nr
        })
        return ''
      })
    } else setCur((c) => (c.length < 5 ? c + k.toLowerCase() : c))
  }, [over, word])
  useEffect(() => {
    const h = (e) => {
      if (e.ctrlKey || e.metaKey) return
      if (e.key === 'Enter') type('ENTER')
      else if (e.key === 'Backspace') type('⌫')
      else if (/^[a-zA-Z]$/.test(e.key)) type(e.key)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [type])
  const best = {}
  rows.forEach((r) => scoreGuess(r, word).forEach((s, i) => { const o = best[r[i]]; if (!o || (s === 'g') || (s === 'y' && o === 'x')) best[r[i]] = s }))
  const colr = { g: '#2fa66a', y: '#c9a227', x: '#3a4263' }
  return (
    <div className="stack">
      <div style={{ display: 'grid', gap: 6, alignSelf: 'center' }}>
        {Array.from({ length: 6 }, (_, ri) => {
          const g = rows[ri], sc = g ? scoreGuess(g, word) : null
          const txt = g || (ri === rows.length ? cur : '')
          return (
            <div key={ri} style={{ display: 'flex', gap: 6 }}>
              {Array.from({ length: 5 }, (_, ci) => <div key={ci} style={{ width: 52, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.7rem', fontWeight: 900, textTransform: 'uppercase', border: '2px solid ' + (sc ? colr[sc[ci]] : txt[ci] ? '#8a93b8' : '#33407a'), background: sc ? colr[sc[ci]] : 'transparent', borderRadius: 6 }}>{txt[ci] || ''}</div>)}
            </div>
          )
        })}
      </div>
      <p className="center muted">{msg}</p>
      {over ? (
        <div className="card center pop"><h3>{won ? `You got it in ${rows.length}! 🎉` : `The word was ${word.toUpperCase()}`}</h3><button className="btn" onClick={() => { setWord(pick(FIVE)); setRows([]); setCur('') }}>New word</button></div>
      ) : ['qwertyuiop', 'asdfghjkl', 'ENTER zxcvbnm ⌫'].map((row) => (
        <div className="keyrow" key={row}>
          {(row.includes(' ') ? row.split(' ').flatMap((x) => (x.length > 1 && x !== 'ENTER' ? x.split('') : [x])) : row.split('')).map((k) => <button key={k} className="key" style={{ background: best[k] ? colr[best[k]] : undefined, maxWidth: k.length > 1 ? 56 : 40, fontSize: k.length > 1 ? '.7rem' : '1rem' }} onClick={() => type(k)}>{k.toUpperCase()}</button>)}
        </div>
      ))}
      <p className="muted small center">Any 5 letters are accepted as a guess (there is no spell-check list).</p>
    </div>
  )
}
export const wordguess = { id: 'wordguess', Solo: WordGuess }

/* ---------------- Hangman ---------------- */
function Hangman() {
  const [cat, setCat] = useState(null)
  const [word, setWord] = useState('')
  const [guessed, setGuessed] = useState([])
  const start = (c) => { setCat(c); setWord(pick(HANG[c])); setGuessed([]) }
  if (!cat) return <LevelPick label="Pick a category" levels={Object.keys(HANG)} onPick={(i) => start(Object.keys(HANG)[i])} />
  const wrong = guessed.filter((l) => !word.includes(l))
  const won = word.split('').every((l) => guessed.includes(l))
  const lost = wrong.length >= 7
  const parts = ['😟', '🫲', '🫱', '👕', '🦵', '🦵', '💀']
  return (
    <div className="stack">
      <div className="card center">
        <div style={{ fontSize: '2.4rem', letterSpacing: 4, minHeight: 60 }}>{parts.slice(0, wrong.length).join(' ') || '🙂'}</div>
        <p className="muted">Wrong: {wrong.length}/7 {wrong.length ? '(' + wrong.join(' ').toUpperCase() + ')' : ''} · {cat}</p>
        <div style={{ fontSize: '1.7rem', fontWeight: 900, letterSpacing: 4, fontFamily: 'monospace', wordBreak: 'keep-all' }}>{word.split('').map((l) => (guessed.includes(l) || lost ? l.toUpperCase() : '_')).join(' ')}</div>
      </div>
      {won || lost ? (
        <div className="card center pop"><h3>{won ? 'You got it! 🎉' : `Out of tries. The word was ${word.toUpperCase()}`}</h3><button className="btn" onClick={() => start(cat)}>Another word</button><button className="btn ghost" onClick={() => setCat(null)}>Change category</button></div>
      ) : (
        <div className="keyrow">{'abcdefghijklmnopqrstuvwxyz'.split('').map((l) => <button key={l} className="key" disabled={guessed.includes(l)} style={{ opacity: guessed.includes(l) ? 0.3 : 1 }} onClick={() => setGuessed([...guessed, l])}>{l.toUpperCase()}</button>)}</div>
      )}
    </div>
  )
}
export const hangman = { id: 'hangman', Solo: Hangman }

/* ---------------- Sliding Puzzle ---------------- */
const solvable = (t, n) => {
  let inv = 0
  const a = t.filter(Boolean)
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) inv++
  if (n % 2) return inv % 2 === 0
  const row = Math.floor(t.indexOf(0) / n)
  return (inv + (n - row)) % 2 === 1 // blank row counted from the bottom (1-based) matches parity rule for goal blank at bottom-right
}
const makeSlide = (n) => {
  for (;;) {
    const t = shuffle([...Array(n * n).keys()])
    if (solvable(t, n) && t.some((v, i) => v !== (i + 1) % (n * n))) return t
  }
}
function Slide({ report }) {
  const [n, setN] = useState(0)
  const [t, setT] = useState([])
  const [moves, setMoves] = useState(0)
  const goal = (arr) => arr.every((v, i) => v === (i + 1) % (arr.length))
  if (!n) return <LevelPick levels={['3 x 3', '4 x 4', '5 x 5']} onPick={(i) => { setN(i + 3); setT(makeSlide(i + 3)) }} />
  const won = goal(t)
  const tap = (i) => {
    if (won) return
    const z = t.indexOf(0), r = Math.floor(i / n), c = i % n, zr = Math.floor(z / n), zc = z % n
    if (Math.abs(r - zr) + Math.abs(c - zc) !== 1) return
    const nt = [...t]
    ;[nt[i], nt[z]] = [nt[z], nt[i]]
    setT(nt)
    setMoves(moves + 1)
    if (goal(nt)) report?.(moves + 1)
  }
  return (
    <div className="stack">
      <Stat items={[['Moves', moves]]} />
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${n},1fr)`, gap: 5, width: '100%', maxWidth: 360, alignSelf: 'center' }}>
        {t.map((v, i) => <button key={i} onClick={() => tap(i)} style={{ aspectRatio: '1', border: 0, borderRadius: 10, background: v ? (v === i + 1 ? '#2f7a4f' : '#3a4a8a') : 'transparent', color: '#fff', fontWeight: 900, fontSize: n > 4 ? '1.2rem' : '1.7rem', cursor: 'pointer' }}>{v || ''}</button>)}
      </div>
      {won && <div className="card center pop"><h3>Solved in {moves} moves 🎉</h3></div>}
      <button className="btn ghost" onClick={() => { setN(0); setMoves(0) }}>New puzzle</button>
    </div>
  )
}
export const slide = { id: 'slide', Solo: Slide }

/* ---------------- Mastermind ---------------- */
const MC = ['#e5383b', '#f2b705', '#27ae60', '#2f80ed', '#9b51e0', '#ff8c42']
export const feedback = (code, guess) => {
  let black = 0
  const cc = {}, gc = {}
  code.forEach((c, i) => { if (c === guess[i]) black++; else { cc[c] = (cc[c] || 0) + 1; gc[guess[i]] = (gc[guess[i]] || 0) + 1 } })
  let white = 0
  Object.keys(gc).forEach((k) => (white += Math.min(gc[k], cc[k] || 0)))
  return [black, white]
}
function Mastermind({ report }) {
  const [code, setCode] = useState(() => Array.from({ length: 4 }, () => Math.floor(Math.random() * 6)))
  const [rows, setRows] = useState([])
  const [cur, setCur] = useState([-1, -1, -1, -1])
  const won = rows.length && rows[rows.length - 1][1][0] === 4
  const over = won || rows.length >= 10
  const cycle = (i) => setCur(cur.map((v, k) => (k === i ? (v + 1) % 6 : v)))
  const dot = (c, size = 40, onClick) => <button onClick={onClick} style={{ width: size, height: size, borderRadius: '50%', border: '2px solid #33407a', background: c >= 0 ? MC[c] : '#0e1429', padding: 0, cursor: onClick ? 'pointer' : 'default' }} />
  return (
    <div className="stack">
      <div className="card">
        {rows.map(([g, [b, w]], i) => (
          <div className="row" key={i}>
            <span style={{ display: 'flex', gap: 6 }}>{g.map((c, k) => <span key={k}>{dot(c, 28)}</span>)}</span>
            <span>{'⚫'.repeat(b)}{'⚪'.repeat(w)}{!b && !w ? '-' : ''}</span>
          </div>
        ))}
        {rows.length === 0 && <p className="muted">Tap the circles to choose colors, then Check.</p>}
      </div>
      {over ? (
        <div className="card center pop">
          <h3>{won ? `Cracked in ${rows.length}! 🎉` : 'Out of guesses. The code was:'}</h3>
          {!won && <div className="hrow">{code.map((c, i) => <span key={i}>{dot(c)}</span>)}</div>}
          <button className="btn" onClick={() => { setCode(Array.from({ length: 4 }, () => Math.floor(Math.random() * 6))); setRows([]); setCur([-1, -1, -1, -1]) }}>New code</button>
        </div>
      ) : (
        <div className="card center">
          <p className="muted">Guess {rows.length + 1} of 10 · ⚫ right color and place, ⚪ right color wrong place</p>
          <div className="hrow">{cur.map((c, i) => <span key={i}>{dot(c, 48, () => cycle(i))}</span>)}</div>
          <button className="btn" disabled={cur.includes(-1)} onClick={() => { const fb = feedback(code, cur); setRows([...rows, [cur, fb]]); setCur([...cur]); if (fb[0] === 4) report?.(rows.length + 1) }}>Check</button>
        </div>
      )}
    </div>
  )
}
export const mastermind = { id: 'mastermind', Solo: Mastermind }

/* ---------------- Simon ---------------- */
const PADS = ['#e5383b', '#27ae60', '#f2b705', '#2f80ed']
const FREQ = [262, 330, 392, 523]
let actx
const beep = (i, ms = 250) => {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)()
    const o = actx.createOscillator(), gn = actx.createGain()
    o.frequency.value = FREQ[i]
    o.type = 'sine'
    gn.gain.value = 0.15
    o.connect(gn)
    gn.connect(actx.destination)
    o.start()
    o.stop(actx.currentTime + ms / 1000)
  } catch {}
}
function Simon({ report }) {
  const [seq, setSeq] = useState([])
  const [lit, setLit] = useState(-1)
  const [phase, setPhase] = useState('idle')
  const [pos, setPos] = useState(0)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const play = (s) => {
    setPhase('show')
    s.forEach((p, i) => {
      timers.current.push(setTimeout(() => { setLit(p); beep(p) }, 700 + i * 650))
      timers.current.push(setTimeout(() => setLit(-1), 700 + i * 650 + 400))
    })
    timers.current.push(setTimeout(() => { setPhase('input'); setPos(0) }, 700 + s.length * 650))
  }
  const start = () => { const s = [Math.floor(Math.random() * 4)]; setSeq(s); play(s) }
  const tap = (i) => {
    if (phase !== 'input') return
    beep(i, 150)
    setLit(i)
    setTimeout(() => setLit(-1), 150)
    if (seq[pos] !== i) { setPhase('over'); report?.(seq.length - 1); return }
    if (pos + 1 === seq.length) {
      const s = [...seq, Math.floor(Math.random() * 4)]
      setSeq(s)
      setPhase('wait')
      timers.current.push(setTimeout(() => play(s), 500))
    } else setPos(pos + 1)
  }
  return (
    <div className="stack">
      <p className="center big small">{phase === 'show' ? 'Watch...' : phase === 'input' ? 'Your turn!' : phase === 'over' ? `Game over. Rounds cleared: ${seq.length - 1}` : phase === 'idle' ? 'Press Start' : ''}</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: '100%', maxWidth: 320, alignSelf: 'center' }}>
        {PADS.map((c, i) => <button key={i} onClick={() => tap(i)} style={{ aspectRatio: '1', border: 0, borderRadius: 24, background: c, opacity: lit === i ? 1 : 0.4, filter: lit === i ? 'brightness(1.4)' : 'none', transform: lit === i ? 'scale(1.04)' : 'none', transition: 'all .08s' }} />)}
      </div>
      {(phase === 'idle' || phase === 'over') && <button className="btn" onClick={start}>{phase === 'over' ? 'Try again' : 'Start'}</button>}
      <p className="muted center small">Round {Math.max(seq.length, 0)}</p>
    </div>
  )
}
export const simon = { id: 'simon', Solo: Simon }

/* ---------------- Reaction Time ---------------- */
function Reaction({ report }) {
  const [st, setSt] = useState('idle') // idle, wait, go, early, result
  const [ms, setMs] = useState(0)
  const [hist, setHist] = useState([])
  const t = useRef(0), to = useRef(0)
  useEffect(() => () => clearTimeout(to.current), [])
  const click = () => {
    if (st === 'idle' || st === 'early' || st === 'result') {
      setSt('wait')
      to.current = setTimeout(() => { t.current = performance.now(); setSt('go') }, 1500 + Math.random() * 3500)
    } else if (st === 'wait') {
      clearTimeout(to.current)
      setSt('early')
    } else if (st === 'go') {
      const d = Math.round(performance.now() - t.current)
      setMs(d)
      setHist((h) => [...h, d].slice(-5))
      report?.(d)
      setSt('result')
    }
  }
  const bg = { idle: '#2f80ed', wait: '#c0392b', go: '#27ae60', early: '#2f80ed', result: '#2f80ed' }[st]
  const txt = { idle: 'Tap to start', wait: 'Wait for green...', go: 'TAP NOW!', early: 'Too soon! Tap to try again', result: `${ms} ms. Tap to go again` }[st]
  return (
    <div className="stack">
      <button onClick={click} style={{ background: bg, color: '#fff', border: 0, borderRadius: 22, height: 280, fontSize: '1.6rem', fontWeight: 900, cursor: 'pointer' }}>{txt}</button>
      {hist.length > 0 && <div className="card"><p className="muted">Last tries: {hist.join(' ms, ')} ms</p><p className="muted">Average: {Math.round(hist.reduce((a, b) => a + b, 0) / hist.length)} ms</p></div>}
    </div>
  )
}
export const reaction = { id: 'reaction', Solo: Reaction }

/* ---------------- Number Guessing ---------------- */
function NumGuess({ report }) {
  const [max, setMax] = useState(0)
  const [secret, setSecret] = useState(0)
  const [log, setLog] = useState([])
  const [val, setVal] = useState('')
  if (!max) return <LevelPick levels={['1 to 100', '1 to 1000']} onPick={(i) => { const m = i ? 1000 : 100; setMax(m); setSecret(1 + Math.floor(Math.random() * m)) }} />
  const won = log.length && log[log.length - 1][1] === 0
  const go = () => {
    const n = parseInt(val, 10)
    if (!n || n < 1 || n > max) return
    const r = n === secret ? 0 : n < secret ? 1 : -1
    setLog([...log, [n, r]])
    setVal('')
    if (!r) report?.(log.length + 1)
  }
  return (
    <div className="stack">
      <div className="card center">
        <p className="muted">I am thinking of a number from 1 to {max}.</p>
        {won ? <><h3>Got it in {log.length}! 🎉</h3><button className="btn" onClick={() => { setSecret(1 + Math.floor(Math.random() * max)); setLog([]) }}>Play again</button></> : (
          <div className="hrow"><input className="input" inputMode="numeric" value={val} placeholder="Your guess" onChange={(e) => setVal(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && go()} /><button className="btn small" onClick={go}>Guess</button></div>
        )}
      </div>
      <div className="card">{[...log].reverse().map(([n, r], i) => <div className="row" key={i}><b>{n}</b><span>{r === 0 ? '✅ correct' : r > 0 ? '⬆️ higher' : '⬇️ lower'}</span></div>)}{!log.length && <p className="muted">No guesses yet.</p>}</div>
      <button className="btn ghost" onClick={() => { setMax(0); setLog([]) }}>Change range</button>
    </div>
  )
}
export const numguess = { id: 'numguess', Solo: NumGuess }
