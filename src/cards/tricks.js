// Trick-taking engine shared by Call Break, Spades, Hearts and Court Piece (4 seats, 13 cards each).
import { newShuffled, makeSeats, say, runBots, sortHand, seatName, next, rnd, rndPick, cardText, SUIT_NAME } from './kit.js'

export const KINDS = {
  callbreak: { name: 'Call Break', target: 5, rounds: 5 },
  spades: { name: 'Spades', target: 250 },
  hearts: { name: 'Hearts', target: 50 },
  court: { name: 'Court Piece', target: 5 },
}
const isPts = (c) => c.s === 'H' || (c.s === 'S' && c.r === 12)
const hpts = (c) => (c.s === 'H' ? 1 : c.s === 'S' && c.r === 12 ? 13 : 0)
const teamOf = (s, id) => s.seats.findIndex((x) => x.id === id) % 2

export function startTricks(kind, players, mode) {
  const seats = makeSeats(players, 4)
  const s = { kind, seats, scores: Object.fromEntries(seats.map((x) => [x.id, 0])), team: [0, 0], round: 0, logs: [], over: false, phase: 'deal', lastRound: null, bags: [0, 0], dealer: 3 }
  dealRound(s)
  runBots(s, (st) => botStep(st))
  return s
}

function dealRound(s) {
  const deck = newShuffled()
  s.round++
  s.hands = {}
  s.tricksWon = Object.fromEntries(s.seats.map((x) => [x.id, 0]))
  s.pts = Object.fromEntries(s.seats.map((x) => [x.id, 0]))
  s.trick = []
  s.prev = null
  s.broken = false
  s.bids = {}
  s.trump = s.kind === 'callbreak' || s.kind === 'spades' ? 'S' : null
  s.tricksPlayed = 0
  s.dealer = next(s.dealer, 4)
  const first = next(s.dealer, 4)
  if (s.kind === 'court') {
    // player after the dealer sees five cards and names trump, then the rest are dealt
    s.chooser = next(s.dealer, 4, 1)
    s.rest = {}
    s.seats.forEach((x, i) => {
      s.hands[x.id] = sortHand(deck.slice(i * 13, i * 13 + 5), 'S H D C')
      s.rest[x.id] = deck.slice(i * 13 + 5, i * 13 + 13)
    })
    s.turn = s.chooser
    s.phase = 'trump'
    say(s, `Round ${s.round}: ${s.seats[s.chooser].name} picks trump from five cards`)
    return
  }
  s.seats.forEach((x, i) => (s.hands[x.id] = sortHand(deck.slice(i * 13, i * 13 + 13))))
  if (s.kind === 'hearts') {
    const holder = s.seats.findIndex((x) => s.hands[x.id].some((c) => c.s === 'C' && c.r === 2))
    s.turn = holder
    s.phase = 'play'
    say(s, `Round ${s.round}: ${s.seats[holder].name} leads the 2 of clubs`)
  } else {
    s.turn = first
    s.phase = 'bid'
    s.bidder = 0
    say(s, `Round ${s.round}: bidding starts with ${s.seats[first].name}`)
  }
  s.leaderStart = s.turn
}

export function legal(s, id) {
  const hand = s.hands[id]
  if (s.phase !== 'play' || !hand) return []
  const led = s.trick.length ? s.trick[0].card.s : null
  const all = hand.map((c) => c.id)
  if (!led) {
    if (s.kind === 'hearts') {
      if (s.tricksPlayed === 0) return hand.filter((c) => c.s === 'C' && c.r === 2).map((c) => c.id)
      if (!s.broken) {
        const nh = hand.filter((c) => c.s !== 'H')
        if (nh.length) return nh.map((c) => c.id)
      }
    }
    if (s.kind === 'spades' && !s.broken) {
      const ns = hand.filter((c) => c.s !== 'S')
      if (ns.length) return ns.map((c) => c.id)
    }
    return all
  }
  const follow = hand.filter((c) => c.s === led)
  const winner = trickWinner(s)
  const top = s.trick[winner].card
  if (follow.length) {
    if (s.kind === 'callbreak' || s.kind === 'spades' ? false : false) return all
    if (s.kind === 'callbreak') {
      // must beat the current best card of the led suit if able (and nobody has trumped yet)
      if (top.s === led) {
        const higher = follow.filter((c) => c.r > top.r)
        if (higher.length) return higher.map((c) => c.id)
      }
    }
    return follow.map((c) => c.id)
  }
  if (s.kind === 'callbreak') {
    const sp = hand.filter((c) => c.s === 'S')
    if (sp.length) {
      if (top.s === 'S') {
        const higher = sp.filter((c) => c.r > top.r)
        if (higher.length) return higher.map((c) => c.id)
      }
      return sp.map((c) => c.id)
    }
  }
  if (s.kind === 'hearts' && s.tricksPlayed === 0) {
    const safe = hand.filter((c) => !isPts(c))
    if (safe.length) return safe.map((c) => c.id)
  }
  return all
}

