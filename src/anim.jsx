// Shared animation + sound system for every game on Campus Arcade.
// One design language: dice that tumble and land, pieces that walk their path,
// captures that burst, turns that pulse, wins that rain confetti.
//
// Rules this system lives by:
//  - Game logic owns the truth. These components only REVEAL results, they
//    never create or change them.
//  - transform/opacity only, so phones hold 60fps and nothing shifts layout.
//  - Everything degrades to instant when the OS asks for reduced motion.
import { useState, useEffect, useRef } from 'react'

/* ================= reduced motion ================= */
export function useReducedMotion() {
  const [rm, setRm] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const h = () => setRm(mq.matches)
    mq.addEventListener?.('change', h)
    return () => mq.removeEventListener?.('change', h)
  }, [])
  return rm
}

export const usePrev = (v) => {
  const r = useRef(v)
  useEffect(() => {
    r.current = v
  }, [v])
  return r.current
}

/* ================= GameSoundManager =================
   Tiny WebAudio synth - no audio files, nothing to download. Sounds only ever
   play after a user gesture (the context resumes on the first call). Mute is
   remembered on the device. */
let actx = null
const MUTE_KEY = 'pp-muted'
export const isMuted = () => {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}
const muteListeners = new Set()
export const setMuted = (m) => {
  try {
    localStorage.setItem(MUTE_KEY, m ? '1' : '0')
  } catch {}
  muteListeners.forEach((f) => f(m))
}
export const useMuted = () => {
  const [m, setM] = useState(isMuted)
  useEffect(() => {
    const f = (v) => setM(v)
    muteListeners.add(f)
    return () => muteListeners.delete(f)
  }, [])
  return [m, setMuted]
}

function ac() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)()
  if (actx.state === 'suspended') actx.resume().catch(() => {})
  return actx
}
function blip({ f = 440, t = 0.08, type = 'sine', g = 0.12, slide = 0, delay = 0 }) {
  if (isMuted()) return
  try {
    const a = ac()
    const o = a.createOscillator()
    const gn = a.createGain()
    const at = a.currentTime + delay
    o.type = type
    o.frequency.setValueAtTime(f, at)
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + t)
    gn.gain.setValueAtTime(g, at)
    gn.gain.exponentialRampToValueAtTime(0.001, at + t)
    o.connect(gn).connect(a.destination)
    o.start(at)
    o.stop(at + t + 0.02)
  } catch {}
}
export const sfx = {
  dice: () => [220, 310, 400].forEach((f, i) => blip({ f, t: 0.05, type: 'square', g: 0.07, delay: i * 0.09 })),
  diceLand: () => blip({ f: 520, t: 0.11, type: 'triangle', g: 0.11, slide: 880 }),
  move: () => blip({ f: 620, t: 0.04, type: 'sine', g: 0.05 }),
  place: () => blip({ f: 500, t: 0.06, type: 'triangle', g: 0.09, slide: 740 }),
  capture: () => blip({ f: 320, t: 0.2, type: 'sawtooth', g: 0.11, slide: 110 }),
  home: () => [660, 880].forEach((f, i) => blip({ f, t: 0.1, g: 0.1, delay: i * 0.1 })),
  win: () => [523, 659, 784, 1046].forEach((f, i) => blip({ f, t: 0.16, g: 0.11, delay: i * 0.12 })),
  card: () => blip({ f: 880, t: 0.035, type: 'triangle', g: 0.05 }),
  nope: () => blip({ f: 170, t: 0.12, type: 'square', g: 0.07 }),
}

export function SoundToggle({ style }) {
  const [m, setM] = useMuted()
  return (
    <button className="sndbtn" style={style} onClick={() => setM(!m)} aria-label={m ? 'Turn sounds on' : 'Mute sounds'} title={m ? 'Sounds off' : 'Sounds on'}>
      {m ? '🔇' : '🔊'}
    </button>
  )
}

/* ================= AnimatedDice =================
   The game logic rolls first and hands us `value`; rollSeq identifies the roll.
   We tumble random faces for ~ms, then LAND on the given value. The face shown
   at the end is always exactly the logic result. */
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
export const DiceFace = ({ n, size = 52 }) => (
  <span className="adface" style={{ width: size, height: size }}>
    {Array.from({ length: 9 }, (_, i) => (
      <i key={i} className={PIPS[n]?.includes(i) ? 'on' : ''} />
    ))}
  </span>
)

export function AnimatedDice({ value, rollSeq, size = 56, ms = 750, sound = true, active = true, onRolling }) {
  const rm = useReducedMotion()
  const [face, setFace] = useState(value || 6)
  const [phase, setPhase] = useState('idle') // idle | rolling | landing
  const seen = useRef(rollSeq)
  const clean = useRef(null)
  useEffect(() => {
    if (rollSeq == null || rollSeq === seen.current || !active) {
      if (value && phase !== 'rolling') setFace(value)
      return
    }
    seen.current = rollSeq
    clean.current?.()
    if (rm || !value) {
      setFace(value || 6)
      setPhase('idle')
      onRolling?.(false)
      return
    }
    setPhase('rolling')
    onRolling?.(true)
    if (sound) sfx.dice()
    const iv = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 75)
    const t1 = setTimeout(() => {
      clearInterval(iv)
      setFace(value)
      setPhase('landing')
      if (sound) sfx.diceLand()
      const t2 = setTimeout(() => {
        setPhase('idle')
        onRolling?.(false)
      }, 380)
      clean.current = () => clearTimeout(t2)
    }, ms)
    clean.current = () => {
      clearInterval(iv)
      clearTimeout(t1)
    }
    return () => clean.current?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollSeq, active])
  return (
    <span className={'adice' + (phase !== 'idle' ? ' ' + phase : '') + (phase === 'landing' ? ' adglow' : '')} aria-live="polite">
      <DiceFace n={face} size={size} />
    </span>
  )
}

