// Original playing-card art: SVG suits, standard pip layouts, J/Q/K portraits, jokers, card back.
import { RANK_LABEL, isRed, SUIT_NAME, RANK_NAME } from './kit.js'

const RED = '#c8102e'
const BLK = '#14161f'
const GOLD = '#d4a017'

export const SuitShape = ({ s, x = 0, y = 0, size = 20, flip = false, color }) => {
  const col = color || (s === 'H' || s === 'D' ? RED : BLK)
  const k = size / 24
  const tf = `translate(${x} ${y}) scale(${k}) ${flip ? 'rotate(180)' : ''}`
  if (s === 'S') return <path transform={tf} fill={col} d="M0 -12 C 3 -7 12 -3 12 3.5 C 12 8 7.5 10 4.2 7.6 C 5 10.5 6 12 8 13.5 L-8 13.5 C -6 12 -5 10.5 -4.2 7.6 C -7.5 10 -12 8 -12 3.5 C -12 -3 -3 -7 0 -12Z" />
  if (s === 'H') return <path transform={tf} fill={col} d="M0 12 C -15 1 -13 -11 -6.2 -11 C -3 -11 -0.6 -9 0 -6.5 C 0.6 -9 3 -11 6.2 -11 C 13 -11 15 1 0 12Z" />
  if (s === 'D') return <path transform={tf} fill={col} d="M0 -13 C 2 -6 6 -2 9.5 0 C 6 2 2 6 0 13 C -2 6 -6 2 -9.5 0 C -6 -2 -2 -6 0 -13Z" />
  return (
    <g transform={tf} fill={col}>
      <circle cx="0" cy="-6.5" r="5.6" />
      <circle cx="-6.6" cy="3" r="5.6" />
      <circle cx="6.6" cy="3" r="5.6" />
      <path d="M-1.4 2 C -1.4 8 -3 11 -5.2 13.5 L5.2 13.5 C 3 11 1.4 8 1.4 2Z" />
      <circle cx="0" cy="1" r="4" />
    </g>
  )
}

// pip positions on a 100x140 card: columns 30/50/70, rows spaced between 32 and 108
const L = 35, M = 50, R = 65
const T = 34, B = 106
const row = (n) => T + ((B - T) * n) / 6
const PIPS = {
  2: [[M, T], [M, B]],
  3: [[M, T], [M, 70], [M, B]],
  4: [[L, T], [R, T], [L, B], [R, B]],
  5: [[L, T], [R, T], [M, 70], [L, B], [R, B]],
  6: [[L, T], [R, T], [L, 70], [R, 70], [L, B], [R, B]],
  7: [[L, T], [R, T], [M, row(1.5)], [L, 70], [R, 70], [L, B], [R, B]],
  8: [[L, T], [R, T], [M, row(1.5)], [L, 70], [R, 70], [M, row(4.5)], [L, B], [R, B]],
  9: [[L, T], [R, T], [L, row(2)], [R, row(2)], [M, 70], [L, row(4)], [R, row(4)], [L, B], [R, B]],
  10: [[L, T], [R, T], [M, row(1)], [L, row(2)], [R, row(2)], [L, row(4)], [R, row(4)], [M, row(5)], [L, B], [R, B]],
}

