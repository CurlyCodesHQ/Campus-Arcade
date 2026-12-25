import { useState, useEffect, useRef } from 'react'
import { shuffle, nameOf } from '../util.js'
import { SoundToggle, VictoryOverlay, sfx } from '../anim.jsx'

const COLORS = ['R', 'Y', 'G', 'B']
const CNAME = { R: 'Red', Y: 'Yellow', G: 'Green', B: 'Blue' }
const LABEL = { S: '⊘', R: '⇄', D2: '+2', W: '★', W4: '+4', D4: '+4', DA: 'All', SE: '⊘⊘', WR4: '⇄+4', W6: '+6', W10: '+10', RT: '🎰' }
const DRAWVAL = { D2: 2, D4: 4, WR4: 4, W6: 6, W10: 10 }
const MERCY = 25

const SW = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' }
const MiniCards = ({ n }) => (
  <svg viewBox="0 0 40 40" className="uico">
    {Array.from({ length: n }).map((_, i) => {
      const t = n === 2 ? [-1, 1][i] : [-1.5, -0.5, 0.5, 1.5][i]
      return <rect key={i} x={12 + t * 4.5} y={9 + Math.abs(t) * 1.5} width="15" height="21" rx="3" fill={['#e5383b', '#f2b705', '#27ae60', '#2f80ed'][i % 4]} stroke="#fff" strokeWidth="1.6" transform={`rotate(${t * 9} 20 20)`} />
    })}
  </svg>
)
const Icon = ({ v }) => {
  if (v === 'S') return <svg viewBox="0 0 40 40" className="uico"><circle cx="20" cy="20" r="12" {...SW} strokeWidth="4.5" /><path d="M11.5 28.5 28.5 11.5" {...SW} strokeWidth="4.5" /></svg>
  if (v === 'SE') return <svg viewBox="0 0 40 40" className="uico"><circle cx="15" cy="20" r="9" {...SW} strokeWidth="3.4" /><path d="M8.6 26.4 21.4 13.6" {...SW} strokeWidth="3.4" /><circle cx="26" cy="20" r="9" {...SW} strokeWidth="3.4" /><path d="M19.6 26.4 32.4 13.6" {...SW} strokeWidth="3.4" /></svg>
  if (v === 'R' || v === 'WR4') return <svg viewBox="0 0 40 40" className="uico"><path d="M9 16h20M23 9l7 7-7 7" {...SW} strokeWidth="4" /><path d="M31 25H11M17 18l-7 7 7 7" {...SW} strokeWidth="4" /></svg>
  if (v === 'DA') return <svg viewBox="0 0 40 40" className="uico"><rect x="6" y="14" width="14" height="19" rx="3" fill="currentColor" opacity=".45" /><rect x="13" y="9" width="14" height="19" rx="3" fill="currentColor" opacity=".7" /><rect x="20" y="6" width="14" height="19" rx="3" fill="currentColor" /></svg>
  if (v === 'RT') return <svg viewBox="0 0 40 40" className="uico"><circle cx="20" cy="20" r="14" fill="#fff" stroke="#222" strokeWidth="2" />{[['#e5383b', 0], ['#f2b705', 90], ['#27ae60', 180], ['#2f80ed', 270]].map(([c, a]) => <path key={a} d="M20 20 20 6A14 14 0 0 1 34 20Z" fill={c} transform={`rotate(${a} 20 20)`} />)}<circle cx="20" cy="20" r="3.5" fill="#222" /></svg>
  if (v === 'W') return <svg viewBox="0 0 40 40" className="uico"><circle cx="20" cy="20" r="14" fill="#fff" stroke="#222" strokeWidth="2" />{[['#e5383b', 0], ['#f2b705', 90], ['#27ae60', 180], ['#2f80ed', 270]].map(([c, a]) => <path key={a} d="M20 20 20 6A14 14 0 0 1 34 20Z" fill={c} transform={`rotate(${a} 20 20)`} />)}</svg>
  return null
}
// Our own card face: corner indices, tilted white oval, big center symbol, gloss.
const Face = ({ v }) => {
  const num = /^[0-9]$/.test(v)
  const draw = DRAWVAL[v]
  const tag = draw ? '+' + draw : null
  const center = num ? <span className="unum">{v}</span> : draw && v !== 'WR4' ? (
    <span className="ustack"><MiniCards n={v === 'D2' ? 2 : 4} /><b>+{draw}</b></span>
  ) : v === 'WR4' ? <span className="ustack"><Icon v="R" /><b>+4</b></span> : v === 'W4' ? <span className="ustack"><MiniCards n={4} /><b>+4</b></span> : <Icon v={v} />
  const corner = num ? v : tag || (v === 'S' ? '⊘' : v === 'R' ? '⇄' : v === 'DA' ? 'ALL' : v === 'SE' ? '⊘⊘' : v === 'W4' ? '+4' : '')
  const cornerEl = v === 'W' || v === 'RT' ? <i className="ucq" /> : <em>{v === 'S' ? <svg viewBox="0 0 40 40" width="11" height="11"><circle cx="20" cy="20" r="13" {...SW} strokeWidth="6" /><path d="M11 29 29 11" {...SW} strokeWidth="6" /></svg> : v === 'R' ? <svg viewBox="0 0 40 40" width="12" height="12"><path d="M7 15h24M24 7l8 8-8 8" {...SW} strokeWidth="6" /><path d="M33 27H9M16 19l-8 8 8 8" {...SW} strokeWidth="6" /></svg> : corner}</em>
  return (
    <>
      <span className="upat" />
      <span className="uoval" />
      <span className="ucorner tl">{cornerEl}</span>
      <span className="ucorner br">{cornerEl}</span>
      <span className="ucenter">{center}</span>
      <span className="ugloss" />
    </>
  )
}

