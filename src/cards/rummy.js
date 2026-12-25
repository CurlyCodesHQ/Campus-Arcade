// Indian 13-card Rummy (101 pool). Two decks + 4 printed jokers, cut joker makes a wild rank.
import { newShuffled, makeSeats, seatTarget, say, runBots, sortHand, seatName, next, rnd } from './kit.js'
import { rummyArrange } from './melds.js'
import { shuffle } from '../util.js'

const POOL = 101
const cur = (s) => s.seats[s.turn]

export const rummy = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 2))
    const s = { seats, scores: Object.fromEntries(seats.map((x) => [x.id, 0])), out: [], logs: [], over: false, deal: 0, dealer: -1 }
    deal(s)
    runBots(s, bot)
    return s
  },
  act(s, pid, d) {
    if (s.over) return
    if (d.k === 'next' && s.phase === 'done') { deal(s); runBots(s, bot); return }
    if (cur(s).id !== pid || s.phase === 'done') return
    apply(s, pid, d)
    runBots(s, bot)
  },
  view(s, pid) {
    const hand = s.hands[pid] || []
    const mine = cur(s).id === pid && s.phase === 'discard'
    const arr = hand.length ? rummyArrange(hand, s.wild) : null
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, score: s.scores[x.id], out: s.out.includes(x.id) })),
      hand, arr: arr && { groups: arr.groups, dead: arr.dead, display: arr.display || null, cost: arr.cost, valid: arr.valid },
      declare: mine ? declareOptions(s, pid) : [],
      turnId: s.over ? null : cur(s).id, phase: s.phase, top: s.discard[s.discard.length - 1] || null, stockN: s.stock.length,
      cut: s.cut, wild: s.wild, deal: s.deal, result: s.result, over: s.over, winners: s.winners || [], logs: s.logs, pool: POOL,
    }
  },
}

function deal(s) {
  s.deal++
  const live = s.seats.filter((x) => !s.out.includes(x.id))
  const stock = newShuffled({ decks: 2, jokers: 2 })
  s.hands = Object.fromEntries(s.seats.map((x) => [x.id, []]))
  for (let i = 0; i < 13; i++) for (const x of live) s.hands[x.id].push(stock.pop())
  let cut = stock.pop()
  while (cut.s === 'J') { stock.unshift(cut); cut = stock.pop() }
  s.cut = cut
  s.wild = cut.r
  s.discard = [stock.pop()]
  s.stock = stock
  for (const x of live) s.hands[x.id] = sortHand(s.hands[x.id])
  s.dealer = next(s.dealer < 0 ? s.seats.length - 1 : s.dealer, s.seats.length)
  s.turn = next(s.dealer, s.seats.length)
  while (s.out.includes(cur(s).id)) s.turn = next(s.turn, s.seats.length)
  s.phase = 'draw'
  s.result = null
  say(s, `Deal ${s.deal}. Wild joker rank: ${cut.r === 14 ? 'Ace' : cut.r > 10 ? { 11: 'Jack', 12: 'Queen', 13: 'King' }[cut.r] : cut.r}. ${cur(s).name} starts`)
}

function nextTurn(s) {
  do s.turn = next(s.turn, s.seats.length)
  while (s.out.includes(cur(s).id))
  s.phase = 'draw'
}

function declareOptions(s, pid) {
  const hand = s.hands[pid]
  if (hand.length !== 14) return []
  // cheap prefilter: arrangement of 14 cards must leave at most one dead card
  const a = rummyArrange(hand, s.wild)
  const disp = a.display || a
  const cand = disp.dead.length === 1 ? disp.dead : disp.dead.length === 0 ? hand.map((c) => c.id) : []
  return cand.filter((id) => rummyArrange(hand.filter((c) => c.id !== id), s.wild).valid)
}

function apply(s, pid, d) {
  const hand = s.hands[pid]
  const nm = seatName(s, pid)
  if (s.phase === 'draw') {
    if (d.k === 'draw' && d.from === 'stock') {
      if (!s.stock.length) { const top = s.discard.pop(); s.stock = shuffle(s.discard); s.discard = [top] }
      const c = s.stock.pop()
      if (!c) return
      hand.push(c)
      s.phase = 'discard'
      say(s, `${nm} drew from the stock`)
    } else if (d.k === 'draw' && d.from === 'discard' && s.discard.length) {
      const c = s.discard.pop()
      hand.push(c)
      s.phase = 'discard'
      say(s, `${nm} picked up the discarded card`)
    }
  } else if (s.phase === 'discard') {
    if (d.k === 'discard' || d.k === 'declare') {
      const c = hand.find((x) => x.id === d.id)
      if (!c) return
      if (d.k === 'declare' && !declareOptions(s, pid).includes(d.id)) return
      hand.splice(hand.indexOf(c), 1)
      s.discard.push(c)
      s.hands[pid] = sortHand(hand)
      if (d.k === 'declare') return finish(s, pid)
      say(s, `${nm} discarded`)
      nextTurn(s)
    }
  }
}

function finish(s, pid) {
  const rows = []
  for (const x of s.seats) {
    if (s.out.includes(x.id)) continue
    const pts = x.id === pid ? 0 : rummyArrange(s.hands[x.id], s.wild).cost
    s.scores[x.id] += pts
    rows.push({ id: x.id, name: x.name, pts, total: s.scores[x.id] })
    if (s.scores[x.id] >= POOL) s.out.push(x.id)
  }
  s.result = { winner: pid, rows, hands: Object.fromEntries(s.seats.map((x) => [x.id, s.hands[x.id]])) }
  say(s, `${seatName(s, pid)} declared a valid hand and wins the deal!`)
  const live = s.seats.filter((x) => !s.out.includes(x.id))
  if (live.length <= 1 || live.every((x) => x.bot)) {
    s.over = true
    const lo = Math.min(...live.map((x) => s.scores[x.id]))
    s.winners = live.filter((x) => s.scores[x.id] === lo).map((x) => x.id)
    s.phase = 'done'
    say(s, `Pool over. ${live.map((x) => x.name).join('')} is the last one under ${POOL}`)
  } else s.phase = 'done'
}

function bot(s) {
  if (s.over || s.phase === 'done') return false
  const seat = cur(s)
  if (!seat.bot) return false
  const id = seat.id
  const hand = s.hands[id]
  if (s.phase === 'draw') {
    const top = s.discard[s.discard.length - 1]
    const base = rummyArrange(hand, s.wild)
    let take = false
    if (top) {
      const t = rummyArrange([...hand, top], s.wild)
      const disp = t.display || t
      const deadPts = (r) => (r.display || r).dead.length
      take = top.r === s.wild || top.s === 'J' || t.valid || t.cost + 8 < base.cost || (t.cost < base.cost && (t.display || t).dead.length <= 1)
    }
    apply(s, id, { k: 'draw', from: take ? 'discard' : 'stock' })
    return true
  }
  const opts = declareOptions(s, id)
  if (opts.length) { apply(s, id, { k: 'declare', id: opts[0] }); return true }
  const a = rummyArrange(hand, s.wild)
  const disp = a.display && a.cost >= 0 && !a.valid ? (a.groups.length ? a : a.display) : a
  const pts = (c) => (c.s === 'J' || c.r === s.wild ? -1 : c.r >= 11 ? 10 : c.r === 14 ? 10 : c.r)
  const dead = (disp.dead.length ? disp.dead : hand.map((c) => c.id)).map((i) => hand.find((c) => c.id === i))
  dead.sort((x, y) => pts(y) - pts(x) + (Math.random() - 0.5))
  apply(s, id, { k: 'discard', id: dead[0].id })
  return true
}
