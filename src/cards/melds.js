// Meld finder used by Indian Rummy and Gin Rummy. Finds the best grouping of a hand with a bitmask DP.
const INF = 1e9
const popc = (m) => { let c = 0; while (m) { m &= m - 1; c++ } return c }
const low = (m) => 31 - Math.clz32(m & -m)

export const rummyPts = (c, wild) => (c.s === 'J' ? 0 : c.r >= 11 ? 10 : c.r === 14 ? 10 : c.r)
export const ginPts = (c) => (c.r === 14 ? 1 : c.r >= 11 ? 10 : c.r)

// Indian rummy meld type of a card list: 'pure' | 'seq' | 'set' | null. Jokers: printed jokers and cards of the wild rank.
export function indianType(cards, wild) {
  if (cards.length < 3) return null
  const isJ = (c) => c.s === 'J' || c.r === wild
  const nj = cards.filter((c) => !isJ(c))
  const jc = cards.length - nj.length
  if (!nj.length) return null
  const suits = new Set(nj.map((c) => c.s))
  const ranks = nj.map((c) => c.r)
  const distinct = new Set(ranks).size === ranks.length
  // sequence
  if (suits.size === 1 && distinct && cards.length <= 14) {
    const tryRanks = (rs) => {
      const mn = Math.min(...rs), mx = Math.max(...rs)
      return mx - mn + 1 - rs.length <= jc && mx - mn + 1 <= cards.length
    }
    let ok = tryRanks(ranks)
    if (!ok && ranks.includes(14)) ok = tryRanks(ranks.map((r) => (r === 14 ? 1 : r)))
    if (ok) {
      // pure: no jokers used as substitutes. A wild-rank card sitting at its natural place still counts as pure.
      if (jc === 0) return 'pure'
      return pureWithWildNatural(cards, wild) ? 'pure' : 'seq'
    }
  }
  if (new Set(ranks).size === 1 && suits.size === nj.length && cards.length <= 4) return 'set'
  return null
}
function pureWithWildNatural(cards, wild) {
  // pure only if no printed joker and all cards are the same suit and consecutive (wild-rank cards in natural place)
  if (cards.some((c) => c.s === 'J')) return false
  if (new Set(cards.map((c) => c.s)).size !== 1) return false
  const rs = cards.map((c) => c.r)
  if (new Set(rs).size !== rs.length) return false
  const chk = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length - 1] - s[0] === s.length - 1 }
  return chk(rs) || (rs.includes(14) && chk(rs.map((r) => (r === 14 ? 1 : r))))
}
export function ginType(cards) {
  if (cards.length < 3) return null
  const r = cards.map((c) => c.r)
  if (new Set(r).size === 1 && new Set(cards.map((c) => c.s)).size === cards.length && cards.length <= 4) return 'set'
  if (new Set(cards.map((c) => c.s)).size === 1 && new Set(r).size === r.length) {
    const a = r.map((x) => (x === 14 ? 1 : x)).sort((x, y) => x - y)
    if (a[a.length - 1] - a[0] === a.length - 1) return 'seq'
  }
  return null
}

function groupsOf(cards, typeFn) {
  const n = cards.length
  const out = []
  for (let m = 7; m < 1 << n; m++) {
    if (popc(m) < 3) continue
    const sub = []
    for (let i = 0; i < n; i++) if (m & (1 << i)) sub.push(cards[i])
    const t = typeFn(sub)
    if (t) out.push({ mask: m, type: t, low: low(m) })
  }
  return out
}

function dp(n, pts, groups, need) {
  // need: 'indian' (pure + >=2 seqs), 'pure' (pure only), 'none'
  const by = Array.from({ length: n }, () => [])
  for (const g of groups) by[g.low].push(g)
  const memo = new Map()
  const full = (1 << n) - 1
  const go = (mask, pure, seqs) => {
    if (!mask) return need === 'indian' ? (pure && seqs >= 2 ? [0, null] : [INF, null]) : need === 'pure' ? (pure ? [0, null] : [INF, null]) : [0, null]
    const key = mask * 8 + (pure ? 4 : 0) + seqs
    const hit = memo.get(key)
    if (hit) return hit
    const i = low(mask)
    let best = [INF, null]
    const a = go(mask & ~(1 << i), pure, seqs)[0] + pts[i]
    if (a < best[0]) best = [a, { dead: i }]
    for (const g of by[i]) {
      if ((g.mask & mask) !== g.mask) continue
      const isSeq = g.type === 'pure' || g.type === 'seq'
      const r = go(mask & ~g.mask, pure || g.type === 'pure', Math.min(2, seqs + (isSeq ? 1 : 0)))[0]
      if (r < best[0]) best = [r, { g }]
    }
    memo.set(key, best)
    return best
  }
  const cost = go(full, false, 0)[0]
  if (cost >= INF) return { cost: INF, groups: [], dead: [] }
  const groupsOut = [], dead = []
  let mask = full, pure = false, seqs = 0
  while (mask) {
    const [, ch] = go(mask, pure, seqs)
    if (ch.dead != null) { dead.push(ch.dead); mask &= ~(1 << ch.dead) }
    else {
      groupsOut.push(ch.g)
      const isSeq = ch.g.type === 'pure' || ch.g.type === 'seq'
      pure = pure || ch.g.type === 'pure'
      seqs = Math.min(2, seqs + (isSeq ? 1 : 0))
      mask &= ~ch.g.mask
    }
  }
  return { cost, groups: groupsOut, dead }
}

const toIdx = (cards, r) => ({
  cost: r.cost,
  groups: r.groups.map((g) => ({ type: g.type, ids: cards.filter((_, i) => g.mask & (1 << i)).map((c) => c.id) })),
  dead: r.dead.map((i) => cards[i].id),
})

// Indian rummy: cost (capped at 80), arrangement to show, and whether the hand is a valid declaration.
export function rummyArrange(hand, wild) {
  const pts = hand.map((c) => rummyPts(c, wild))
  const all = groupsOf(hand, (s) => indianType(s, wild))
  const A = dp(hand.length, pts, all, 'indian')
  if (A.cost === 0) return { ...toIdx(hand, A), valid: true, cost: 0 }
  const seqsOnly = all.filter((g) => g.type !== 'set')
  const Bres = dp(hand.length, pts, seqsOnly, 'pure')
  const best = A.cost <= Bres.cost ? A : Bres
  const C = dp(hand.length, pts, all, 'none')
  const cost = Math.min(80, best.cost)
  return { ...toIdx(hand, best.cost >= INF ? C : best.cost === C.cost ? C : best), valid: false, cost, display: toIdx(hand, C) }
}
// Unconstrained deadwood (for bots and display)
export function ginArrange(hand) {
  const pts = hand.map(ginPts)
  const all = groupsOf(hand, ginType)
  return toIdx(hand, dp(hand.length, pts, all, 'none'))
}
export { ginType as ginMeldType }