/* ================= usePathWalk =================
   Walk pieces to their new cells one step at a time instead of teleporting.
   finalCells: { key: [row, col] }   - where every piece ends up
   paths:      { key: [step, ...] }  - cells to walk through, in order, for the
                                       pieces that moved. A step is [r, c] or
                                       { cell:[r,c], ms, jump } for a long
                                       glide (captures flying home, snakes).
   Pieces without a path entry snap straight to their final cell. */
export function usePathWalk(finalCells, paths, { stepMs = 140, onStep, onLand } = {}) {
  const rm = useReducedMotion()
  const [disp, setDisp] = useState(finalCells)
  const [moving, setMoving] = useState(() => new Set())
  const [stepInfo, setStepInfo] = useState({})
  const dispRef = useRef(finalCells)
  const queues = useRef({})
  const timer = useRef(null)
  const cb = useRef({})
  cb.current = { onStep, onLand }

  useEffect(() => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    const next = { ...dispRef.current }
    for (const k of Object.keys(next)) if (!(k in finalCells)) delete next[k]
    const q = {}
    for (const k of Object.keys(finalCells)) {
      const p = paths[k]
      if (p && p.length && !rm) q[k] = [...p]
      else next[k] = finalCells[k]
    }
    queues.current = q
    dispRef.current = next
    setDisp({ ...next })
    const keys = Object.keys(q)
    if (!keys.length) {
      setMoving(new Set())
      setStepInfo({})
      return
    }
    setMoving(new Set(keys))
    const tick = () => {
      const d = { ...dispRef.current }
      const si = {}
      const landed = []
      let wait = stepMs
      for (const k of Object.keys(queues.current)) {
        const arr = queues.current[k]
        if (!arr || !arr.length) continue
        const step = arr.shift()
        const cell = Array.isArray(step) ? step : step.cell
        d[k] = cell
        const ms = Array.isArray(step) ? stepMs : step.ms || stepMs
        si[k] = { ms, jump: !Array.isArray(step) && !!step.jump }
        if (ms > wait) wait = ms
        cb.current.onStep?.(k)
        if (!arr.length) {
          landed.push(k)
          delete queues.current[k]
        }
      }
      dispRef.current = d
      setDisp({ ...d })
      setStepInfo(si)
      landed.forEach((k) => cb.current.onLand?.(k))
      if (Object.keys(queues.current).length) timer.current = setTimeout(tick, wait)
      else {
        timer.current = null
        setMoving(new Set())
        setStepInfo({})
      }
    }
    timer.current = setTimeout(tick, 40)
    return () => {
      if (timer.current) {
        clearTimeout(timer.current)
        timer.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalCells, paths, rm])
  return { disp, moving, stepInfo, animating: moving.size > 0 }
}

/* One board piece positioned over an NxN grid. Moves with transform only. */
export const Tok = ({ n, cell, dx = 0, dy = 0, scale = 1, ms = 140, jump = false, z = 1, cls = '', style, onTap, children, aria }) => (
  <button
    type="button"
    className={'tok' + (jump ? ' jump' : '') + (cls ? ' ' + cls : '')}
    onClick={onTap}
    aria-label={aria}
    style={{
      width: 100 / n + '%',
      height: 100 / n + '%',
      transform: `translate(${cell[1] * 100 + dx}%, ${cell[0] * 100 + dy}%) scale(${scale})`,
      transitionDuration: ms + 'ms',
      zIndex: z,
      ...style,
    }}
  >
    {children}
  </button>
)

/* ================= one-shot cell effects ================= */
export const Burst = ({ cell, n, ch = '💥' }) => (
  <span
    className="burst"
    style={{ left: ((cell[1] + 0.5) / n) * 100 + '%', top: ((cell[0] + 0.5) / n) * 100 + '%' }}
  >
    {ch}
  </span>
)

/* ================= VictoryOverlay =================
   Confetti rain + banner. Pure CSS particles, pointer-events free. */
const CONF_COLORS = ['#e5383b', '#f2b705', '#27ae60', '#2f80ed', '#a855f7', '#22d3ee', '#ff4d8d']
export function VictoryOverlay({ show, title, sub, children }) {
  const rm = useReducedMotion()
  const [rain, setRain] = useState(false)
  useEffect(() => {
    if (!show) return
    if (rm) return
    setRain(true)
    const t = setTimeout(() => setRain(false), 2800)
    return () => clearTimeout(t)
  }, [show, rm])
  if (!show) return null
  return (
    <div className="voverlay" aria-hidden="true">
      {rain &&
        Array.from({ length: 42 }, (_, i) => (
          <span
            key={i}
            className="confetto"
            style={{
              left: (i * 97) % 100 + '%',
              background: CONF_COLORS[i % CONF_COLORS.length],
              animationDuration: 1.6 + ((i * 37) % 100) / 60 + 's',
              animationDelay: ((i * 53) % 90) / 100 + 's',
              transform: `rotate(${(i * 47) % 360}deg)`,
            }}
          />
        ))}
      {(title || children) && (
        <div className="vbanner">
          {title && <div className="vtitle">{title}</div>}
          {sub && <div className="vsub">{sub}</div>}
          {children}
        </div>
      )}
    </div>
  )
}