const buildDeck = (mode) => {
  let id = 0
  const deck = []
  const add = (c, v, n = 1) => { for (let k = 0; k < n; k++) deck.push({ id: id++, c, v }) }
  if (mode === 'nomercy') {
    for (const c of COLORS) {
      for (let n = 0; n <= 9; n++) add(c, String(n), 2)
      add(c, 'S', 2); add(c, 'R', 2); add(c, 'D2', 4); add(c, 'D4', 2); add(c, 'DA', 2); add(c, 'SE', 2)
    }
    add('W', 'WR4', 8); add('W', 'W6', 8); add('W', 'W10', 8); add('W', 'RT', 8)
    return shuffle(deck)
  }
  for (const c of COLORS) {
    add(c, '0')
    for (let n = 1; n <= 9; n++) add(c, String(n), 2)
    for (const v of ['S', 'R', 'D2']) add(c, v, 2)
  }
  add('W', 'W', 4); add('W', 'W4', 4)
  return shuffle(deck)
}

const drawCards = (s, pid, n) => {
  for (let i = 0; i < n; i++) {
    if (!s.deck.length) {
      const top = s.discard.pop()
      s.deck = shuffle([...s.discard, ...s.aside])
      s.aside = []
      s.discard = [top]
    }
    if (!s.deck.length) return
    s.hands[pid].push(s.deck.pop())
    if (s.mode === 'nomercy' && s.hands[pid].length >= MERCY) return
  }
}

const playable = (s, card) => {
  if (s.roulette) return false
  if (s.pending) return DRAWVAL[card.v] !== undefined && DRAWVAL[card.v] >= s.pending.last
  const top = s.discard[s.discard.length - 1]
  return card.c === 'W' || card.c === s.color || card.v === top.v
}

const nextIdx = (s, steps = 1) => {
  const n = s.order.length
  return (((s.turn + s.dir * steps) % n) + n) % n
}

