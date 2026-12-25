// Crazy Eights, Go Fish, Old Maid, Bluff, Sevens, War, Donkey. All keep plain JSON state so the host can save it.
import { newShuffled, makeSeats, seatTarget, say, runBots, sortHand, seatName, next, rnd, rndPick, cardText, RANK_LABEL, SUIT_NAME, SUIT_SYM, makeDeck } from './kit.js'
import { shuffle } from '../util.js'

const cur = (s) => s.seats[s.turn]
const win = (s, ids, msg) => {
  s.over = true
  s.winners = ids
  say(s, msg)
}
const mkHands = (s) => Object.fromEntries(s.seats.map((x) => [x.id, []]))

/* ============================ CRAZY EIGHTS ============================ */
export const eights = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 2))
    const s = { seats, deck: newShuffled(), hands: mkHands({ seats }), turn: 0, discard: [], suit: null, over: false, logs: [], drew: 0 }
    const n = seats.length === 2 ? 7 : 5
    for (const x of seats) for (let i = 0; i < n; i++) s.hands[x.id].push(s.deck.pop())
    let top = s.deck.pop()
    while (top.r === 8) { s.deck.unshift(top); top = s.deck.pop() }
    s.discard = [top]
    s.suit = top.s
    for (const x of seats) s.hands[x.id] = sortHand(s.hands[x.id])
    say(s, `${seats[0].name} starts`)
    runBots(s, eightsBot)
    return s
  },
  act(s, pid, d) {
    if (s.over || cur(s).id !== pid) return
    eightsApply(s, pid, d)
    runBots(s, eightsBot)
  },
  view(s, pid) {
    const top = s.discard[s.discard.length - 1]
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, n: s.hands[x.id].length })),
      hand: s.hands[pid] || [], top, suit: s.suit, turnId: cur(s).id, deckLeft: s.deck.length,
      playable: cur(s).id === pid ? s.hands[pid].filter((c) => eightsOk(s, c)).map((c) => c.id) : [],
      over: s.over, winners: s.winners || [], logs: s.logs, drew: s.drew,
    }
  },
}
const eightsOk = (s, c) => c.r === 8 || c.s === s.suit || c.r === s.discard[s.discard.length - 1].r
function eightsDraw(s) {
  if (!s.deck.length && s.discard.length > 1) {
    const top = s.discard.pop()
    s.deck = shuffle(s.discard)
    s.discard = [top]
  }
  return s.deck.pop() || null
}
function eightsApply(s, pid, d) {
  const hand = s.hands[pid]
  const nm = seatName(s, pid)
  if (d.k === 'play') {
    const c = hand.find((x) => x.id === d.id)
    if (!c || !eightsOk(s, c)) return
    if (c.r === 8 && !'SHDC'.includes(d.suit || 'x')) return
    hand.splice(hand.indexOf(c), 1)
    s.discard.push(c)
    s.suit = c.r === 8 ? d.suit : c.s
    s.drew = 0
    say(s, `${nm} played ${cardText(c)}${c.r === 8 ? ' and called ' + SUIT_NAME[s.suit] : ''}`)
    if (!hand.length) return win(s, [pid], `${nm} wins!`)
    s.turn = next(s.turn, s.seats.length)
  } else if (d.k === 'draw') {
    if (hand.some((c) => eightsOk(s, c))) return
    const c = eightsDraw(s)
    if (!c) { say(s, `${nm} has nothing to draw and passes`); s.drew = 0; s.turn = next(s.turn, s.seats.length); return }
    hand.push(c)
    s.hands[pid] = sortHand(hand)
    s.drew++
    say(s, `${nm} draws a card`)
  }
}
function eightsBot(s) {
  if (s.over || !cur(s).bot) return false
  const id = cur(s).id
  const hand = s.hands[id]
  const ok = hand.filter((c) => eightsOk(s, c))
  if (!ok.length) { eightsApply(s, id, { k: 'draw' }); return true }
  const plain = ok.filter((c) => c.r !== 8)
  const c = plain.length ? plain.sort((a, b) => b.r - a.r)[0] : ok[0]
  const count = {}
  hand.forEach((x) => (count[x.s] = (count[x.s] || 0) + 1))
  const suit = Object.keys(count).sort((a, b) => count[b] - count[a])[0] || 'S'
  eightsApply(s, id, { k: 'play', id: c.id, suit })
  return true
}