export function trickWinner(s) {
  let best = 0
  const tr = s.trump
  s.trick.forEach((t, i) => {
    const b = s.trick[best].card
    const c = t.card
    const led = s.trick[0].card.s
    const beats = c.s === b.s ? c.r > b.r : tr && c.s === tr && b.s !== tr ? true : false
    if (i > 0 && beats && (c.s === led || (tr && c.s === tr))) best = i
  })
  return best
}

export function actTricks(s, pid, d) {
  if (s.over) return
  if (d.k === 'next') {
    if (s.phase === 'done' && !s.over) {
      dealRound(s)
      runBots(s, botStep)
    }
    return
  }
  if (s.seats[s.turn].id !== pid) return
  apply(s, pid, d)
  runBots(s, botStep)
}

function apply(s, pid, d) {
  const name = seatName(s, pid)
  if (s.phase === 'bid' && d.k === 'bid') {
    const max = s.kind === 'callbreak' ? 13 : 13
    const min = s.kind === 'callbreak' ? 1 : 0
    const n = Math.round(Number(d.n))
    if (!(n >= min && n <= max)) return
    s.bids[pid] = n
    say(s, `${name} bids ${n}${s.kind === 'spades' && n === 0 ? ' (nil)' : ''}`)
    s.turn = next(s.turn, 4)
    if (Object.keys(s.bids).length === 4) {
      s.phase = 'play'
      s.turn = s.leaderStart
      say(s, `Bids are in. ${s.seats[s.turn].name} leads`)
    }
  } else if (s.phase === 'trump' && d.k === 'trump') {
    if (!'SHDC'.includes(d.s) || d.s.length !== 1) return
    s.trump = d.s
    s.seats.forEach((x) => (s.hands[x.id] = sortHand([...s.hands[x.id], ...s.rest[x.id]])))
    s.rest = null
    s.phase = 'play'
    s.turn = s.chooser
    say(s, `${name} picked ${SUIT_NAME[d.s]} as trump and leads`)
  } else if (s.phase === 'play' && d.k === 'play') {
    if (!legal(s, pid).includes(d.id)) return
    const hand = s.hands[pid]
    const card = hand.splice(hand.findIndex((c) => c.id === d.id), 1)[0]
    s.trick.push({ id: pid, card })
    if (card.s === 'S' && (s.kind === 'spades' || s.kind === 'hearts')) {
      if (s.kind === 'spades') s.broken = true
    }
    if (card.s === 'S' && s.kind === 'spades' && s.trick[0].card.s !== 'S') s.broken = true
    if (card.s === 'H' && s.kind === 'hearts') s.broken = true
    if (s.kind === 'hearts' && card.s === 'S' && card.r === 12) s.broken = true
    if (s.trick.length < 4) {
      s.turn = next(s.turn, 4)
      return
    }
    const w = trickWinner(s)
    const winId = s.trick[w].id
    s.tricksWon[winId]++
    if (s.kind === 'hearts') s.pts[winId] += s.trick.reduce((a, t) => a + hpts(t.card), 0)
    s.prev = { cards: s.trick.slice(), winner: winId }
    say(s, `${seatName(s, winId)} wins the trick with ${cardText(s.trick[w].card)}`)
    s.trick = []
    s.tricksPlayed++
    s.turn = s.seats.findIndex((x) => x.id === winId)
    if (s.tricksPlayed === 13) endRound(s)
  }
}

