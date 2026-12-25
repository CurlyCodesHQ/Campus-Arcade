import { useState } from 'react'
import { meta } from './registry.js'

export function HowBody({ id, mode }) {
  const m = meta(id)
  const h = m?.how
  if (!h) return null
  const extra = mode && m.modeHow?.[mode]
  return (
    <div className="howto">
      <p><b>Goal:</b> {h.goal}</p>
      <ol>
        {h.steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      {extra && <p><b>{m.modes[mode].name} mode:</b> {extra}</p>}
      {h.tips && h.tips.length > 0 && (
        <>
          <p><b>Tips</b></p>
          <ul>
            {h.tips.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </>
      )}
    </div>
  )
}

// Small "? How to play" button that opens the written tutorial on top of the game.
export function HowButton({ id, mode }) {
  const [open, setOpen] = useState(false)
  const m = meta(id)
  if (!m?.how) return <span />
  return (
    <>
      <button className="btn small ghost" onClick={() => setOpen(true)}>📖 How to play</button>
      {open && (
        <div className="modal" onClick={() => setOpen(false)}>
          <div className="card pop sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{m.emoji} {m.name}: how to play</h3>
            <HowBody id={id} mode={mode} />
            <button className="btn" onClick={() => setOpen(false)}>Got it</button>
          </div>
        </div>
      )}
    </>
  )
}