/* ============================ GO FISH ============================ */
export const gofish = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 2))
    const s = { seats, deck: newShuffled(), hands: mkHands({ seats }), books: Object.fromEntries(seats.map((x) => [x.id, []])), turn: 0, over: false, logs: [], last: null }
    const n = seats.length > 3 ? 5 : 7
    for (const x of seats) for (let i = 0; i < n; i++) s.hands[x.id].push(s.deck.pop())
    for (const x of seats) { gfBooks(s, x.id); s.hands[x.id] = sortHand(s.hands[x.id]) }
    say(s, `${seats[0].name} goes first`)
    gfSkip(s)
    runBots(s, gfBot)
    return s
  },
  act(s, pid, d) {
    if (s.over || cur(s).id !== pid) return
    gfApply(s, pid, d)
    runBots(s, gfBot)
  },
  view(s, pid) {
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, n: s.hands[x.id].length, books: s.books[x.id] })),
      hand: sortHand(s.hands[pid] || []), turnId: cur(s).id, deckLeft: s.deck.length, over: s.over, winners: s.winners || [], logs: s.logs,
    }
  },
}
function gfBooks(s, id) {
  const by = {}
  s.hands[id].forEach((c) => (by[c.r] = (by[c.r] || 0) + 1))
  for (const r of Object.keys(by)) if (by[r] === 4) {
    s.books[id].push(Number(r))
    s.hands[id] = s.hands[id].filter((c) => c.r !== Number(r))
    say(s, `${seatName(s, id)} laid down a book of ${RANK_LABEL(Number(r))}s`)
  }
}
function gfDone(s) {
  if (s.seats.reduce((a, x) => a + s.books[x.id].length, 0) < 13) return false
  const best = Math.max(...s.seats.map((x) => s.books[x.id].length))
  win(s, s.seats.filter((x) => s.books[x.id].length === best).map((x) => x.id), `All 13 books made. Winner: ${s.seats.filter((x) => s.books[x.id].length === best).map((x) => x.name).join(' & ')}`)
  return true
}
// Players holding no cards draw from the pond. If the current player has nobody to ask, the game is over.
function gfSkip(s) {
  for (const x of s.seats) {
    if (!s.hands[x.id].length) {
      const c = s.deck.pop()
      if (c) { s.hands[x.id].push(c); gfBooks(s, x.id) }
    }
  }
  if (gfDone(s)) return
  for (let i = 0; i < s.seats.length; i++) {
    const id = cur(s).id
    const canAsk = s.hands[id].length && s.seats.some((x) => x.id !== id && s.hands[x.id].length)
    if (canAsk) return
    s.turn = next(s.turn, s.seats.length)
  }
  const best = Math.max(...s.seats.map((x) => s.books[x.id].length))
  win(s, s.seats.filter((x) => s.books[x.id].length === best).map((x) => x.id), 'No cards left to ask for. Game over.')
}
function gfApply(s, pid, d) {
  if (d.k !== 'ask') return
  const target = s.seats.find((x) => x.id === d.to)
  if (!target || target.id === pid || !s.hands[target.id].length) return
  const hand = s.hands[pid]
  if (!hand.some((c) => c.r === d.r)) return
  const nm = seatName(s, pid)
  const got = s.hands[target.id].filter((c) => c.r === d.r)
  if (got.length) {
    s.hands[target.id] = s.hands[target.id].filter((c) => c.r !== d.r)
    hand.push(...got)
    say(s, `${nm} asked ${target.name} for ${RANK_LABEL(d.r)}s and got ${got.length}. Goes again`)
    gfBooks(s, pid)
    if (gfDone(s)) return
    s.hands[pid] = sortHand(s.hands[pid])
    gfSkip(s)
  } else {
    const c = s.deck.pop()
    say(s, `${nm} asked ${target.name} for ${RANK_LABEL(d.r)}s. Go fish!`)
    if (c) {
      hand.push(c)
      if (c.r === d.r) say(s, `${nm} fished the ${RANK_LABEL(d.r)} they wanted and goes again`)
      else s.turn = next(s.turn, s.seats.length)
      gfBooks(s, pid)
      if (gfDone(s)) return
      s.hands[pid] = sortHand(s.hands[pid])
    } else s.turn = next(s.turn, s.seats.length)
    if (!s.over) gfSkip(s)
  }
}
function gfBot(s) {
  if (s.over || !cur(s).bot) return false
  const id = cur(s).id
  const hand = s.hands[id]
  if (!hand.length) { gfSkip(s); return true }
  const targets = s.seats.filter((x) => x.id !== id && s.hands[x.id].length)
  if (!targets.length) { s.turn = next(s.turn, s.seats.length); gfSkip(s); return true }
  // ask for the rank we hold most of
  const by = {}
  hand.forEach((c) => (by[c.r] = (by[c.r] || 0) + 1))
  const ranks = Object.keys(by).sort((a, b) => by[b] - by[a] + (Math.random() - 0.5))
  gfApply(s, id, { k: 'ask', to: rndPick(targets).id, r: Number(ranks[0]) })
  return true
}