function endRound(s) {
  const K = KINDS[s.kind]
  const rows = []
  if (s.kind === 'callbreak') {
    for (const x of s.seats) {
      const bid = s.bids[x.id]
      const got = s.tricksWon[x.id]
      const delta = got >= bid ? bid + (got - bid) / 10 : -bid
      s.scores[x.id] = Math.round((s.scores[x.id] + delta) * 10) / 10
      rows.push(`${x.name}: bid ${bid}, took ${got} (${delta > 0 ? '+' : ''}${Math.round(delta * 10) / 10})`)
    }
    if (s.round >= K.rounds) finish(s, (a) => s.scores[a.id])
  } else if (s.kind === 'spades') {
    for (const t of [0, 1]) {
      const ids = s.seats.filter((_, i) => i % 2 === t).map((x) => x.id)
      const nil = ids.filter((i) => s.bids[i] === 0)
      const real = ids.filter((i) => s.bids[i] > 0)
      const bid = real.reduce((a, i) => a + s.bids[i], 0)
      const got = real.reduce((a, i) => a + s.tricksWon[i], 0)
      let delta = 0
      if (bid) {
        if (got >= bid) {
          delta += bid * 10 + (got - bid)
          s.bags[t] += got - bid
        } else delta -= bid * 10
      }
      for (const i of nil) delta += s.tricksWon[i] === 0 ? 100 : -100
      if (s.bags[t] >= 10) { s.bags[t] -= 10; delta -= 100 }
      s.team[t] += delta
      rows.push(`Team ${t + 1} (${ids.map((i) => seatName(s, i)).join(' & ')}): bid ${bid}${nil.length ? ' + nil' : ''}, took ${ids.reduce((a, i) => a + s.tricksWon[i], 0)} (${delta >= 0 ? '+' : ''}${delta})`)
    }
    if (s.team[0] >= K.target || s.team[1] >= K.target || s.team[0] <= -200 || s.team[1] <= -200) finishTeams(s, 'points')
  } else if (s.kind === 'hearts') {
    const moon = s.seats.find((x) => s.pts[x.id] === 26)
    for (const x of s.seats) {
      const add = moon ? (x.id === moon.id ? 0 : 26) : s.pts[x.id]
      s.scores[x.id] += add
      rows.push(`${x.name}: +${add}${moon && x.id === moon.id ? ' (shot the moon!)' : ''}`)
    }
    if (s.seats.some((x) => s.scores[x.id] >= K.target)) finish(s, (a) => -s.scores[a.id])
  } else if (s.kind === 'court') {
    const t = [0, 1].map((k) => s.seats.filter((_, i) => i % 2 === k).reduce((a, x) => a + s.tricksWon[x.id], 0))
    const chooserTeam = s.chooser % 2
    const win = t[0] >= 7 ? 0 : 1
    const court = t[win] === 13
    s.team[win] += court ? 2 : 1
    rows.push(`Team ${win + 1} took ${t[win]} tricks${court ? ' - COURT! (2 points)' : ' (1 point)'}`)
    if (s.team[0] >= K.target || s.team[1] >= K.target) finishTeams(s, 'hands')
  }
  s.lastRound = rows
  if (!s.over) s.phase = 'done'
  else s.phase = 'over'
}
function finish(s, key) {
  s.over = true
  const best = Math.max(...s.seats.map(key))
  s.winners = s.seats.filter((x) => key(x) === best).map((x) => x.id)
  say(s, `Game over. Winner: ${s.winners.map((i) => seatName(s, i)).join(', ')}`)
}
function finishTeams(s, unit) {
  s.over = true
  const t = s.team[0] === s.team[1] ? [0, 1] : s.team[0] > s.team[1] ? [0] : [1]
  s.winners = s.seats.filter((_, i) => t.includes(i % 2)).map((x) => x.id)
  say(s, `Game over. Team ${t.map((x) => x + 1).join(' & ')} wins`)
}

/* ---------------- bots ---------------- */
const handValue = (hand, trump) => {
  let v = 0
  const by = {}
  hand.forEach((c) => (by[c.s] = (by[c.s] || 0) + 1))
  for (const c of hand) {
    if (c.s === trump) v += c.r >= 13 ? 1 : c.r >= 11 ? 0.6 : c.r >= 8 ? 0.35 : 0.2
    else if (c.r === 14) v += 0.9
    else if (c.r === 13 && by[c.s] >= 2) v += 0.6
    else if (c.r === 12 && by[c.s] >= 3) v += 0.3
  }
  return v
}