// Knock out anyone at 25+ cards, then hand the turn to nextId (or the next survivor in play direction).
const settle = (s, nextId, players, notes) => {
  const old = s.order
  const out = s.mode === 'nomercy' ? old.filter((p) => s.hands[p].length >= MERCY) : []
  if (out.length) {
    for (const p of out) {
      s.aside.push(...s.hands[p])
      s.hands[p] = []
      s.out.push(p)
      notes.push(`${nameOf(players, p)} hit ${MERCY} cards and is OUT`)
    }
    let i = old.indexOf(nextId)
    let guard = 0
    while (out.includes(old[i]) && guard++ < old.length) i = (((i + s.dir) % old.length) + old.length) % old.length
    nextId = old[i]
    s.order = old.filter((p) => !out.includes(p))
    if (s.order.length === 1) {
      s.winner = s.order[0]
      notes.push(`${nameOf(players, s.winner)} is the last one standing`)
      return
    }
  }
  s.turn = s.order.indexOf(nextId)
  s.drew = null
}

const MODES = {
  standard: { name: 'Standard', desc: 'Classic rules.' },
  nomercy: { name: 'No Mercy', desc: 'Stacking draws, brutal cards, 25-card knockout.' },
}

export const uno = {
  id: 'uno',
  name: 'Uno',
  emoji: '🃏',
  min: 2,
  max: 10,
  blurb: 'Match colors and numbers, dump your hand first. Standard or No Mercy mode.',
  modes: MODES,
  rulesByMode: {
    standard:
      'Everyone starts with 7 cards. On your turn play a card that matches the top card by color or by number/symbol, or play a wild. If you cannot play, draw one card: play it if you can, otherwise your turn passes. Skip jumps the next player, Reverse flips direction, +2 makes the next player draw 2 and lose a turn, Wild lets you pick the color, Wild +4 does that and makes the next player draw 4. First to empty their hand wins.',
    nomercy:
      'Same matching as standard, but meaner. Draw cards stack: when hit with +2/+4/+6/+10 you can pass it on with a draw card of equal or higher value, and the total grows until someone takes it. If you cannot play you keep drawing until you get a playable card, and you must play it. A 7 makes you swap hands with a player you choose. A 0 passes everyone\'s hand along in the play direction. All (discard all) dumps every card of its color from your hand. Skip Everyone gives you another turn. Wild Reverse +4 reverses and hits the next player with 4. Wild +6 and +10 hit with 6 and 10. Wild Roulette: the next player picks a color, then draws until they get it. Reach 25 cards and you are knocked out. Last player standing wins, or empty your hand first.',
  },
  get rules() {
    return this.rulesByMode.standard + '  (No Mercy mode: ' + this.rulesByMode.nomercy + ')'
  },
  start(players, mode = 'standard') {
    if (!MODES[mode]) mode = 'standard'
    const s = { mode, deck: buildDeck(mode), discard: [], aside: [], out: [], hands: {}, order: players.map((p) => p.id), turn: 0, dir: 1, color: 'R', drew: null, pending: null, roulette: false, winner: null, log: 'Game on!' }
    players.forEach((p) => {
      s.hands[p.id] = []
      drawCards(s, p.id, 7)
    })
    const i = s.deck.findIndex((c) => /^[0-9]$/.test(c.v))
    const first = s.deck.splice(i, 1)[0]
    s.discard.push(first)
    s.color = first.c
    return s
  },
  act(s, pid, d, players, isHost) {
    if (s.winner || s.order[s.turn] !== pid) return
    const nm = (p) => nameOf(players, p)
    const name = nm(pid)
    const nomercy = s.mode === 'nomercy'
    const notes = []
    const finish = (steps) => {
      const nextId = s.order[nextIdx(s, steps)]
      settle(s, nextId, players, notes)
      if (notes.length) s.log += ' - ' + notes.join('; ')
    }

    // No Mercy: forced responses
    if (s.roulette) {
      if (d.k !== 'roulette' || !COLORS.includes(d.color)) return
      s.color = d.color
      const got = []
      let n = 0
      while (n++ < 300) {
        if (!s.deck.length) {
          const top = s.discard.pop()
          s.deck = shuffle([...s.discard, ...s.aside])
          s.aside = []
          s.discard = [top]
          if (!s.deck.length) break
        }
        const c = s.deck.pop()
        s.hands[pid].push(c)
        got.push(c)
        if (c.c === d.color) break
      }
      s.roulette = false
      s.log = `${name} picked ${CNAME[d.color]} and drew ${got.length} cards`
      finish(1)
      return
    }
    if (d.k === 'take' && s.pending) {
      const n = s.pending.total
      s.pending = null
      drawCards(s, pid, n)
      s.log = `${name} takes the ${n} card penalty`
      finish(1)
      return
    }

    if (d.k === 'play') {
      const hand = s.hands[pid]
      const card = hand.find((c) => c.id === d.id)
      if (!card || !playable(s, card)) return
      if (s.drew !== null && s.drew !== card.id) return
      const isWildColor = card.c === 'W' && card.v !== 'RT'
      if (isWildColor && !COLORS.includes(d.color)) return
      if (nomercy && card.v === '7' && (d.target === pid || !s.order.includes(d.target))) return
      hand.splice(hand.indexOf(card), 1)
      let extra = []
      if (card.v === 'DA' && nomercy) {
        extra = hand.filter((c) => c.c === card.c)
        for (const c of extra) hand.splice(hand.indexOf(c), 1)
        s.discard.push(...extra)
      }
      s.discard.push(card)
      if (card.c !== 'W') s.color = card.c
      else if (isWildColor) s.color = d.color
      const nextPlayer = s.order[nextIdx(s)]
      let msg = `${name} played ${card.c === 'W' ? '' : CNAME[card.c] + ' '}${LABEL[card.v] || card.v}`
      if (isWildColor) msg += ` and chose ${CNAME[s.color]}`
      if (extra.length) msg += ` (dumped ${extra.length} more)`
      s.log = msg
      if (!hand.length) {
        s.winner = pid
        s.log = `${name} wins! 🎉`
        return
      }
      let steps = 1
      const stack = (v) => {
        const val = DRAWVAL[v]
        s.pending = { total: (s.pending ? s.pending.total : 0) + val, last: val }
      }
      if (card.v === 'S') {
        steps = 2
        s.log += ` - ${nm(nextPlayer)} is skipped`
      } else if (card.v === 'R') {
        if (s.order.length === 2) steps = 2
        else s.dir *= -1
        s.log += ' - direction reversed'
      } else if (!nomercy && (card.v === 'D2' || card.v === 'W4')) {
        const n = card.v === 'D2' ? 2 : 4
        drawCards(s, nextPlayer, n)
        steps = 2
        s.log += ` - ${nm(nextPlayer)} draws ${n}`
      } else if (nomercy) {
        if (card.v === 'D2' || card.v === 'D4' || card.v === 'W6' || card.v === 'W10') {
          stack(card.v)
          s.log += ` - penalty is now ${s.pending.total}`
        } else if (card.v === 'WR4') {
          s.dir *= -1
          if (s.order.length === 2) steps = 0
          stack(card.v)
          s.log += ` - reversed, penalty is now ${s.pending.total}`
        } else if (card.v === 'SE') {
          steps = 0
          s.log += ' - everyone else is skipped'
        } else if (card.v === 'RT') {
          s.roulette = true
          s.log += ` - ${nm(nextPlayer)} must pick a color and draw`
        } else if (card.v === '7') {
          const t = d.target
          ;[s.hands[pid], s.hands[t]] = [s.hands[t], s.hands[pid]]
          s.log += ` - swapped hands with ${nm(t)}`
        } else if (card.v === '0') {
          const ord = s.order
          const old = Object.fromEntries(ord.map((p) => [p, s.hands[p]]))
          ord.forEach((p, i) => {
            const from = ord[(((i - s.dir) % ord.length) + ord.length) % ord.length]
            s.hands[p] = old[from]
          })
          s.log += ' - everyone passes their hand along'
        }
      }
      finish(steps)
    } else if (d.k === 'draw' && s.drew === null && !s.pending) {
      if (nomercy) {
        let n = 0
        let got = null
        while (n < 400) {
          drawCards(s, pid, 1)
          n++
          const h = s.hands[pid]
          const c = h[h.length - 1]
          if (h.length >= MERCY || !c) break
          if (playable(s, c)) { got = c; break }
        }
        s.log = `${name} drew ${n} card${n === 1 ? '' : 's'}`
        if (got && s.hands[pid].length < MERCY) {
          s.drew = got.id
          s.log += ' and must play the last one'
        } else finish(1)
      } else {
        drawCards(s, pid, 1)
        const card = s.hands[pid][s.hands[pid].length - 1]
        if (card && playable(s, card)) {
          s.drew = card.id
          s.log = `${name} drew a card and can play it`
        } else {
          s.log = `${name} drew a card and passed`
          finish(1)
        }
      }
    } else if (d.k === 'pass' && s.drew !== null && !nomercy) {
      s.log = `${name} passed`
      finish(1)
    }
  },
  view(s, pid) {
    return {
      mode: s.mode,
      hand: s.hands[pid] || [],
      top: s.discard[s.discard.length - 1],
      color: s.color,
      turnId: s.order[s.turn],
      dir: s.dir,
      drew: s.drew,
      pending: s.pending,
      roulette: s.roulette,
      out: s.out,
      counts: Object.fromEntries(Object.keys(s.hands).map((i) => [i, s.hands[i].length])),
      deckLeft: s.deck.length,
      winner: s.winner,
      log: s.log,
      order: s.order,
    }
  },
  Board({ v, me, players, send }) {
    const nomercy = v.mode === 'nomercy'
    const myTurn = v.turnId === me && !v.winner
    const imOut = v.out.includes(me)
    const [choosing, setChoosing] = useState(null)
    const prevTop = useRef(v.top?.id)
    useEffect(() => {
      if (prevTop.current !== v.top?.id) {
        prevTop.current = v.top?.id
        sfx.card()
      }
    }, [v.top?.id])
    useEffect(() => {
      if (v.winner) sfx.win()
    }, [v.winner])
    const card = (c, extra = {}) => (
      <button key={c.id} aria-label={`${c.c === 'W' ? '' : CNAME[c.c] + ' '}${LABEL[c.v] || c.v}`} className={`ucard c${c.c} v-${c.v}` + (/^[0-9]$/.test(c.v) ? '' : ' sp') + (extra.dim ? ' dim' : '') + (extra.lift ? ' lift' : '') + (extra.top ? ' top' : '')} onClick={extra.onClick} disabled={extra.disabled}>
        <Face v={c.v} />
      </button>
    )
    const canPlay = (c) => {
      if (!myTurn || v.roulette) return false
      if (v.drew !== null && v.drew !== c.id) return false
      if (v.pending) return DRAWVAL[c.v] !== undefined && DRAWVAL[c.v] >= v.pending.last
      return c.c === 'W' || c.c === v.color || c.v === v.top.v
    }
    const click = (c) => {
      if (c.c === 'W' && c.v !== 'RT') setChoosing({ id: c.id, kind: 'color' })
      else if (nomercy && c.v === '7') setChoosing({ id: c.id, kind: 'target' })
      else send({ k: 'play', id: c.id })
    }
    return (
      <div className="stack">
        <div className="pill turnpulse" key={v.turnId + String(v.winner)}>
          {v.winner ? '🏆 ' + nameOf(players, v.winner) + ' wins!' : imOut ? '💀 You are out' : myTurn ? '👉 Your turn' : `${nameOf(players, v.turnId)}'s turn`} {v.dir === 1 ? '↻' : '↺'}
          {nomercy && <span> · No Mercy</span>}
        </div>
        <div className="seats">
          {Object.keys(v.counts).map((i) => (
            <span key={i} className={'seat' + (i === v.turnId ? ' now' : '')} style={v.out.includes(i) ? { opacity: 0.4, textDecoration: 'line-through' } : null}>
              {nameOf(players, i)} <b>{v.counts[i]}</b>
              {nomercy && !v.out.includes(i) && v.counts[i] >= 20 ? ' ⚠️' : ''}
            </span>
          ))}
        </div>
        <div className="table">
          <div className="pile">
            {card(v.top, { disabled: true, top: true })}
            <span className={'colordot c' + v.color}>{CNAME[v.color]}</span>
          </div>
          <button className="ucard back" aria-label="Draw a card" disabled={!myTurn || v.drew !== null || !!v.pending || v.roulette} onClick={() => send({ k: 'draw' })}>
            <span className="uring" /><span className="uoval" /><span className="uback">ARCADE</span><span className="udraw">DRAW</span>
          </button>
        </div>
        <p className="muted center">{v.log}</p>
        {v.pending && (
          <div className="card center pop">
            <b>💥 Penalty stack: {v.pending.total}</b>
            <p className="muted small">{myTurn ? `Stack a +${v.pending.last} or higher, or take ${v.pending.total}.` : 'Waiting for the next player.'}</p>
            {myTurn && <button className="btn" onClick={() => send({ k: 'take' })}>Take {v.pending.total} cards</button>}
          </div>
        )}
        {v.roulette && myTurn && (
          <div className="card center pop">
            <h3>🎰 Color Roulette</h3>
            <p className="muted small">Pick a color. You draw until you get that color.</p>
            <div className="hrow">
              {COLORS.map((c) => (
                <button key={c} className={`pcard c${c}`} onClick={() => send({ k: 'roulette', color: c })}>
                  <span>{CNAME[c][0]}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {myTurn && v.drew !== null && !nomercy && <button className="btn ghost" onClick={() => send({ k: 'pass' })}>Keep it, pass turn</button>}
        {choosing && choosing.kind === 'color' && (
          <div className="card center pop">
            <h3>Pick a color</h3>
            <div className="hrow">
              {COLORS.map((c) => (
                <button key={c} className={`pcard c${c}`} onClick={() => { send({ k: 'play', id: choosing.id, color: c }); setChoosing(null) }}>
                  <span>{CNAME[c][0]}</span>
                </button>
              ))}
            </div>
            <button className="btn ghost" onClick={() => setChoosing(null)}>Cancel</button>
          </div>
        )}
        {choosing && choosing.kind === 'target' && (
          <div className="card center pop">
            <h3>Swap hands with who?</h3>
            <div className="hrow">
              {v.order.filter((i) => i !== me).map((i) => (
                <button key={i} className="btn" onClick={() => { send({ k: 'play', id: choosing.id, target: i }); setChoosing(null) }}>
                  {nameOf(players, i)} ({v.counts[i]})
                </button>
              ))}
            </div>
            <button className="btn ghost" onClick={() => setChoosing(null)}>Cancel</button>
          </div>
        )}
        <div className="hand">
          {v.hand.map((c) => card(c, { dim: !canPlay(c), lift: canPlay(c), onClick: () => click(c), disabled: !canPlay(c) }))}
        </div>
        <div className="hrow"><SoundToggle /></div>
        <VictoryOverlay show={!!v.winner} title={v.winner === me ? 'You win! 🏆' : v.winner ? nameOf(players, v.winner) + ' wins! 🏆' : ''} sub="Uno" />
      </div>
    )
  },
}