/* ============================ OLD MAID ============================ */
export const oldmaid = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 3))
    const deck = newShuffled().filter((c) => !(c.r === 12 && c.s === 'C'))
    const s = { seats, hands: mkHands({ seats }), out: [], turn: 0, over: false, logs: [], loser: null }
    deck.forEach((c, i) => s.hands[seats[i % seats.length].id].push(c))
    for (const x of seats) omPairs(s, x.id)
    say(s, 'Pairs are thrown away. Whoever ends up with the last Queen is the Old Maid')
    omSkip(s)
    omCheck(s)
    runBots(s, omBot)
    return s
  },
  act(s, pid, d) {
    if (s.over || cur(s).id !== pid) return
    omApply(s, pid, d)
    runBots(s, omBot)
  },
  view(s, pid) {
    const n = s.seats.length
    const t = s.over ? null : omNext(s, s.turn)
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, n: s.hands[x.id].length, out: s.out.includes(x.id) })),
      hand: sortHand(s.hands[pid] || []), turnId: s.over ? null : cur(s).id, drawFrom: t != null ? s.seats[t].id : null,
      drawFromN: t != null ? s.hands[s.seats[t].id].length : 0,
      over: s.over, loser: s.loser, winners: s.winners || [], logs: s.logs,
    }
  },
}
function omPairs(s, id) {
  const by = {}
  s.hands[id].forEach((c) => (by[c.r] = by[c.r] || []).push(c))
  const keep = []
  for (const r of Object.keys(by)) if (by[r].length % 2) keep.push(by[r][by[r].length - 1])
  s.hands[id] = keep
  s.hands[id] = shuffle(keep)
}
function omNext(s, from) {
  const n = s.seats.length
  for (let i = 1; i < n; i++) {
    const j = next(from, n, i)
    if (s.hands[s.seats[j].id].length) return j
  }
  return null
}
function omSkip(s) {
  for (let i = 0; i < s.seats.length && !s.hands[cur(s).id].length; i++) s.turn = next(s.turn, s.seats.length)
}
function omCheck(s) {
  const alive = s.seats.filter((x) => s.hands[x.id].length)
  if (alive.length <= 1) {
    s.over = true
    s.loser = alive[0]?.id || null
    s.winners = s.seats.filter((x) => x.id !== s.loser).map((x) => x.id)
    say(s, s.loser ? `${seatName(s, s.loser)} is stuck with the Old Maid!` : 'Everybody is out')
  }
}
function omApply(s, pid, d) {
  if (d.k !== 'draw') return
  const t = omNext(s, s.turn)
  if (t == null) return
  const from = s.seats[t].id
  const src = s.hands[from]
  const idx = Number.isInteger(d.i) ? d.i : rnd(src.length)
  if (idx < 0 || idx >= src.length) return
  const c = src.splice(idx, 1)[0]
  const mine = s.hands[pid]
  const pair = mine.find((x) => x.r === c.r)
  if (pair) {
    mine.splice(mine.indexOf(pair), 1)
    say(s, `${seatName(s, pid)} took a card from ${seatName(s, from)} and threw a pair of ${RANK_LABEL(c.r)}s`)
  } else {
    mine.push(c)
    s.hands[pid] = shuffle(mine)
    say(s, `${seatName(s, pid)} took a card from ${seatName(s, from)}`)
  }
  if (!src.length) { s.out.push(from); say(s, `${seatName(s, from)} is out of cards and safe`) }
  if (!mine.length && !s.out.includes(pid)) { s.out.push(pid); say(s, `${seatName(s, pid)} is out and safe`) }
  omCheck(s)
  if (s.over) return
  s.turn = next(s.turn, s.seats.length)
  omSkip(s)
}
function omBot(s) {
  if (s.over || !cur(s).bot) return false
  omApply(s, cur(s).id, { k: 'draw' })
  return true
}