// Court cards: original vector portraits (half figure, drawn twice, rotated).
function Court({ r, s }) {
  const suitCol = s === 'H' || s === 'D' ? RED : BLK
  const robe = s === 'H' || s === 'D' ? '#e8506a' : '#3a56b8'
  const skin = '#f6d3b0'
  const Half = (
    <g>
      {/* robe */}
      <path d="M18 62 C 20 46 34 42 50 42 C 66 42 80 46 82 62 L82 70 L18 70Z" fill={robe} stroke={BLK} strokeWidth="1" />
      <path d="M40 42 L50 56 L60 42" fill="#fff" stroke={BLK} strokeWidth=".8" />
      <path d="M18 62 H82" stroke={GOLD} strokeWidth="3" />
      {r === 13 && <path d="M23 52 L23 66 M77 52 L77 66" stroke="#fff" strokeWidth="2" opacity=".6" />}
      {/* neck + face */}
      <rect x="45" y="36" width="10" height="9" fill={skin} />
      <ellipse cx="50" cy="29" rx="11" ry="12.5" fill={skin} stroke={BLK} strokeWidth="1" />
      <circle cx="45.6" cy="28" r="1.3" fill={BLK} />
      <circle cx="54.4" cy="28" r="1.3" fill={BLK} />
      <path d="M46 35 Q50 37.5 54 35" stroke="#8a3b2b" strokeWidth="1.2" fill="none" />
      {r === 13 && <path d="M39 31 C 40 44 60 44 61 31 C 58 37 42 37 39 31Z" fill="#7a4a21" />}
      {r === 12 && <path d="M38 24 C 36 38 38 44 41 46 L42 28Z M62 24 C 64 38 62 44 59 46 L58 28Z" fill="#a3591f" stroke={BLK} strokeWidth=".6" />}
      {r === 11 && <path d="M38 26 C 38 14 62 14 62 26 C 58 21 42 21 38 26Z" fill="#7a4a21" />}
      {/* headwear */}
      {r === 13 && (
        <g>
          <path d="M37 19 L39 6 L45 13 L50 3 L55 13 L61 6 L63 19Z" fill={GOLD} stroke={BLK} strokeWidth="1" />
          <circle cx="50" cy="5" r="2" fill={RED} /><circle cx="39" cy="7" r="1.6" fill={RED} /><circle cx="61" cy="7" r="1.6" fill={RED} />
        </g>
      )}
      {r === 12 && (
        <g>
          <path d="M38 19 Q 50 8 62 19 L60 22 H40Z" fill={GOLD} stroke={BLK} strokeWidth="1" />
          <circle cx="50" cy="11" r="2.4" fill={RED} /><circle cx="42" cy="16" r="1.5" fill="#fff" /><circle cx="58" cy="16" r="1.5" fill="#fff" />
        </g>
      )}
      {r === 11 && (
        <g>
          <path d="M36 21 C 38 8 62 8 64 21 L72 18 C 74 10 70 6 66 9 C 60 3 40 3 36 12Z" fill={suitCol === RED ? '#2a9d8f' : '#c2410c'} stroke={BLK} strokeWidth="1" />
          <path d="M64 12 C 74 2 82 6 80 16 C 78 8 72 8 66 14Z" fill="#fff" stroke={BLK} strokeWidth=".7" />
        </g>
      )}
      {/* held item */}
      {r === 13 && <path d="M12 74 L26 40" stroke="#6b4a1f" strokeWidth="3" strokeLinecap="round" />}
      {r === 13 && <path d="M26 40 L22 31 L30 31Z" fill="#c0c7d1" stroke={BLK} strokeWidth=".8" />}
      {r === 12 && <g><circle cx="22" cy="58" r="4.5" fill={suitCol} stroke={BLK} strokeWidth=".6" /><path d="M22 62 L22 70" stroke="#2d7a3a" strokeWidth="2" /></g>}
      {r === 11 && <path d="M14 72 L28 36" stroke="#6b4a1f" strokeWidth="2.6" strokeLinecap="round" />}
      {r === 11 && <path d="M28 36 L24 30 L32 30Z" fill="#c0c7d1" stroke={BLK} strokeWidth=".8" />}
      <SuitShape s={s} x={78} y={57} size={13} />
    </g>
  )
  return (
    <g>
      <rect x="14" y="26" width="72" height="88" rx="6" fill="#fffaf0" stroke={GOLD} strokeWidth="1.4" />
      <rect x="18" y="30" width="64" height="80" rx="4" fill={suitCol === RED ? '#fdecee' : '#eaeefa'} />
      <g transform="translate(11 28) scale(.78 .6)">{Half}</g>
      <g transform="rotate(180 50 70) translate(11 28) scale(.78 .6)">{Half}</g>
      <path d="M18 70 H82" stroke={GOLD} strokeWidth="1" />
    </g>
  )
}

function Joker() {
  return (
    <g>
      <rect x="14" y="26" width="72" height="88" rx="6" fill="#fffaf0" stroke={GOLD} strokeWidth="1.4" />
      <path d="M26 60 L30 36 L40 50 L50 32 L60 50 L70 36 L74 60Z" fill="#7b3fe4" stroke={BLK} strokeWidth="1.2" />
      <circle cx="30" cy="35" r="3.4" fill={GOLD} /><circle cx="50" cy="31" r="3.4" fill={GOLD} /><circle cx="70" cy="35" r="3.4" fill={GOLD} />
      <circle cx="50" cy="74" r="17" fill="#f6d3b0" stroke={BLK} strokeWidth="1.2" />
      <circle cx="44" cy="71" r="2" fill={BLK} /><circle cx="56" cy="71" r="2" fill={BLK} />
      <path d="M41 80 Q50 90 59 80" stroke={RED} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="76" r="3" fill={RED} />
      <path d="M33 92 L50 104 L67 92 L60 112 H40Z" fill="#e8506a" stroke={BLK} strokeWidth="1" />
      <SuitShape s="H" x={20} y={104} size={9} /><SuitShape s="S" x={80} y={104} size={9} /><SuitShape s="D" x={20} y={40} size={9} /><SuitShape s="C" x={80} y={40} size={9} />
    </g>
  )
}

export const cardLabel = (c) => (c.s === 'J' ? 'Joker' : `${RANK_NAME(c.r)} of ${SUIT_NAME[c.s]}`)

