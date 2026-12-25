// Texas Hold'em, limit-style, PLAY CHIPS only. Bets are capped at the shortest stack so no side pots are needed.
import { newShuffled, makeSeats, seatTarget, say, runBots, seatName, next, rnd, cardText, RANK_LABEL } from './kit.js'

const SB = 5, BB = 10, RAISE = 20, MAXR = 3, START = 1000
const cur = (s) => s.seats[s.turn]
export const HAND_NAMES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush']

export function rank5(cards) {
  const r = cards.map((c) => c.r).sort((a, b) => b - a)
  const flush = cards.every((c) => c.s === cards[0].s)
  const uniq = [...new Set(r)]
  let straightTop = 0
  if (uniq.length === 5) {
    if (r[0] - r[4] === 4) straightTop = r[0]
    else if (r[0] === 14 && r[1] === 5 && r[2] === 4 && r[3] === 3 && r[4] === 2) straightTop = 5
  }
  const cnt = {}
  r.forEach((x) => (cnt[x] = (cnt[x] || 0) + 1))
  const groups = Object.entries(cnt).map(([k, v]) => [v, Number(k)]).sort((a, b) => b[0] - a[0] || b[1] - a[1])
  const kick = groups.map((g) => g[1])
  if (straightTop && flush) return [8, straightTop]
  if (groups[0][0] === 4) return [7, ...kick]
  if (groups[0][0] === 3 && groups[1][0] === 2) return [6, ...kick]
  if (flush) return [5, ...r]
  if (straightTop) return [4, straightTop]
  if (groups[0][0] === 3) return [3, ...kick]
  if (groups[0][0] === 2 && groups[1][0] === 2) return [2, ...kick]
  if (groups[0][0] === 2) return [1, ...kick]
  return [0, ...r]
}
export const cmpRank = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0); return 0 }
export function best7(cards) {
  let best = null
  const n = cards.length
  const pick = (start, chosen) => {
    if (chosen.length === 5) { const rk = rank5(chosen); if (!best || cmpRank(rk, best) > 0) best = rk; return }
    for (let i = start; i < n; i++) pick(i + 1, [...chosen, cards[i]])
  }
  pick(0, [])
  return best
}