/* ============================ BLUFF (CHEAT) ============================ */
const RK = [14, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
export const bluff = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 3))
    const deck = newShuffled({ decks: seats.length > 5 ? 2 : 1 })
    const s = { seats, hands: mkHands({ seats }), pile: [], claim: null, turn: 0, round: 0, over: false, logs: [], last: null, pendingWin: null, decks: seats.length > 5 ? 2 : 1 }
    deck.forEach((c, i) => s.hands[seats[i % seats.length].id].push(c))
    for (const x of seats) s.hands[x.id] = sortHand(s.hands[x.id])
    say(s, `${seats[0].name} starts with Aces`)
    runBots(s, bluffBot)
    return s
  },
  act(s, pid, d) {
    if (s.over || cur(s).id !== pid) return
    bluffApply(s, pid, d)
    runBots(s, bluffBot)
  },
  view(s, pid) {
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, n: s.hands[x.id].length })),
      hand: s.hands[pid] || [], turnId: cur(s).id, pileN: s.pile.length, claim: s.claim, rank: RK[s.round % 13],
      canCall: !!s.claim && cur(s).id === pid, last: s.last, over: s.over, winners: s.winners || [], logs: s.logs,
    }
  },
}
function bluffApply(s, pid, d) {
  const nm = seatName(s, pid)
  const hand = s.hands[pid]
  if (d.k === 'call' && s.claim) {
    const claimant = s.claim.by
    const truth = s.claim.cards.every((c) => c.r === s.claim.rank)
    const loser = truth ? pid : claimant
    s.last = { truth, claimant, caller: pid, cards: s.claim.cards, rank: s.claim.rank }
    say(s, `${nm} calls BLUFF on ${seatName(s, claimant)}: it was ${truth ? 'TRUE' : 'a LIE'}. ${seatName(s, loser)} picks up ${s.pile.length} cards`)
    s.hands[loser] = sortHand([...s.hands[loser], ...s.pile])
    s.pile = []
    s.claim = null
    if (s.pendingWin) {
      if (!truth && s.pendingWin === claimant) s.pendingWin = null
      else return win(s, [s.pendingWin], `${seatName(s, s.pendingWin)} got rid of every card. Winner!`)
    }
    s.round++
    s.turn = s.seats.findIndex((x) => x.id === loser)
  } else if (d.k === 'play') {
    const ids = [...new Set(d.ids || [])]
    if (!ids.length || ids.length > 4 || !ids.every((i) => hand.some((c) => c.id === i))) return
    if (s.pendingWin) return win(s, [s.pendingWin], `${seatName(s, s.pendingWin)} got rid of every card. Winner!`)
    const cards = ids.map((i) => hand.find((c) => c.id === i))
    s.hands[pid] = hand.filter((c) => !ids.includes(c.id))
    s.pile.push(...cards)
    if (s.claim) s.round++
    const rank = RK[s.round % 13]
    s.claim = { by: pid, n: cards.length, rank, cards }
    s.last = null
    say(s, `${nm} puts down ${cards.length} card${cards.length > 1 ? 's' : ''} and says "${cards.length} × ${RANK_LABEL(rank)}"`)
    if (!s.hands[pid].length) s.pendingWin = pid
    s.turn = next(s.turn, s.seats.length)
  }
}
function bluffBot(s) {
  if (s.over || !cur(s).bot) return false
  const id = cur(s).id
  const hand = s.hands[id]
  if (s.claim) {
    const cl = s.claim
    const mine = hand.filter((c) => c.r === cl.rank).length
    const decks = s.decks
    const impossible = mine + cl.n > 4 * decks
    const p = s.pendingWin ? 0.85 : 0.1 + cl.n * 0.07 + (hand.length > 12 ? 0 : 0.05)
    if (impossible || Math.random() < p) { bluffApply(s, id, { k: 'call' }); return true }
  }
  const rank = RK[(s.claim ? s.round + 1 : s.round) % 13]
  const have = hand.filter((c) => c.r === rank)
  let play
  if (have.length) play = have.slice(0, 4)
  else {
    // bluff: shed the lowest cards, one or two
    const cheap = [...hand].sort((a, b) => a.r - b.r)
    play = cheap.slice(0, Math.random() < 0.7 ? 1 : 2)
  }
  bluffApply(s, id, { k: 'play', ids: play.map((c) => c.id) })
  return true
}

