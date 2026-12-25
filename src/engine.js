// The "host" phone runs this. It owns the truth: players, which game is on, and the game state.
// Everyone else just sends actions here and receives a personal view of the state.
import { getImpl as gameById, meta } from './registry.js'
import { uid } from './util.js'

export const MAX_PLAYERS = 10

export function createEngine(code, me, saved) {
  const s = saved || {
    epoch: uid(),
    seq: 0,
    code,
    hostId: me.id,
    players: [],
    phase: 'lobby',
    gameId: null,
    game: null,
    rejected: {},
  }
  const addPlayer = (id, name) => {
    const clean = String(name || 'Player').trim().slice(0, 14) || 'Player'
    const existing = s.players.find((p) => p.id === id)
    if (existing) {
      // Same device rejoining (stable id): reattach to the old seat - never a
      // duplicate entry, and allowed back in even after the game started.
      existing.name = clean
      delete s.rejected[id]
      return true
    }
    if (s.phase !== 'lobby') {
      s.rejected[id] = 'This game already started. Wait for the next round.'
      return false
    }
    if (s.players.length >= MAX_PLAYERS) {
      s.rejected[id] = 'Room is full (10 players max).'
      return false
    }
    s.players.push({ id, name: clean })
    delete s.rejected[id]
    return true
  }
  if (!saved) addPlayer(me.id, me.name)
  else addPlayer(me.id, me.name)

  const toLobby = () => {
    s.phase = 'lobby'
    s.gameId = null
    s.game = null
  }

  function handle(msg) {
    try {
      if (msg.t === 'join') addPlayer(msg.id, msg.name)
      else if (msg.t === 'leave') {
        if (msg.id !== s.hostId && s.phase === 'lobby') s.players = s.players.filter((p) => p.id !== msg.id)
      } else if (msg.t === 'act') {
        if (!s.players.some((p) => p.id === msg.id)) return
        const a = msg.a
        const isHost = msg.id === s.hostId
        if (a.k === 'pick' && isHost && s.phase === 'lobby') {
          const g = gameById(a.gameId)
          const m = meta(a.gameId)
          if (g && m && !m.solo && s.players.length >= m.min && s.players.length <= m.max) {
            s.phase = 'playing'
            s.gameId = a.gameId
            s.game = g.start(s.players, a.mode)
          }
        } else if (a.k === 'lobby' && isHost) toLobby()
        else if (a.k === 'kick' && isHost && s.phase === 'lobby' && a.id !== s.hostId) {
          s.players = s.players.filter((p) => p.id !== a.id)
          s.rejected[a.id] = 'The host removed you from the room.'
        } else if (a.k === 'g' && s.phase === 'playing') {
          gameById(s.gameId).act(s.game, msg.id, a.d, s.players, isHost)
        }
      }
    } catch (e) {
      console.error('action failed', e)
    }
  }

  function snapshot() {
    s.seq++
    const views = {}
    if (s.phase === 'playing') {
      const g = gameById(s.gameId)
      for (const p of s.players) views[p.id] = g.view(s.game, p.id, s.players)
    }
    return {
      t: 'state',
      epoch: s.epoch,
      seq: s.seq,
      room: { code: s.code, hostId: s.hostId, players: s.players, phase: s.phase, gameId: s.gameId },
      views,
      rejected: s.rejected,
    }
  }

  return { handle, snapshot, raw: () => s }
}
