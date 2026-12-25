// Blackjack and Teen Patti with PLAY CHIPS only (no real money, no purchase of chips).
import { newShuffled, makeSeats, seatTarget, say, runBots, sortHand, seatName, next, rnd, rndPick, cardText } from './kit.js'

const cur = (s) => s.seats[s.turn]
const START = 500

/* ============================ BLACKJACK ============================ */
const val = (hand) => {
  let t = 0, aces = 0
  for (const c of hand) { if (c.r === 14) { aces++; t += 11 } else t += c.r >= 10 ? 10 : c.r }
  while (t > 21 && aces) { t -= 10; aces-- }
  return t
}
export const bjValue = val
const isBJ = (h) => h.length === 2 && val(h) === 21
const BETS = [10, 25, 50, 100]

export const blackjack = {
  start(players) {
    const seats = players.map((p) => ({ id: p.id, name: p.name, bot: false }))
    const s = { seats, chips: Object.fromEntries(seats.map((x) => [x.id, START])), logs: [], over: false, round: 0 }
    bjNewRound(s)
    return s
  },
  act(s, pid, d) {
    if (s.over) return
    if (s.phase === 'bet' && d.k === 'bet') {
      if (s.bets[pid] != null || !BETS.includes(d.n) || d.n > s.chips[pid]) return
      s.bets[pid] = d.n
      s.chips[pid] -= d.n
      if (s.seats.every((x) => s.bets[x.id] != null)) bjDeal(s)
    } else if (s.phase === 'play' && cur(s).id === pid) {
      const h = s.hands[pid]
      if (d.k === 'hit') {
        h.push(s.deck.pop())
        s.doubled[pid] = s.doubled[pid] || false
        if (val(h) >= 21) bjAdvance(s)
      } else if (d.k === 'stand') bjAdvance(s)
      else if (d.k === 'double' && h.length === 2 && s.chips[pid] >= s.bets[pid]) {
        s.chips[pid] -= s.bets[pid]
        s.bets[pid] *= 2
        s.doubled[pid] = true
        h.push(s.deck.pop())
        bjAdvance(s)
      }
    } else if (s.phase === 'done' && d.k === 'next') bjNewRound(s)
  },
  view(s, pid) {
    const reveal = s.phase === 'done'
    const dl = s.dealer || []
    const shown = reveal || s.phase === 'dealer' ? dl : dl.slice(0, 1)
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, chips: s.chips[x.id], bet: s.bets[x.id], hand: s.hands?.[x.id] || [], val: val(s.hands?.[x.id] || []), res: s.res?.[x.id] || null })),
      dealer: shown, dealerHidden: dl.length > 0 && !reveal && s.phase !== 'dealer', dealerVal: val(shown),
      phase: s.phase, turnId: s.phase === 'play' ? cur(s).id : null, me: pid, round: s.round, logs: s.logs, bets: BETS,
      canDouble: s.phase === 'play' && cur(s).id === pid && s.hands[pid].length === 2 && s.chips[pid] >= s.bets[pid],
    }
  },
}
function bjNewRound(s) {
  s.round++
  for (const x of s.seats) if (s.chips[x.id] < 10) { s.chips[x.id] = 100; say(s, `${x.name} was out of chips and got a fresh 100 play chips`) }
  s.deck = newShuffled({ decks: 2 })
  s.bets = {}
  s.hands = Object.fromEntries(s.seats.map((x) => [x.id, []]))
  s.dealer = []
  s.res = null
  s.doubled = {}
  s.phase = 'bet'
  say(s, `Round ${s.round}: place your bets (play chips)`)
}
function bjDeal(s) {
  for (let i = 0; i < 2; i++) { for (const x of s.seats) s.hands[x.id].push(s.deck.pop()); s.dealer.push(s.deck.pop()) }
  s.phase = 'play'
  s.turn = -1
  bjAdvance(s)
}
function bjAdvance(s) {
  let i = s.turn + 1
  while (i < s.seats.length && (val(s.hands[s.seats[i].id]) >= 21)) i++
  if (i < s.seats.length) { s.turn = i; return }
  // dealer plays
  s.phase = 'dealer'
  const anyLive = s.seats.some((x) => val(s.hands[x.id]) <= 21 && !isBJ(s.hands[x.id]))
  while (anyLive && val(s.dealer) < 17) s.dealer.push(s.deck.pop())
  const dv = val(s.dealer)
  s.res = {}
  for (const x of s.seats) {
    const h = s.hands[x.id], v = val(h), bet = s.bets[x.id]
    let pay = 0, txt
    if (v > 21) txt = 'Bust'
    else if (isBJ(h) && !isBJ(s.dealer)) { pay = Math.floor(bet * 2.5); txt = 'Blackjack! 3:2' }
    else if (dv > 21 || v > dv) { pay = bet * 2; txt = 'Win' }
    else if (v === dv && isBJ(h) === isBJ(s.dealer)) { pay = bet; txt = 'Push' }
    else txt = 'Lose'
    s.chips[x.id] += pay
    s.res[x.id] = `${txt} (${pay - bet >= 0 ? '+' : ''}${pay - bet})`
  }
  say(s, `Dealer has ${dv}${dv > 21 ? ' (bust)' : ''}`)
  s.phase = 'done'
}