/* ============================ SEVENS ============================ */
export const sevens = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 3))
    const deck = newShuffled()
    const s = { seats, hands: mkHands({ seats }), board: { S: [], H: [], D: [], C: [] }, turn: 0, over: false, logs: [], finished: [] }
    deck.forEach((c, i) => s.hands[seats[i % seats.length].id].push(c))
    for (const x of seats) s.hands[x.id] = sortHand(s.hands[x.id])
    const h = seats.findIndex((x) => s.hands[x.id].some((c) => c.r === 7 && c.s === 'D'))
    s.turn = h
    s.must = true
    say(s, `${seats[h].name} holds the 7 of diamonds and starts`)
    runBots(s, sevBot)
    return s
  },
  act(s, pid, d) {
    if (s.over || cur(s).id !== pid) return
    sevApply(s, pid, d)
    runBots(s, sevBot)
  },
  view(s, pid) {
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, n: s.hands[x.id].length })),
      hand: s.hands[pid] || [], board: s.board, turnId: cur(s).id, must: s.must,
      playable: cur(s).id === pid ? sevLegal(s, pid).map((c) => c.id) : [],
      over: s.over, winners: s.winners || [], logs: s.logs,
    }
  },
}
const sevOk = (s, c) => {
  const row = s.board[c.s]
  if (s.must) return c.r === 7 && c.s === 'D'
  if (!row.length) return c.r === 7
  return c.r === Math.min(...row) - 1 || c.r === Math.max(...row) + 1
}
const sevLegal = (s, id) => s.hands[id].filter((c) => sevOk(s, c))
function sevApply(s, pid, d) {
  const nm = seatName(s, pid)
  if (d.k === 'play') {
    const c = s.hands[pid].find((x) => x.id === d.id)
    if (!c || !sevOk(s, c)) return
    s.hands[pid].splice(s.hands[pid].indexOf(c), 1)
    s.board[c.s].push(c.r)
    s.must = false
    say(s, `${nm} played ${cardText(c)}`)
    if (!s.hands[pid].length) {
      win(s, [pid], `${nm} is out of cards and wins!`)
      return
    }
    s.turn = next(s.turn, s.seats.length)
  } else if (d.k === 'pass') {
    if (sevLegal(s, pid).length) return
    say(s, `${nm} has no move and passes`)
    s.turn = next(s.turn, s.seats.length)
  }
}
function sevBot(s) {
  if (s.over || !cur(s).bot) return false
  const id = cur(s).id
  const l = sevLegal(s, id)
  if (!l.length) sevApply(s, id, { k: 'pass' })
  else {
    // prefer cards that unlock our own neighbours, else furthest from 7
    const hand = s.hands[id]
    const score = (c) => (hand.some((x) => x.s === c.s && Math.abs(x.r - c.r) === 1) ? 5 : 0) + Math.abs(c.r - 7)
    sevApply(s, id, { k: 'play', id: l.sort((a, b) => score(b) - score(a))[0].id })
  }
  return true
}

