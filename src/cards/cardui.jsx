import { useState } from 'react'
import { PCard, PHand, Backs } from './cards.jsx'

// Hand with tap-to-raise, tap-again-to-play (safe with overlapping cards on a small phone).
export function HandView({ cards, legalIds, onPlay, actionLabel = 'Play', allowAll = false }) {
  const [sel, setSel] = useState(null)
  const ok = (c) => allowAll || (legalIds && legalIds.includes(c.id))
  const selCard = cards.find((c) => c.id === sel)
  return (
    <div>
      <PHand
        cards={cards}
        render={(c) => (
          <PCard
            c={c}
            up={sel === c.id}
            hl={!!legalIds && ok(c) && sel !== c.id}
            dim={!!legalIds && !ok(c)}
            onClick={() => {
              if (!ok(c)) return setSel(null)
              if (sel === c.id) { setSel(null); onPlay(c) } else setSel(c.id)
            }}
          />
        )}
      />
      {selCard && <button className="btn" onClick={() => { setSel(null); onPlay(selCard) }}>{actionLabel} selected card</button>}
    </div>
  )
}

export const LogBox = ({ logs }) => <div className="logbox">{(logs || []).slice(-3).map((l, i) => <div key={i}>{l}</div>)}</div>

export function Seat({ name, now, children }) {
  return <span className={'seat' + (now ? ' now' : '')}>{name}{children}</span>
}
export const ChipNote = () => <p className="chipnote">Play chips and points only. No real money, ever.</p>
export { Backs }
