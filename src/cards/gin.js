// Gin Rummy for 2 (play to 100). Bot fills the second seat.
import { newShuffled, makeSeats, say, runBots, sortHand, seatName, next, rnd, cardText } from './kit.js'
import { ginArrange, ginPts } from './melds.js'

const cur = (s) => s.seats[s.turn]
const TARGET = 100

export const gin = {
  start(players) {
    const seats = makeSeats(players.slice(0, 2), 2)
    const s = { seats, scores: Object.fromEntries(seats.map((x) => [x.id, 0])), logs: [], over: false, deal: 0, starter: 1 }
    deal(s)
    runBots(s, bot)
    return s
  },
  act(s, pid, d) {
    if (s.over) return
    if (s.phase === 'done' && d.k === 'next') { deal(s); runBots(s, bot); return }
    if (s.phase === 'done' || cur(s).id !== pid) return
    apply(s, pid, d)
    runBots(s, bot)
  },
  view(s, pid) {
    const hand = s.hands[pid] || []
    const a = hand.length ? ginArrange(hand) : null
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, score: s.scores[x.id], n: s.hands[x.id].length })),
      hand, arr: a, dw: a ? a.cost : 0, turnId: cur(s).id, phase: s.phase, top: s.discard[s.discard.length - 1] || null, stockN: s.stock.length,
      knock: s.phase === 'discard' && cur(s).id === pid ? knockOptions(s, pid) : [], result: s.result, over: s.over, winners: s.winners || [], logs: s.logs, target: TARGET,
    }
  },
}
function deal(s) {
  s.deal++
  const d = newShuffled()
  s.hands = {}
  s.seats.forEach((x, i) => (s.hands[x.id] = sortHand(d.slice(i * 10, i * 10 + 10))))
  s.discard = [d[20]]
  s.stock = d.slice(21)
  s.starter = next(s.starter, 2)
  s.turn = s.starter
  s.phase = 'draw'
  s.result = null
  say(s, `Deal ${s.deal}. ${cur(s).name} starts`)
}
const knockOptions = (s, pid) => {
  const h = s.hands[pid]
  if (h.length !== 11) return []
  return h.filter((c) => ginArrange(h.filter((x) => x.id !== c.id)).cost <= 10).map((c) => c.id)
}
function apply(s, pid, d) {
  const hand = s.hands[pid]
  const nm = seatName(s, pid)
  if (s.phase === 'draw') {
    if (d.k === 'draw' && d.from === 'stock') { hand.push(s.stock.pop()); s.phase = 'discard'; say(s, `${nm} drew from the stock`) }
    else if (d.k === 'draw' && d.from === 'discard') { const c = s.discard.pop(); hand.push(c); s.phase = 'discard'; s.took = c.id; say(s, `${nm} took ${cardText(c)}`) }
  } else if (d.k === 'discard' || d.k === 'knock') {
    const c = hand.find((x) => x.id === d.id)
    if (!c || (d.k === 'discard' && s.took === c.id)) return
    if (d.k === 'knock' && !knockOptions(s, pid).includes(c.id)) return
    hand.splice(hand.indexOf(c), 1)
    s.discard.push(c)
    s.took = null
    s.hands[pid] = sortHand(hand)
    if (d.k === 'knock') return knock(s, pid)
    say(s, `${nm} discarded ${cardText(c)}`)
    if (s.stock.length <= 2) { s.phase = 'done'; s.result = { text: 'Stock ran out: no score this deal', rows: [], draw: true }; say(s, s.result.text); return }
    s.turn = next(s.turn, 2)
    s.phase = 'draw'
  }
}
function knock(s, pid) {
  const opp = s.seats.find((x) => x.id !== pid).id
  const mine = ginArrange(s.hands[pid])
  const gin = mine.cost === 0
  let oppA = ginArrange(s.hands[opp])
  let dead = oppA.dead.map((id) => s.hands[opp].find((c) => c.id === id))
  const laid = []
  if (!gin) {
    const byId = Object.fromEntries(s.hands[pid].map((c) => [c.id, c]))
    const melds = mine.groups.map((g) => g.ids.map((i) => byId[i]))
    let moved = true
    while (moved) {
      moved = false
      for (const c of [...dead]) {
        for (const m of melds) {
          const sameRank = m.every((x) => x.r === m[0].r)
          const ok = sameRank ? c.r === m[0].r && m.length < 4 : c.s === m[0].s && (() => { const rs = m.map((x) => (x.r === 14 ? 1 : x.r)); const v = c.r === 14 ? 1 : c.r; return v === Math.min(...rs) - 1 || v === Math.max(...rs) + 1 })()
          if (ok) { m.push(c); dead = dead.filter((x) => x.id !== c.id); laid.push(c); moved = true; break }
        }
      }
    }
  }
  const my = mine.cost
  const op = dead.reduce((a, c) => a + ginPts(c), 0)
  let winner, pts, txt
  if (gin) { winner = pid; pts = 25 + op; txt = 'GIN!' }
  else if (my < op) { winner = pid; pts = op - my; txt = 'Knock' }
  else { winner = opp; pts = 25 + my - op; txt = 'Undercut!' }
  s.scores[winner] += pts
  s.result = { text: `${seatName(s, pid)}: ${txt}. ${seatName(s, winner)} scores ${pts}`, rows: [{ name: seatName(s, pid), dw: my }, { name: seatName(s, opp), dw: op, laid: laid.length }], hands: { [pid]: s.hands[pid], [opp]: s.hands[opp] } }
  say(s, s.result.text)
  s.phase = 'done'
  if (s.scores[winner] >= TARGET) { s.over = true; s.winners = [winner]; say(s, `${seatName(s, winner)} reaches ${TARGET} and wins the game!`) }
}
function bot(s) {
  if (s.over || s.phase === 'done' || !cur(s).bot) return false
  const id = cur(s).id
  const hand = s.hands[id]
  if (s.phase === 'draw') {
    const top = s.discard[s.discard.length - 1]
    const maxDead = (a, h) => Math.max(0, ...a.dead.map((i) => ginPts(h.find((c) => c.id === i))))
    const base = ginArrange(hand).cost
    const h2 = [...hand, top]
    const a2 = ginArrange(h2)
    const take = a2.cost - maxDead(a2, h2) < base - 1 && !a2.dead.includes(top.id)
    apply(s, id, { k: 'draw', from: take ? 'discard' : 'stock' })
    return true
  }
  const opts = knockOptions(s, id)
  const a = ginArrange(hand)
  const dead = a.dead.map((i) => hand.find((c) => c.id === i)).filter((c) => c.id !== s.took)
  dead.sort((x, y) => ginPts(y) - ginPts(x))
  const pool = dead.length ? dead : hand.filter((c) => c.id !== s.took)
  const best = pool[0]
  const afterCost = ginArrange(hand.filter((c) => c.id !== best.id)).cost
  if (opts.length && (afterCost === 0 || afterCost <= 6 || Math.random() < 0.3) && opts.includes(best.id)) apply(s, id, { k: 'knock', id: best.id })
  else if (opts.length && afterCost <= 10 && s.stock.length < 12) apply(s, id, { k: 'knock', id: opts.includes(best.id) ? best.id : opts[0] })
  else apply(s, id, { k: 'discard', id: best.id })
  return true
}