/* ============================ WAR ============================ */
export const war = {
  start(players) {
    const seats = makeSeats(players, 2)
    const deck = newShuffled()
    const s = { seats, piles: { [seats[0].id]: deck.slice(0, 26), [seats[1].id]: deck.slice(26) }, table: null, rounds: 0, over: false, logs: [], stash: [] }
    say(s, 'Flip your top cards. High card wins both!')
    return s
  },
  act(s, pid, d) {
    if (s.over) return
    if (d.k === 'flip') warFlip(s)
    else if (d.k === 'flip10') for (let i = 0; i < 10 && !s.over; i++) warFlip(s)
  },
  view(s, pid) {
    return { seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, n: s.piles[x.id].length })), table: s.table, rounds: s.rounds, over: s.over, winners: s.winners || [], logs: s.logs, stash: s.stash.length }
  },
}
function warFlip(s) {
  const [a, b] = s.seats
  const pa = s.piles[a.id], pb = s.piles[b.id]
  s.rounds++
  if (s.rounds > 600) {
    const w = pa.length === pb.length ? [a.id, b.id] : pa.length > pb.length ? [a.id] : [b.id]
    return win(s, w, 'Round limit reached: most cards wins')
  }
  if (!pa.length || !pb.length) return warEnd(s)
  const ca = pa.shift(), cb = pb.shift()
  const pot = [...s.stash, ca, cb]
  s.stash = []
  s.table = { a: ca, b: cb, war: false }
  if (ca.r === cb.r) {
    // war: three face down, then the next card decides (handled on the next flip)
    const burn = (p) => p.splice(0, Math.min(3, Math.max(0, p.length - 1)))
    pot.push(...burn(pa), ...burn(pb))
    s.stash = pot
    s.table.war = true
    say(s, `WAR! Both flipped ${RANK_LABEL(ca.r)}. ${pot.length} cards are on the line`)
    return warCheck(s)
  }
  const w = ca.r > cb.r ? a : b
  s.piles[w.id].push(...shuffle(pot))
  say(s, `${w.name} wins ${pot.length} cards`)
  warCheck(s)
}
function warCheck(s) {
  const [a, b] = s.seats
  if (!s.piles[a.id].length || !s.piles[b.id].length) warEnd(s)
}
function warEnd(s) {
  const [a, b] = s.seats
  const w = s.piles[a.id].length >= s.piles[b.id].length ? a : b
  win(s, [w.id], `${w.name} wins the war!`)
}