export const poker = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 3))
    const s = { seats, chips: Object.fromEntries(seats.map((x) => [x.id, START])), logs: [], over: false, hand: 0, dealer: -1 }
    deal(s)
    runBots(s, bot)
    return s
  },
  act(s, pid, d) {
    if (s.over) return
    if (s.phase === 'done') { if (d.k === 'next') { deal(s); runBots(s, bot) } return }
    if (cur(s).id !== pid) return
    apply(s, pid, d)
    runBots(s, bot)
  },
  view(s, pid) {
    const show = s.phase === 'done' && s.showdown
    const toCall = s.phase === 'done' || s.over ? 0 : Math.max(0, s.maxBet - (s.bet[pid] || 0))
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, chips: s.chips[x.id], folded: s.folded.includes(x.id), in: s.inHand.includes(x.id), bet: s.bet[x.id] || 0, cards: show && !s.folded.includes(x.id) && s.inHand.includes(x.id) ? s.hole[x.id] : null, dealer: s.seats[s.dealer]?.id === x.id, hname: show && s.names?.[x.id] || null })),
      hole: s.hole[pid] || [], board: s.board, pot: s.pot, phase: s.phase, street: s.street, turnId: s.phase === 'play' ? cur(s).id : null, handNo: s.hand,
      toCall: Math.min(toCall, s.cap - (s.total[pid] || 0)), canRaise: s.phase === 'play' && cur(s).id === pid && s.raises < MAXR && (s.total[pid] || 0) + toCall + RAISE <= s.cap,
      raise: RAISE, result: s.result, logs: s.logs, over: s.over, winners: s.winners || [],
      myBest: s.hole[pid] && s.board.length >= 3 ? HAND_NAMES[best7([...s.hole[pid], ...s.board])[0]] : null,
    }
  },
}
function deal(s) {
  s.hand++
  const live = s.seats.filter((x) => s.chips[x.id] >= BB * 2)
  if (live.length < 2) {
    s.over = true; s.winners = live.map((x) => x.id); s.phase = 'done'; s.inHand = []; s.folded = []; s.hole = {}; s.board = []; s.bet = {}; s.total = {}; s.pot = 0; s.cap = 0
    say(s, 'Game over: only one player has chips left')
    return
  }
  const deck = newShuffled()
  s.deck = deck
  s.inHand = live.map((x) => x.id)
  s.folded = []
  s.hole = {}
  s.board = []
  s.bet = {}
  s.total = {}
  s.names = {}
  s.showdown = false
  s.result = null
  for (const x of live) s.hole[x.id] = [deck.pop(), deck.pop()]
  s.cap = Math.min(...live.map((x) => s.chips[x.id]))
  s.dealer = next(s.dealer < 0 ? s.seats.length - 1 : s.dealer, s.seats.length)
  while (!s.inHand.includes(s.seats[s.dealer].id)) s.dealer = next(s.dealer, s.seats.length)
  const nx = (i) => { let j = next(i, s.seats.length); while (!s.inHand.includes(s.seats[j].id)) j = next(j, s.seats.length); return j }
  const sb = s.inHand.length === 2 ? s.dealer : nx(s.dealer)
  const bb = nx(sb)
  s.pot = 0
  post(s, s.seats[sb].id, SB)
  post(s, s.seats[bb].id, BB)
  s.maxBet = BB
  s.raises = 0
  s.street = 'Preflop'
  s.acted = []
  s.turn = nx(bb)
  s.phase = 'play'
  say(s, `Hand ${s.hand}: blinds ${SB}/${BB} (play chips). ${cur(s).name} acts first`)
}
function post(s, id, n) {
  const a = Math.min(n, s.chips[id])
  s.chips[id] -= a
  s.bet[id] = (s.bet[id] || 0) + a
  s.total[id] = (s.total[id] || 0) + a
  s.pot += a
}
const active = (s) => s.inHand.filter((i) => !s.folded.includes(i))
function advanceTurn(s) {
  const act = active(s)
  if (act.length === 1) return endHand(s, act[0], false)
  const done = act.every((i) => s.acted.includes(i) && (s.bet[i] || 0) >= Math.min(s.maxBet, s.cap) || s.chips[i] === 0 && s.acted.includes(i))
  if (done) return street(s)
  do s.turn = next(s.turn, s.seats.length)
  while (!act.includes(cur(s).id))
}
function street(s) {
  const act = active(s)
  s.bet = {}
  s.maxBet = 0
  s.raises = 0
  s.acted = []
  if (s.street === 'River') return showdown(s)
  if (s.street === 'Preflop') { s.board.push(s.deck.pop(), s.deck.pop(), s.deck.pop()); s.street = 'Flop' }
  else if (s.street === 'Flop') { s.board.push(s.deck.pop()); s.street = 'Turn' }
  else { s.board.push(s.deck.pop()); s.street = 'River' }
  // if nobody can bet any more, run it out
  if (act.filter((i) => s.chips[i] > 0).length < 2) { while (s.street !== 'River') { s.board.push(s.deck.pop()); s.street = s.board.length === 4 ? 'Turn' : 'River' } return showdown(s) }
  let j = next(s.dealer, s.seats.length)
  while (!act.includes(s.seats[j].id)) j = next(j, s.seats.length)
  s.turn = j
  say(s, `${s.street}: ${s.board.map(cardText).join(' ')}`)
}
function showdown(s) {
  const act = active(s)
  let best = null, winners = []
  for (const id of act) {
    const rk = best7([...s.hole[id], ...s.board])
    s.names[id] = HAND_NAMES[rk[0]]
    if (!best || cmpRank(rk, best) > 0) { best = rk; winners = [id] } else if (cmpRank(rk, best) === 0) winners.push(id)
  }
  s.showdown = true
  endHand(s, winners, true)
}
function endHand(s, winners, sd) {
  winners = [].concat(winners)
  const share = Math.floor(s.pot / winners.length)
  winners.forEach((w, i) => (s.chips[w] += share + (i === 0 ? s.pot - share * winners.length : 0)))
  s.result = { winners: winners.map((w) => seatName(s, w)), pot: s.pot, hand: sd ? s.names[winners[0]] : null }
  say(s, `${s.result.winners.join(' & ')} win${winners.length > 1 ? '' : 's'} ${s.pot}${sd ? ' with ' + s.names[winners[0]] : ''}`)
  s.phase = 'done'
}
function apply(s, pid, d) {
  const toCall = Math.max(0, Math.min(s.maxBet, s.cap) - (s.bet[pid] || 0))
  const nm = seatName(s, pid)
  if (d.k === 'fold') { s.folded.push(pid); say(s, `${nm} folds`); s.acted.push(pid); advanceTurn(s) }
  else if (d.k === 'call') {
    post(s, pid, toCall)
    s.acted.push(pid)
    say(s, toCall ? `${nm} calls ${toCall}` : `${nm} checks`)
    advanceTurn(s)
  } else if (d.k === 'raise') {
    if (s.raises >= MAXR || (s.total[pid] || 0) + toCall + RAISE > s.cap) return
    post(s, pid, toCall + RAISE)
    s.maxBet = s.bet[pid]
    s.raises++
    s.acted = [pid]
    say(s, `${nm} raises to ${s.maxBet}`)
    advanceTurn(s)
  }
}
function strength(s, id) {
  const hole = s.hole[id]
  if (!s.board.length) {
    const [a, b] = hole.map((c) => c.r).sort((x, y) => y - x)
    let v = (a + b) / 28 + (a === b ? 0.4 : 0) + (hole[0].s === hole[1].s ? 0.08 : 0) + (a - b <= 2 ? 0.05 : 0)
    return v
  }
  const rk = best7([...hole, ...s.board])
  return 0.25 + rk[0] * 0.14 + (rk[0] === 0 ? rk[1] / 60 : 0)
}
function bot(s) {
  if (s.over || s.phase !== 'play' || !cur(s).bot) return false
  const id = cur(s).id
  const toCall = Math.max(0, Math.min(s.maxBet, s.cap) - (s.bet[id] || 0))
  const st = strength(s, id) + (Math.random() - 0.5) * 0.18
  let a = 'call'
  const canRaise = s.raises < MAXR && (s.total[id] || 0) + toCall + RAISE <= s.cap
  if (st > 0.85 && canRaise) a = 'raise'
  else if (st < 0.5 && toCall > 0) a = toCall <= BB && st > 0.4 ? 'call' : 'fold'
  else if (st < 0.62 && toCall > RAISE) a = 'fold'
  apply(s, id, { k: a })
  return true
}
