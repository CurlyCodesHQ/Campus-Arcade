// Three ways to carry messages between phones. The game never cares which one is used.
//  - "supabase": a free realtime relay (works on mobile data and restrictive wifi). Needs the two env vars.
//  - "peer": direct phone-to-phone via PeerJS/WebRTC (no setup, lowest lag).
//  - "local": same browser, different tabs (add ?local to the address). Used for testing.
//
// When the Supabase keys exist, the host listens on BOTH peer and supabase, and guests try
// peer first and fall back to supabase automatically. So one player on a network that blocks
// direct connections can still join a friend who is on an open network.
// Host sends to everybody, clients send to the host only.

const env = import.meta.env
const hasRelay = () => !!(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)

export const backendName = () => {
  if (new URLSearchParams(location.search).has('local')) return 'local'
  if (hasRelay()) return 'supabase'
  return 'peer'
}

export async function openTransport(code, role, onMsg, onStatus) {
  const kind = backendName()
  if (kind === 'local') return openLocal(code, role, onMsg)
  if (!hasRelay()) return openPeerSmart(code, role, onMsg, onStatus)
  if (role === 'host') return openHostDual(code, onMsg, onStatus)
  return openClientSmart(code, onMsg, onStatus)
}

function openLocal(code, role, onMsg) {
  const bc = new BroadcastChannel('campusarcade-' + code)
  bc.onmessage = (e) => {
    if (e.data.from !== role) onMsg(e.data.msg)
  }
  return { kind: 'local', send: (msg) => bc.postMessage({ from: role, msg }), close: () => bc.close() }
}

// ---------------------------------------------------------------- errors

function errObj(code, message, retryable = false) {
  const e = new Error(message)
  e.code = code
  e.retryable = retryable
  return e
}

// Turn PeerJS error types into something a person can act on.
function mapPeerErr(e) {
  const type = e?.type || 'unknown'
  switch (type) {
    case 'peer-unavailable':
      return errObj('NO_ROOM', 'NO_ROOM')
    case 'unavailable-id':
      return errObj('CODE_TAKEN', 'CODE_TAKEN')
    case 'browser-incompatible':
      return errObj('FATAL', 'This browser cannot make direct connections. Try Chrome or Safari.')
    case 'invalid-id':
    case 'invalid-key':
      return errObj('FATAL', 'The app is misconfigured (invalid PeerJS id/key).')
    case 'webrtc':
      return errObj('WEBRTC', 'Your browser had trouble starting a direct connection.', true)
    case 'network':
    case 'server-error':
      return errObj('SIGNAL', 'Cannot reach the matchmaking server from this network. Try mobile data once, or another wifi.', true)
    case 'disconnected':
    case 'socket-error':
    case 'socket-closed':
    case 'ssl-unavailable':
      return errObj('SIGNAL', 'The connection to the matchmaking server dropped.', true)
    default:
      return errObj('SIGNAL', 'Connection problem (' + type + ').', true)
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------------------------------------------------------------- ICE config

// STUN finds the public address; TURN relays the traffic when no direct path exists
// (same-router hairpin problems, blocked UDP, symmetric NAT). The TURN entries are the
// free Open Relay project (openrelayproject.org) - no account, no cost, ports 80/443.
// Your own TURN server can be added with VITE_TURN_URL / VITE_TURN_USER / VITE_TURN_PASS.
function iceServers() {
  const servers = [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: 'stun:openrelay.metered.ca:80' },
    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
  ]
  if (env.VITE_TURN_URL)
    servers.push({ urls: env.VITE_TURN_URL.split(',').map((s) => s.trim()), username: env.VITE_TURN_USER || undefined, credential: env.VITE_TURN_PASS || undefined })
  return servers
}

function mkPeer(id) {
  return new Promise(async (resolve, reject) => {
    try {
      const { Peer } = await import('peerjs')
      resolve(
        id
          ? new Peer(id, { debug: 0, pingInterval: 5000, config: { iceServers: iceServers(), iceCandidatePoolSize: 4 } })
          : new Peer({ debug: 0, pingInterval: 5000, config: { iceServers: iceServers(), iceCandidatePoolSize: 4 } }),
      )
    } catch (e) {
      reject(e)
    }
  })
}

// Wait for the peer to register with the signaling server, with a hard timeout
// (PeerJS itself can hang silently on networks that block the socket).
function peerReady(peer, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    let done = false
    const t = setTimeout(() => {
      if (!done) {
        done = true
        reject(errObj('SIGNAL', 'The matchmaking server is not answering on this network. Try mobile data once, or another wifi.', true))
      }
    }, timeoutMs)
    peer.on('open', () => {
      if (!done) {
        done = true
        clearTimeout(t)
        resolve()
      }
    })
    peer.on('error', (e) => {
      if (!done) {
        done = true
        clearTimeout(t)
        reject(mapPeerErr(e))
      }
    })
  })
}