/* ============================ DONKEY ============================ */
const LETTERS = 'DONKEY'
export const donkey = {
  start(players, mode) {
    const seats = makeSeats(players, seatTarget(mode, 4, 3))
    const s = { seats, letters: Object.fromEntries(seats.map((x) => [x.id, 0])), over: false, logs: [], round: 0 }
    donkeyDeal(s)
    return s
  },
  act(s, pid, d) {
    if (s.over) return
    if (d.k === 'next' && s.phase === 'result') { donkeyDeal(s); return }
    if (s.phase === 'pass' && d.k === 'pass') {
      const hand = s.hands[pid]
      if (!hand || s.chosen[pid] != null || !hand.some((c) => c.id === d.id)) return
      s.chosen[pid] = d.id
      for (const x of s.seats) if (x.bot && s.chosen[x.id] == null) s.chosen[x.id] = donkeyBotPick(s, x.id)
      if (s.seats.every((x) => s.chosen[x.id] != null)) donkeyPassAll(s)
    } else if (s.phase === 'grab' && (d.k === 'grab' || d.k === 'force')) {
      const now = Date.now()
      if (d.k === 'grab' && s.grabs[pid] == null) s.grabs[pid] = now
      if (d.k === 'force' && now - s.alertAt < 6000) return
      const humans = s.seats.filter((x) => !x.bot)
      if (d.k === 'force' || humans.every((x) => s.grabs[x.id] != null)) donkeyResolve(s)
    }
  },
  view(s, pid) {
    return {
      seats: s.seats.map((x) => ({ id: x.id, name: x.name, bot: x.bot, letters: LETTERS.slice(0, s.letters[x.id]), chosen: s.chosen ? s.chosen[x.id] != null : false, grabbed: s.grabs ? s.grabs[x.id] != null : false })),
      hand: s.hands[pid] || [], phase: s.phase, round: s.round, myChosen: s.chosen ? s.chosen[pid] != null : false,
      alert: s.phase === 'grab' ? s.alertId : null, alertAt: s.alertAt, order: s.order || null, loser: s.loserId, over: s.over, donkey: s.donkeyId, logs: s.logs,
    }
  },
}
function donkeyDeal(s) {
  const n = s.seats.length
  const deck = []
  const ranks = [14, 13, 12, 11, 10, 9, 8, 7].slice(0, n)
  let id = 0
  for (const r of ranks) for (const su of ['S', 'H', 'D', 'C']) deck.push({ id: id++, r, s: su })
  const sh = shuffle(deck)
  s.hands = Object.fromEntries(s.seats.map((x, i) => [x.id, sortHand(sh.slice(i * 4, i * 4 + 4))]))
  s.round++
  s.phase = 'pass'
  s.chosen = {}
  s.grabs = {}
  s.order = null
  s.loserId = null
  s.alertId = null
  for (const x of s.seats) if (x.bot) s.chosen[x.id] = null
  s.chosen = {}
  say(s, `Round ${s.round}: pick a card to pass to the player on your left. Collect 4 of a kind!`)
  if (s.seats.some((x) => donkeyFour(s.hands[x.id]))) { s.alertId = s.seats.find((x) => donkeyFour(s.hands[x.id])).id; donkeyAlert(s) }
}
const donkeyFour = (h) => h.length === 4 && h.every((c) => c.r === h[0].r)
function donkeyBotPick(s, id) {
  const h = s.hands[id]
  const by = {}
  h.forEach((c) => (by[c.r] = (by[c.r] || 0) + 1))
  const best = Math.max(...Object.values(by))
  const odd = h.filter((c) => by[c.r] < best || best === 1)
  return rndPick(odd.length ? odd : h).id
}
function donkeyPassAll(s) {
  const n = s.seats.length
  const out = {}
  s.seats.forEach((x) => { out[x.id] = s.hands[x.id].find((c) => c.id === s.chosen[x.id]) })
  s.seats.forEach((x, i) => {
    const give = out[x.id]
    const to = s.seats[next(i, n)].id
    s.hands[x.id] = s.hands[x.id].filter((c) => c.id !== give.id)
    s.hands[to].push(give)
  })
  s.chosen = {}
  const four = s.seats.find((x) => donkeyFour(s.hands[x.id]))
  for (const x of s.seats) s.hands[x.id] = sortHand(s.hands[x.id])
  if (four) { s.alertId = four.id; donkeyAlert(s) } else say(s, 'Cards passed. Keep going!')
}
function donkeyAlert(s) {
  s.phase = 'grab'
  s.alertAt = Date.now()
  s.botTimes = {}
  for (const x of s.seats) if (x.bot) s.botTimes[x.id] = s.alertAt + (x.id === s.alertId ? 300 + rnd(600) : 800 + rnd(1700))
  say(s, `${seatName(s, s.alertId)} has four of a kind! Everyone hit GRAB, last one loses a letter!`)
}
function donkeyResolve(s) {
  const t = {}
  for (const x of s.seats) t[x.id] = x.bot ? s.botTimes[x.id] : s.grabs[x.id] ?? Infinity
  // the player with four of a kind is never last
  s.order = [...s.seats].sort((a, b) => t[a.id] - t[b.id]).map((x) => x.id)
  let loser = s.order[s.order.length - 1]
  if (loser === s.alertId && s.order.length > 1) loser = s.order[s.order.length - 2]
  s.loserId = loser
  s.letters[loser]++
  s.phase = 'result'
  say(s, `${seatName(s, loser)} was last and gets the letter ${LETTERS[s.letters[loser] - 1]}`)
  if (s.letters[loser] >= LETTERS.length) {
    s.over = true
    s.donkeyId = loser
    s.winners = s.seats.filter((x) => x.id !== loser).map((x) => x.id)
    say(s, `${seatName(s, loser)} is the DONKEY! 🫏`)
  }
}
