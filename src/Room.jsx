import { useEffect, useRef, useState } from 'react'
import { openTransport } from './net.js'
import { createEngine } from './engine.js'
import { loadGame, getImpl as gameById, meta, roomGames, matchesFilter } from './registry.js'
import { HowButton, HowBody } from './HowTo.jsx'
import { Filters, rangeLabel } from './shell.jsx'
import { GameArt } from './art.jsx'
import { addRecent } from './store.js'
import { roomCode } from './util.js'

function useRoom(code, role, me, onNewCode) {
  const [snap, setSnap] = useState(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('connecting')
  const [via, setVia] = useState('')
  const [progress, setProgress] = useState('')
  const api = useRef({ send: () => {} })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let saved = null
    try {
      saved = JSON.parse(sessionStorage.getItem('pp-host-' + code) || 'null')
    } catch {}
    if (role === 'host' && saved?.gameId) loadGame(saved.gameId).catch(() => {}).finally(() => setReady(true))
    else setReady(true)
  }, [code, role])

  useEffect(() => {
    if (!ready) return
    let dead = false
    let transport = null
    let timers = []

    if (role === 'host') {
      const key = 'pp-host-' + code
      let saved = null
      try {
        saved = JSON.parse(sessionStorage.getItem(key) || 'null')
      } catch {}
      const engine = createEngine(code, me, saved)
      const publish = () => {
        const s = engine.snapshot()
        setSnap(s)
        sessionStorage.setItem(key, JSON.stringify(engine.raw()))
        transport?.send(s)
      }
      api.current = {
        send: (a) => {
          const go = () => {
            engine.handle({ t: 'act', id: me.id, a })
            publish()
          }
          if (a.k === 'pick') loadGame(a.gameId).then(go).catch(() => setError('Could not load the game. Check your connection.'))
          else go()
        },
      }
      const connect = () =>
        openTransport(
          code,
          'host',
          (msg) => {
            engine.handle(msg)
            publish()
          },
          (st, detail) => {
            if (dead) return
            if (st === 'lost') {
              setStatus('reconnecting')
              setTimeout(connect, 2500)
            } else if (st === 'progress') setProgress(detail || '')
          },
        )
          .then((t) => {
            if (dead) return t.close()
            transport = t
            setStatus('online')
            setVia(t.kind)
            publish()
          })
          .catch((e) => {
            if (dead) return
            if (e.message === 'CODE_TAKEN') onNewCode()
            else setError(e.message)
          })
      connect()
      publish()
      const hb = setInterval(publish, 10000)
      return () => {
        dead = true
        clearInterval(hb)
        transport?.close()
      }
    }

    // client
    let lastEpoch = null
    let lastSeq = -1
    let got = false
    const join = () => transport?.send({ t: 'join', id: me.id, name: me.name })
    api.current = { send: (a) => transport?.send({ t: 'act', id: me.id, a }) }
    const onMsg = (msg) => {
      if (msg.t !== 'state') return
      if (msg.epoch === lastEpoch && msg.seq <= lastSeq) return
      lastEpoch = msg.epoch
      lastSeq = msg.seq
      got = true
      setSnap(msg)
      setStatus('online')
    }
    const connect = () =>
      openTransport(code, 'client', onMsg, (st, detail) => {
        if (dead) return
        if (st === 'lost') {
          setStatus('reconnecting')
          transport?.close()
          setTimeout(connect, 2500)
        } else if (st === 'progress') setProgress(detail || '')
      })
        .then((t) => {
          if (dead) return t.close()
          transport = t
          setVia(t.kind)
          join()
        })
        .catch((e) => {
          if (dead) return
          if (e.message === 'NO_ROOM') setError('No room with this code. Check the code, and ask the host to keep their screen open.')
          else setError(e.message)
        })
    connect()
    const retry = setInterval(() => {
      if (!got) join()
    }, 2500)
    const noRoom = setTimeout(() => !got && !dead && setError('No room with this code. Check the code, and ask the host to keep their screen open.'), 14000)
    const onVisible = () => document.visibilityState === 'visible' && join()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
    return () => {
      dead = true
      clearInterval(retry)
      clearTimeout(noRoom)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
      transport?.send({ t: 'leave', id: me.id })
      transport?.close()
    }
  }, [code, role, ready])

  return { snap, error, status, via, progress, send: (a) => api.current.send(a) }
}