// ---------------------------------------------------------------- peer (single attempt)

async function openPeer(code, role, onMsg, onStatus) {
  const hostId = 'campusarcade-v1-' + code
  if (role === 'host') {
    const peer = await mkPeer(hostId)
    try {
      await peerReady(peer)
    } catch (e) {
      peer.destroy()
      throw e
    }
    const conns = new Set()
    peer.on('error', () => {})
    peer.on('disconnected', () => {
      try {
        peer.reconnect()
      } catch {}
    })
    peer.on('connection', (conn) => {
      conns.add(conn)
      conn.on('data', onMsg)
      conn.on('close', () => conns.delete(conn))
      conn.on('error', () => conns.delete(conn))
    })
    return {
      kind: 'peer',
      send: (msg) => conns.forEach((c) => c.open && c.send(msg)),
      close: () => peer.destroy(),
    }
  }

  // client
  const peer = await mkPeer(null)
  try {
    await peerReady(peer)
  } catch (e) {
    peer.destroy()
    throw e
  }
  peer.on('disconnected', () => {
    try {
      peer.reconnect()
    } catch {}
  })

  // Try to open the data connection twice (a failed ICE race often works on retry).
  for (let attempt = 1; attempt <= 2; attempt++) {
    const conn = peer.connect(hostId, { reliable: true })
    const opened = await new Promise((resolve) => {
      let done = false
      const finish = (v) => {
        if (!done) {
          done = true
          clearTimeout(t)
          resolve(v)
        }
      }
      const t = setTimeout(() => finish(false), 8000)
      conn.on('open', () => finish(true))
      conn.on('error', () => finish(false))
      conn.on('iceStateChanged', (s) => {
        if (s === 'failed' || s === 'closed') finish(false)
      })
      // The signaling server answers fast when no host has this code - don't wait out the timer.
      peer.on('error', (e) => {
        if (e?.type === 'peer-unavailable') finish('noroom')
      })
    })
    if (opened === 'noroom') {
      peer.destroy()
      throw errObj('NO_ROOM', 'NO_ROOM')
    }
    if (opened === true) {
      conn.on('data', onMsg)
      conn.on('close', () => onStatus?.('lost'))
      return { kind: 'peer', send: (msg) => conn.open && conn.send(msg), close: () => peer.destroy() }
    }
    try {
      conn.close()
    } catch {}
  }
  peer.destroy()
  throw errObj(
    'DIRECT_BLOCKED',
    'Found the room, but your network blocked the direct connection to the host. Try mobile data once - if that works, the wifi is the problem. Ask the host to set up the free online relay (see README) to fix it for everyone.',
  )
}

// Retry transient signaling failures; never retry definitive answers.
async function openPeerSmart(code, role, onMsg, onStatus) {
  let lastErr = null
  const maxAttempts = role === 'host' ? 3 : 3
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await openPeer(code, role, onMsg, onStatus)
    } catch (e) {
      lastErr = e
      if (!e.retryable || attempt === maxAttempts) throw e
      onStatus?.('progress', 'Connection hiccup - retrying (' + attempt + '/' + (maxAttempts - 1) + ')...')
      await sleep(1000 * attempt)
    }
  }
  throw lastErr
}

// ---------------------------------------------------------------- supabase relay