/* ============================ TEEN PATTI ============================ */
const BOOT = 10, MAXSTAKE = 160
export const handRank = (cards) => {
  const r = cards.map((c) => c.r).sort((a, b) => b - a)
  const flush = cards.every((c) => c.s === cards[0].s)
  let seq = false, top = r[0]
  if (r[0] - r[1] === 1 && r[1] - r[2] === 1) seq = true
  else if (r[0] === 14 && r[1] === 3 && r[2] === 2) { seq = true; top = 3.5 } // A-2-3 is the second highest sequence
  if (seq && top === 3.5) top = 13.5
  if (r[0] === r[1] && r[1] === r[2]) return [6, r[0]]
  if (seq && flush) return [5, top]
  if (seq) return [4, top]
  if (flush) return [3, ...r]
  if (r[0] === r[1] || r[1] === r[2]) { const p = r[0] === r[1] ? r[0] : r[1]; const k = r[0] === r[1] ? r[2] : r[0]; return [2, p, k] }
  return [1, ...r]
}
const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0) } return 0 }
export const RANK_NAME_TP = ['', 'High card', 'Pair', 'Color (flush)', 'Sequence', 'Pure sequence', 'Trail (three of a kind)']

export const teenpatti = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 3))
    const s = { seats, chips: Object.fromEntries(seats.map((x) => [x.id, 1000])), logs: [], over: false, hand: 0, dealer: -1 }
    tpDeal(s)
    runBots(s, tpBot)
    return s
  },
  act(s, pid, d) {
    if (s.over) return
    if (s.phase === 'done') { if (d.k === 'next') { tpDeal(s); runBots(s, tpBot) } return }
    if (d.k === 'see' && s.alive.includes(pid) && !s.seen[pid]) { s.seen[pid] = true; return }
    if (cur(s).id !== pid) return
    tpApply(s, pid, d)
    runBots(s, tpBot)
  },
  view(s, pid) {
    const showdown = s.phase === 'done' && s.revealed
    const me = pid
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, chips: s.chips[x.id], alive: s.alive.includes(x.id), seen: !!s.seen[x.id], in: s.inHand.includes(x.id), cards: showdown && s.alive.includes(x.id) ? s.hands[x.id] : null })),
      hand: s.hands[pid] && s.seen[pid] ? s.hands[pid] : s.hands[pid] ? s.hands[pid].map(() => null) : [],
      rankName: s.hands[pid] && s.seen[pid] ? RANK_NAME_TP[handRank(s.hands[pid])[0]] : null,
      pot: s.pot, stake: s.stake, phase: s.phase, turnId: s.phase === 'play' ? cur(s).id : null, handNo: s.hand,
      cost: s.phase === 'play' && cur(s).id === pid ? tpCost(s, pid) : 0, canShow: s.phase === 'play' && cur(s).id === pid && s.alive.length === 2,
      result: s.result, logs: s.logs, over: s.over, winners: s.winners || [], maxStake: MAXSTAKE,
    }
  },
}
function tpDeal(s) {
  s.hand++
  const inHand = s.seats.filter((x) => s.chips[x.id] >= BOOT)
  if (inHand.length < 2) {
    s.over = true
    s.winners = inHand.map((x) => x.id)
    s.phase = 'done'
    say(s, 'Game over: only one player has chips left')
    s.alive = []; s.inHand = []; s.hands = {}; s.seen = {}; s.pot = 0
    return
  }
  const deck = newShuffled()
  s.hands = {}
  s.seen = {}
  s.inHand = inHand.map((x) => x.id)
  s.alive = [...s.inHand]
  s.pot = 0
  for (const x of inHand) { s.hands[x.id] = [deck.pop(), deck.pop(), deck.pop()]; s.chips[x.id] -= BOOT; s.pot += BOOT }
  s.stake = BOOT
  s.dealer = next(s.dealer < 0 ? s.seats.length - 1 : s.dealer, s.seats.length)
  s.turn = next(s.dealer, s.seats.length)
  while (!s.alive.includes(cur(s).id)) s.turn = next(s.turn, s.seats.length)
  s.phase = 'play'
  s.result = null
  s.revealed = false
  say(s, `Hand ${s.hand}: everyone puts in a boot of ${BOOT} play chips. ${cur(s).name} starts`)
}
const tpCost = (s, id) => s.stake * (s.seen[id] ? 2 : 1)
function tpNext(s) {
  do s.turn = next(s.turn, s.seats.length)
  while (!s.alive.includes(cur(s).id))
}
function tpEnd(s, winner, showdown) {
  s.chips[winner] += s.pot
  s.revealed = showdown
  s.result = { winner, pot: s.pot, name: seatName(s, winner), rank: showdown ? RANK_NAME_TP[handRank(s.hands[winner])[0]] : null }
  say(s, `${seatName(s, winner)} wins ${s.pot} play chips${showdown ? ' with ' + s.result.rank : ''}`)
  s.phase = 'done'
}
function tpApply(s, pid, d) {
  const nm = seatName(s, pid)
  const cost = tpCost(s, pid)
  if (d.k === 'pack') {
    s.alive = s.alive.filter((x) => x !== pid)
    say(s, `${nm} packs (folds)`)
    if (s.alive.length === 1) return tpEnd(s, s.alive[0], false)
    tpNext(s)
  } else if (d.k === 'chaal' || d.k === 'raise') {
    let stake = s.stake
    if (d.k === 'raise') { if (stake * 2 > MAXSTAKE) return; stake *= 2 }
    const pay = stake * (s.seen[pid] ? 2 : 1)
    if (s.chips[pid] < pay) return
    s.chips[pid] -= pay
    s.pot += pay
    s.stake = stake
    say(s, `${nm} ${d.k === 'raise' ? 'raises the stake to ' + stake : 'plays ' + (s.seen[pid] ? 'seen' : 'blind')} (${pay})`)
    tpNext(s)
  } else if (d.k === 'show' && s.alive.length === 2) {
    const pay = Math.min(cost, s.chips[pid])
    s.chips[pid] -= pay
    s.pot += pay
    const [a, b] = s.alive
    const other = a === pid ? b : a
    const c = cmp(handRank(s.hands[pid]), handRank(s.hands[other]))
    // on equal hands the one who asked for the show loses
    tpEnd(s, c > 0 ? pid : other, true)
  }
}
function tpBot(s) {
  if (s.over || s.phase !== 'play' || !cur(s).bot) return false
  const id = cur(s).id
  const hr = handRank(s.hands[id])
  const strength = hr[0] + (hr[0] === 1 ? hr[1] / 20 : hr[0] === 2 ? hr[1] / 20 : 0)
  if (!s.seen[id] && (s.stake >= 40 || Math.random() < 0.35)) s.seen[id] = true
  const cost = tpCost(s, id)
  const poor = s.chips[id] < cost
  let a
  if (poor) a = s.alive.length === 2 ? 'show' : 'pack'
  else if (hr[0] >= 4) a = s.stake * 2 <= MAXSTAKE && Math.random() < 0.5 ? 'raise' : s.alive.length === 2 && Math.random() < 0.4 ? 'show' : 'chaal'
  else if (hr[0] === 3 || (hr[0] === 2 && hr[1] >= 9)) a = s.alive.length === 2 && Math.random() < 0.3 ? 'show' : 'chaal'
  else if (!s.seen[id]) a = 'chaal'
  else a = s.stake >= 40 && Math.random() < 0.6 ? 'pack' : hr[0] === 2 || Math.random() < 0.55 ? 'chaal' : 'pack'
  if (a === 'raise' && !(s.chips[id] >= s.stake * 2 * (s.seen[id] ? 2 : 1) && s.stake * 2 <= MAXSTAKE)) a = 'chaal'
  tpApply(s, id, { k: a })
  return true
}