export function CardFace({ c }) {
  const joker = c.s === 'J'
  const col = joker ? '#7b3fe4' : isRed(c) ? RED : BLK
  const lab = joker ? 'JOKER' : RANK_LABEL(c.r)
  const pips = !joker && c.r <= 10 ? PIPS[c.r] : null
  const rankSize = lab.length > 1 ? 17 : 21
  return (
    <svg viewBox="0 0 100 140" className="pcsvg" aria-hidden="true">
      <rect x="1" y="1" width="98" height="138" rx="9" fill="#fffdf7" stroke="#c9c2b0" strokeWidth="1.2" />
      <rect x="5" y="5" width="90" height="130" rx="6" fill="none" stroke={col} strokeOpacity=".16" strokeWidth="1" />
      {/* corner indices */}
      {joker ? (
        <g fill={col} fontFamily="Georgia,serif" fontWeight="700" fontSize="9" textAnchor="middle">
          <text transform="translate(12 12) " y="0" x="0" dominantBaseline="hanging" style={{ writingMode: 'vertical-rl' }} fontSize="9" textAnchor="start">JOKER</text>
          <g transform="rotate(180 50 70)"><text x="12" y="12" dominantBaseline="hanging" style={{ writingMode: 'vertical-rl' }} fontSize="9" textAnchor="start">JOKER</text></g>
        </g>
      ) : (
        <>
          <g fill={col} fontFamily="Georgia,'Times New Roman',serif" fontWeight="700" textAnchor="middle">
            <text x="14" y="25" fontSize={rankSize}>{lab}</text>
            <SuitShape s={c.s} x={14} y={36} size={13} />
          </g>
          <g transform="rotate(180 50 70)" fill={col} fontFamily="Georgia,'Times New Roman',serif" fontWeight="700" textAnchor="middle">
            <text x="14" y="25" fontSize={rankSize}>{lab}</text>
            <SuitShape s={c.s} x={14} y={36} size={13} />
          </g>
        </>
      )}
      {joker && <Joker />}
      {!joker && c.r >= 11 && c.r <= 13 && <Court r={c.r} s={c.s} />}
      {pips && pips.map(([x, y], i) => <SuitShape key={i} s={c.s} x={x} y={y} size={18} flip={y > 72} />)}
      {!joker && c.r === 14 && (
        <g>
          <SuitShape s={c.s} x={50} y={70} size={c.s === 'S' ? 52 : 44} />
          <circle cx="50" cy="70" r="33" fill="none" stroke={col} strokeOpacity=".25" strokeWidth="1.2" />
          <circle cx="50" cy="70" r="29" fill="none" stroke={GOLD} strokeOpacity=".5" strokeWidth=".8" strokeDasharray="2 3" />
        </g>
      )}
    </svg>
  )
}

export function CardBack() {
  return (
    <svg viewBox="0 0 100 140" className="pcsvg" aria-hidden="true">
      <defs>
        <pattern id="pcbk" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill="#1d2f6f" />
          <path d="M0 5 H10 M5 0 V10" stroke="#3b57b8" strokeWidth="1" />
          <circle cx="5" cy="5" r="1.6" fill="#f2b705" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="98" height="138" rx="9" fill="#fffdf7" stroke="#c9c2b0" strokeWidth="1.2" />
      <rect x="6" y="6" width="88" height="128" rx="6" fill="url(#pcbk)" stroke="#f2b705" strokeWidth="1.6" />
      <rect x="14" y="14" width="72" height="112" rx="4" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1" />
      <ellipse cx="50" cy="70" rx="22" ry="30" fill="#0f1b4a" stroke="#f2b705" strokeWidth="1.6" />
      <SuitShape s="S" x={50} y={56} size={13} color="#f2b705" />
      <SuitShape s="H" x={50} y={84} size={13} color="#ff6b81" />
      <text x="50" y="72" fontSize="7" fill="#fff" textAnchor="middle" fontFamily="Georgia,serif" fontWeight="700" letterSpacing="1">ARCADE</text>
    </svg>
  )
}

// A single card. `onClick` makes it a button; `dim` greys it, `up` raises it (selected), `hl` is a gold glow (playable).
export function PCard({ c, back, onClick, dim, up, hl, small, tiny, label, className = '' }) {
  const cls = `pc${small ? ' sm' : ''}${tiny ? ' xs' : ''}${dim ? ' dim' : ''}${up ? ' up' : ''}${hl ? ' hl' : ''} ${className}`
  const inner = back ? <CardBack /> : <CardFace c={c} />
  const aria = back ? 'Face-down card' : label || cardLabel(c)
  if (onClick) return <button className={cls} onClick={onClick} aria-label={aria}>{inner}<span className="pcgloss" /></button>
  return <span className={cls} role="img" aria-label={aria}>{inner}<span className="pcgloss" /></span>
}

// Scrolling hand; cards overlap so 13+ fit on a phone while the row can still scroll.
export function PHand({ cards, render }) {
  return <div className={'phand' + (cards.length > 9 ? ' tight' : '')}>{cards.map((c, i) => <span key={c.id ?? i} className="phslot">{render(c, i)}</span>)}</div>
}
export const PRow = ({ cards, small = true }) => (
  <div className="prow">{cards.map((c, i) => <PCard key={c.id ?? i} c={c} small={small} />)}</div>
)
export const Backs = ({ n, max = 7 }) => (
  <span className="backs">{Array.from({ length: Math.min(n, max) }).map((_, i) => <PCard key={i} back tiny />)}{n > max ? <b className="muted"> +{n - max}</b> : null}</span>
)