async function openSupabase(code, role, onMsg, onStatus) {
  const { createClient } = await import('@supabase/supabase-js')
  const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
    realtime: { params: { eventsPerSecond: 20 } },
  })
  const ch = sb.channel('campusarcade-' + code, { config: { broadcast: { self: false }, private: false } })
  ch.on('broadcast', { event: 'm' }, ({ payload }) => {
    if (payload.from !== role) onMsg(payload.msg)
  })
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(errObj('RELAY', 'The online relay is not answering. Check the internet connection.', true)), 12000)
      ch.subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(timer)
          resolve()
        } else if (status === 'CHANNEL_ERROR') {
          clearTimeout(timer)
          reject(
            errObj(
              'RELAY',
              'The online relay refused the room' + (err?.message ? ' (' + err.message + ')' : '') +
                '. In Supabase, check Realtime is enabled and public channels are allowed (see README).',
            ),
          )
        } else if (status === 'TIMED_OUT') {
          clearTimeout(timer)
          reject(errObj('RELAY', 'The online relay timed out. Check the internet connection.', true))
        } else if (status === 'CLOSED') {
          onStatus?.('lost')
        }
      })
    })
  } catch (e) {
    try {
      sb.removeChannel(ch)
      sb.realtime.disconnect()
    } catch {}
    throw e
  }
  return {
    kind: 'supabase',
    send: (msg) => ch.send({ type: 'broadcast', event: 'm', payload: { from: role, msg } }),
    close: () => {
      sb.removeChannel(ch)
      sb.realtime.disconnect()
    },
  }
}

// ---------------------------------------------------------------- dual / fallback combos

// Host with relay keys: listen on BOTH peer and supabase. Guests can then join through
// whichever path their network allows. Succeeds if at least one path opens; a taken code
// on the peer path still forces a fresh code so the code means the same room everywhere.
async function openHostDual(code, onMsg, onStatus) {
  onStatus?.('progress', 'Opening room (direct + online relay)...')
  const [p, s] = await Promise.allSettled([
    openPeerSmart(code, 'host', onMsg, (st) => {
      if (st === 'lost') onStatus?.('progress', 'Direct link had a hiccup - the online relay still works.')
    }),
    openSupabase(code, 'host', onMsg, (st) => {
      if (st === 'lost') onStatus?.('progress', 'Online relay dropped - direct joins still work.')
    }),
  ])
  const ok = [p, s].filter((r) => r.status === 'fulfilled').map((r) => r.value)
  if (p.status === 'rejected' && p.reason?.message === 'CODE_TAKEN') {
    ok.forEach((t) => t.close())
    throw p.reason
  }
  if (!ok.length) {
    throw errObj('ALL_FAILED', 'Could not open the room. ' + [p, s].map((r) => (r.status === 'rejected' ? r.reason?.message : '')).filter(Boolean).join(' '))
  }
  if (p.status === 'rejected') onStatus?.('progress', 'Direct link unavailable on this network - room is running on the online relay only.')
  if (s.status === 'rejected') onStatus?.('progress', 'Online relay unavailable - room is running on direct connections only.')
  return {
    kind: ok.map((t) => t.kind).join('+'),
    send: (msg) => ok.forEach((t) => { try { t.send(msg) } catch {} }),
    close: () => ok.forEach((t) => t.close()),
  }
}

// Guest with relay keys: try the direct link first (lowest lag), then the relay.
async function openClientSmart(code, onMsg, onStatus) {
  let peerErr = null
  try {
    return await openPeerSmart(code, 'client', onMsg, onStatus)
  } catch (e) {
    peerErr = e
  }
  onStatus?.('progress', 'Direct connection did not work - trying the online relay...')
  try {
    return await openSupabase(code, 'client', onMsg, onStatus)
  } catch (relayErr) {
    if (peerErr?.message === 'NO_ROOM') throw errObj('NO_ROOM', 'NO_ROOM')
    throw errObj(
      'ALL_FAILED',
      (peerErr?.code === 'DIRECT_BLOCKED'
        ? peerErr.message
        : 'Could not join directly (' + (peerErr?.message || 'unknown') + ').') + ' The online relay also failed: ' + (relayErr?.message || 'unknown'),
    )
  }
}