export default function Room({ code, role, me, wish, onLeave, onNewCode }) {
  const { snap, error, status, via, progress, send } = useRoom(code, role, me, onNewCode)
  const isHost = role === 'host'
  const [, force] = useState(0)
  const gid = snap?.room?.gameId
  useEffect(() => {
    if (gid && !gameById(gid)) loadGame(gid).then(() => force((n) => n + 1)).catch(() => {})
  }, [gid])
  const playingNow = snap?.room?.phase === 'playing' && gid
  useEffect(() => {
    if (playingNow) addRecent(gid)
  }, [playingNow, gid])

  if (error)
    return (
      <div className="app center">
        <div className="card pop">
          <h3>Oops</h3>
          <p>{error}</p>
          <button className="btn" onClick={onLeave}>Back</button>
        </div>
      </div>
    )
  if (!snap)
    return (
      <div className="app center">
        <div className="card pop">
          <div className="bulb">💡</div>
          <p>{isHost ? 'Creating room...' : `Joining room ${code}...`}</p>
          {progress && <p className="muted small">{progress}</p>}
          <button className="btn ghost" onClick={onLeave}>Cancel</button>
        </div>
      </div>
    )
  const rejected = snap.rejected?.[me.id]
  if (rejected || (!isHost && !snap.room.players.some((p) => p.id === me.id) && snap.room.phase !== 'lobby'))
    return (
      <div className="app center">
        <div className="card pop">
          <p>{rejected || 'This game already started. Wait for the next round.'}</p>
          <button className="btn" onClick={onLeave}>Back</button>
        </div>
      </div>
    )

  const { room } = snap
  const view = snap.views[me.id]
  const game = room.gameId ? gameById(room.gameId) : null
  const playing = room.phase === 'playing' && view
  if (playing && !game)
    return (
      <div className="app center">
        <div className="card pop"><div className="bulb">💡</div><p>Loading game...</p></div>
      </div>
    )

  return (
    <div className="app">
      <header className="top">
        <button className="btn small ghost" onClick={() => (isHost && playing ? send({ k: 'lobby' }) : onLeave())}>
          {isHost && playing ? '← Lobby' : 'Leave'}
        </button>
        <b>Room {room.code}</b>
        <span className="muted small">
          {status === 'online' ? '🟢' : '🟡'} {room.players.length}
          {via && via !== 'local' && <span className="viatag" title={via === 'peer' ? 'Direct phone-to-phone connection' : via === 'supabase' ? 'Online relay connection' : 'Direct + online relay'}>{via === 'peer' ? 'direct' : via === 'supabase' ? 'relay' : 'direct+relay'}</span>}
        </span>
      </header>
      {playing && <div className="gamebar"><b>{meta(room.gameId)?.emoji} {meta(room.gameId)?.name}</b><HowButton id={room.gameId} /></div>}
      {playing ? (
        <>
          <game.Board v={view} me={me.id} players={room.players} isHost={isHost} send={(d) => send({ k: 'g', d })} />
          {isHost && <button className="btn ghost" onClick={() => send({ k: 'lobby' })}>End game, back to lobby</button>}
        </>
      ) : (
        <Lobby room={room} me={me} isHost={isHost} send={send} wish={wish} />
      )}
    </div>
  )
}

function Lobby({ room, me, isHost, send, wish }) {
  const [filter, setFilter] = useState('all')
  const [sel, setSel] = useState(wish && roomGames.some((g) => g.id === wish) ? wish : null)
  const [copied, setCopied] = useState(false)
  const [modeSel, setMode] = useState('standard')
  const link = `${location.origin}${location.pathname}?room=${room.code}${new URLSearchParams(location.search).has('local') ? '&local' : ''}`
  const n = room.players.length
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Campus Arcade', text: `Join my game room ${room.code}`, url: link })
      else {
        await navigator.clipboard.writeText(link)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {}
  }
  const chosen = sel && roomGames.find((g) => g.id === sel)
  const mode = chosen?.modes && chosen.modes[modeSel] ? modeSel : 'standard'
  return (
    <div className={'stack' + (chosen ? ' with-bar' : '')}>
      <div className="card center pop">
        <p className="muted">Room code - friends type this to join</p>
        <div className="roomcode">{room.code}</div>
        <button className="btn ghost" onClick={share}>{copied ? 'Link copied ✔' : 'Share invite link'}</button>
      </div>
      <div className="card players-card">
        <h3>Players ({n}/10)</h3>
        <div className="pchips">
          {room.players.map((p) => (
            <span className="pchip pop" key={p.id}>
              {p.id === room.hostId ? '👑 ' : ''}{p.name}{p.id === me.id ? ' (you)' : ''}
              {isHost && p.id !== me.id && <button aria-label={`Remove ${p.name}`} onClick={() => send({ k: 'kick', id: p.id })}>✕</button>}
            </span>
          ))}
        </div>
      </div>
      <h2>{isHost ? 'Pick a game' : 'Games'}</h2>
      <Filters value={filter} onChange={setFilter} />
      <div className="grid">
        {roomGames.filter((g) => matchesFilter(g, filter)).map((g) => {
          const ok = n >= g.min && n <= g.max
          return (
            <button key={g.id} className={'gcard' + (sel === g.id ? ' on' : '') + (ok ? '' : ' dim')} onClick={() => setSel(g.id)}>
              <GameArt id={g.id} className="lobby-art" />
              <span className="muted small">{rangeLabel(g)}</span>
              <span className="muted small">{g.blurb}</span>
              {!ok && <span className="tag bad-text">Needs {g.min === g.max ? g.min : `${g.min}-${g.max}`} players (you have {n})</span>}
            </button>
          )
        })}
      </div>
      {chosen && (
        <div className="card pop">
          <h3>{chosen.emoji} {chosen.name}</h3>
          {chosen.modes && (
            <div className="hrow">
              {Object.entries(chosen.modes).map(([k, m]) => (
                <button key={k} className={'btn' + (mode === k ? '' : ' ghost')} onClick={() => setMode(k)}>{m.name}</button>
              ))}
            </div>
          )}
          {chosen.modes && <p className="muted small">{chosen.modes[mode].desc}</p>}
          <HowBody id={chosen.id} mode={mode} />
          {!isHost && <p className="muted">Only the host can start. Tell them what you want to play!</p>}
        </div>
      )}
      {!isHost && !chosen && <p className="muted center">Waiting for the host to start a game...</p>}
      {chosen && (
        <div className="startbar">
          <div className="sb-info">
            <b>{chosen.emoji} {chosen.name}</b>
            <span className="muted small">{rangeLabel(chosen)} · {n} in room</span>
          </div>
          {isHost ? (
            <button className="btn" disabled={n < chosen.min || n > chosen.max} onClick={() => send({ k: 'pick', gameId: chosen.id, mode })}>
              {n < chosen.min || n > chosen.max ? `Needs ${chosen.min === chosen.max ? chosen.min : chosen.min + '-' + chosen.max}` : 'Start game'}
            </button>
          ) : (
            <span className="muted small">Host starts the game</span>
          )}
        </div>
      )}
    </div>
  )
}
