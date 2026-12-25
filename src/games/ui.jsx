import { nameOf } from '../util.js'

export function Scoreboard({ players, scores, title = 'Scores' }) {
  const rows = [...players].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0))
  return (
    <div className="card">
      <h3>{title}</h3>
      {rows.map((p, i) => (
        <div className="row" key={p.id}>
          <span>
            {i === 0 && (scores[p.id] || 0) > 0 ? '👑 ' : ''}
            {p.name}
          </span>
          <b>{scores[p.id] || 0}</b>
        </div>
      ))}
    </div>
  )
}

export function PlayerPicker({ players, me, selected, onPick, disabled, includeSelf = false, extra }) {
  return (
    <div className="picker">
      {players
        .filter((p) => includeSelf || p.id !== me)
        .map((p) => (
          <button key={p.id} disabled={disabled} className={'chip' + (selected === p.id ? ' on' : '')} onClick={() => onPick(p.id)}>
            {p.name}
          </button>
        ))}
      {extra}
    </div>
  )
}

export const Names = ({ players, ids }) => ids.map((i) => nameOf(players, i)).join(', ')
