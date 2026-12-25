// Shared helpers for the card games: deck, seats (humans + bots), sorting, bot loop, log.
import { shuffle } from '../util.js'

export const SUITS = ['S', 'H', 'D', 'C']
export const SUIT_NAME = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' }
export const SUIT_SYM = { S: '♠', H: '♥', D: '♦', C: '♣' }
export const RANK_LABEL = (r) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 1: 'A', 0: '🃏' }[r] || String(r))
export const RANK_NAME = (r) => ({ 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace', 1: 'Ace' }[r] || String(r))
export const isRed = (c) => c.s === 'H' || c.s === 'D'
export const isJoker = (c) => c.s === 'J'

// One card: {id, r (2-14, 14 = ace, 0 = joker), s ('S','H','D','C','J')}. ids are unique per deck copy.
export function makeDeck({ decks = 1, jokers = 0 } = {}) {
  const out = []
  let id = 0
  for (let d = 0; d < decks; d++) {
    for (const s of SUITS) for (let r = 2; r <= 14; r++) out.push({ id: id++, r, s })
    for (let j = 0; j < jokers; j++) out.push({ id: id++, r: 0, s: 'J' })
  }
  return out
}
export const newShuffled = (opts) => shuffle(makeDeck(opts))

const BOT_NAMES = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Isha', 'Vikram', 'Anaya']
// Seat humans first, then bots until `target` seats exist. Humans may exceed target (up to max).
export function makeSeats(players, target) {
  const seats = players.map((p) => ({ id: p.id, name: p.name, bot: false }))
  let i = 0
  while (seats.length < target) {
    seats.push({ id: 'bot' + (i + 1), name: BOT_NAMES[i % BOT_NAMES.length], bot: true })
    i++
  }
  return seats
}
// default mode fills to the full table; 'fewer' only fills up to the game's minimum.
export const seatTarget = (mode, full, least) => (mode === 'fewer' ? least : full)

export const seatName = (s, id) => s.seats.find((x) => x.id === id)?.name ?? '?'
export const say = (s, msg) => {
  s.logs = [...(s.logs || []), msg].slice(-5)
}
// Let bots move until it is a human's turn (or the game is over). botStep returns true if it moved.
export function runBots(s, botStep) {
  for (let i = 0; i < 800 && !s.over; i++) if (!botStep(s)) break
}
export const sortHand = (hand, order = 'S H D C') => {
  const o = order.split(' ')
  return [...hand].sort((a, b) => (a.s === 'J') - (b.s === 'J') || o.indexOf(a.s) - o.indexOf(b.s) || a.r - b.r)
}
export const rnd = (n) => Math.floor(Math.random() * n)
export const rndPick = (a) => a[rnd(a.length)]
export const cardText = (c) => (c.s === 'J' ? 'Joker' : RANK_LABEL(c.r) + SUIT_SYM[c.s])
export const next = (i, n, dir = 1) => (((i + dir) % n) + n) % n