function botStep(s) {
  if (s.over || !['bid', 'trump', 'play'].includes(s.phase)) return false
  const seat = s.seats[s.turn]
  if (!seat.bot) return false
  const id = seat.id
  const hand = s.hands[id]
  if (s.phase === 'bid') {
    let n = Math.round(handValue(hand, 'S'))
    n = s.kind === 'callbreak' ? Math.max(1, Math.min(8, n)) : Math.max(0, Math.min(8, n))
    apply(s, id, { k: 'bid', n })
  } else if (s.phase === 'trump') {
    const cnt = {}
    hand.forEach((c) => (cnt[c.s] = (cnt[c.s] || 0) + c.r / 6 + 1))
    apply(s, id, { k: 'trump', s: Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] })
  } else {
    const ok = legal(s, id)
    const cards = hand.filter((c) => ok.includes(c.id))
    apply(s, id, { k: 'play', id: pickCard(s, id, cards) })
  }
  return true
}

function pickCard(s, id, cards) {
  const asc = [...cards].sort((a, b) => a.r - b.r)
  if (cards.length === 1) return cards[0].id
  const tr = s.trump
  const val = (c) => c.r + (tr && c.s === tr ? 20 : 0)
  if (s.kind === 'hearts') {
    if (!s.trick.length) {
      // lead low in a safe suit
      const safe = asc.filter((c) => c.s !== 'H' && !(c.s === 'S' && c.r === 12))
      const pool = safe.length ? safe : asc
      return pool[0].id
    }
    const led = s.trick[0].card.s
    const w = s.trick[trickWinner(s)].card
    const follow = asc.filter((c) => c.s === led)
    if (follow.length) {
      const under = follow.filter((c) => c.r < w.r)
      if (under.length) return under[under.length - 1].id
      // forced to win: play highest if trick has no points, else lowest
      const worth = s.trick.some((t) => isPts(t.card))
      return (worth || s.trick.length < 3 ? follow[0] : follow[follow.length - 1]).id
    }
    const qs = asc.find((c) => c.s === 'S' && c.r === 12)
    if (qs) return qs.id
    const hh = asc.filter((c) => c.s === 'H')
    if (hh.length) return hh[hh.length - 1].id
    return asc[asc.length - 1].id
  }
  if (!s.trick.length) {
    // lead the highest sure-ish card (ace) else a low card from a non-trump suit
    const aces = asc.filter((c) => c.r === 14 && c.s !== tr)
    if (aces.length) return aces[0].id
    const nt = asc.filter((c) => c.s !== tr)
    return (nt.length ? nt[0] : asc[0]).id
  }
  const wi = trickWinner(s)
  const win = s.trick[wi]
  const partner = (s.kind === 'spades' || s.kind === 'court') && teamOf(s, win.id) === teamOf(s, id)
  const beatable = asc.filter((c) => {
    const b = win.card
    return c.s === b.s ? c.r > b.r : tr && c.s === tr && b.s !== tr
  })
  const last = s.trick.length === 3
  if (partner && (last || win.card.r >= 13 || win.card.s === tr)) return asc[0].id
  if (beatable.length) {
    // cheapest winner
    return beatable.sort((a, b) => val(a) - val(b))[0].id
  }
  return asc.sort((a, b) => val(a) - val(b))[0].id
}

export function viewTricks(s, pid) {
  return {
    kind: s.kind,
    seats: s.seats.map((x, i) => ({ id: x.id, name: x.name, bot: x.bot, n: s.hands[x.id].length, bid: s.bids[x.id], won: s.tricksWon[x.id], pts: s.pts[x.id], score: s.scores[x.id] })),
    me: pid,
    hand: s.hands[pid] || [],
    legal: s.turn >= 0 && s.seats[s.turn]?.id === pid ? legal(s, pid) : [],
    trick: s.trick,
    prev: s.prev,
    turnId: s.seats[s.turn]?.id,
    phase: s.phase,
    trump: s.trump,
    chooser: s.chooser != null ? s.seats[s.chooser].id : null,
    team: s.team,
    bags: s.bags,
    round: s.round,
    rounds: KINDS[s.kind].rounds,
    broken: s.broken,
    lastRound: s.lastRound,
    over: s.over,
    winners: s.winners || [],
    logs: s.logs,
    target: KINDS[s.kind].target,
  }
}
