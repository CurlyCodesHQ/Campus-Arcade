import { useEffect, useRef } from 'react'
import './nk.css'
export const rnd = (n, r = Math.random) => Math.floor(r() * n)
export const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
export const Stat = ({ items }) => <div className="nk-stat">{items.map(([k, v]) => <span key={k}>{k}: {v}</span>)}</div>
export const Pick = ({ levels, onPick, label = 'Pick a level' }) => (
  <div className="card center"><h3>{label}</h3><div className="nk-row">{levels.map((l, i) => <button key={l} className="chip" onClick={() => onPick(i)}>{l}</button>)}</div></div>
)
export const Win = ({ title, sub, children }) => <div className="card center pop nk-win"><h3>{title}</h3>{sub && <p className="muted">{sub}</p>}{children}</div>
export function useLoop(fn) {
  const f = useRef(fn)
  f.current = fn
  useEffect(() => {
    let id, last = performance.now()
    const loop = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; f.current(dt); id = requestAnimationFrame(loop) }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [])
}
export const ptr = (e, cv) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * cv.width, y: ((e.clientY - r.top) / r.height) * cv.height } }
export const COLS = ['#ef4444', '#f59e0b', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899', '#84cc16', '#f97316', '#14b8a6']
