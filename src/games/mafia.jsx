import { pick, shuffle, topVoted, nameOf } from '../util.js'
import { PlayerPicker } from './ui.jsx'

const ROLE_INFO = {
  mafia: ['🔪', 'Mafia', 'Each night, pick someone to eliminate. Stay hidden by day.'],
  doctor: ['💉', 'Doctor', 'Each night, pick one person to protect (even yourself).'],
  detective: ['🔍', 'Detective', 'Each night, check if one person is Mafia.'],
  villager: ['🙂', 'Villager', 'Find the Mafia in the day vote.'],
}

const roleList = (n) => {
  const mafia = n <= 6 ? 1 : n <= 8 ? 2 : 3
  const roles = Array(mafia).fill('mafia')
  roles.push('doctor')
  if (n >= 5) roles.push('detective')
  while (roles.length < n) roles.push('villager')
  return shuffle(roles)
}

const winner = (s) => {
  const alive = Object.keys(s.alive).filter((i) => s.alive[i])
  const m = alive.filter((i) => s.roles[i] === 'mafia').length
  if (m === 0) return 'village'
  if (m >= alive.length - m) return 'mafia'
  return null
}

const startNight = (s) => {
  s.phase = 'night'
  s.night = { mafia: {}, doctor: null, detective: null, done: {} }
}

export const mafia = {
  id: 'mafia',
  name: 'Night Village',
  emoji: '🌙',
  min: 4,
  max: 10,
  blurb: 'Mafia-style hidden roles. Villagers hunt the mafia, the mafia hunts villagers.',
  rules:
    'Everyone gets a secret role. At night the phones do the work: mafia choose a victim, the doctor protects someone, the detective checks someone. Everyone taps something so nobody can tell who has a role. In the morning you learn what happened, discuss out loud, and vote one person out. Village wins when all mafia are gone. Mafia wins when they equal everyone else.',
  start(players) {
    const roles = roleList(players.length)
    const s = { phase: 'role', day: 1, roles: {}, alive: {}, ready: {}, votes: {}, events: '', checks: {}, winner: null, result: '' }
    players.forEach((p, i) => {
      s.roles[p.id] = roles[i]
      s.alive[p.id] = true
    })
    return s
  },
  act(s, pid, d, players, isHost) {
    if (s.phase === 'role' && d.k === 'ready') {
      s.ready[pid] = true
      if (players.every((p) => s.ready[p.id])) startNight(s)
    } else if (s.phase === 'night' && s.alive[pid] && !s.night.done[pid]) {
      const role = s.roles[pid]
      if (d.k === 'sleep' && role === 'villager') s.night.done[pid] = true
      else if (d.k === 'night' && d.target && s.alive[d.target]) {
        if (role === 'mafia' && s.roles[d.target] !== 'mafia') s.night.mafia[pid] = d.target
        else if (role === 'doctor') s.night.doctor = d.target
        else if (role === 'detective' && d.target !== pid) {
          s.night.detective = d.target
          s.checks[pid] = `${nameOf(players, d.target)} is ${s.roles[d.target] === 'mafia' ? 'MAFIA' : 'NOT mafia'}`
        } else return
        s.night.done[pid] = true
      } else return
      const aliveIds = Object.keys(s.alive).filter((i) => s.alive[i])
      if (aliveIds.every((i) => s.night.done[i])) {
        const picks = Object.values(s.night.mafia)
        const victim = picks.length ? pick(picks) : null
        if (victim && victim !== s.night.doctor) {
          s.alive[victim] = false
          s.events = `${nameOf(players, victim)} was eliminated in the night.`
        } else if (victim) s.events = 'Someone was attacked, but the doctor saved them!'
        else s.events = 'A quiet night. Nobody was hurt.'
        s.winner = winner(s)
        s.phase = s.winner ? 'over' : 'day'
        s.votes = {}
      }
    } else if (s.phase === 'day' && d.k === 'toVote' && isHost) s.phase = 'vote'
    else if (s.phase === 'vote' && s.alive[pid] && d.k === 'vote') {
      if (d.target !== 'skip' && !s.alive[d.target]) return
      s.votes[pid] = d.target
      const aliveIds = Object.keys(s.alive).filter((i) => s.alive[i])
      if (aliveIds.every((i) => s.votes[i])) {
        const { top } = topVoted(s.votes)
        if (top && top !== 'skip') {
          s.alive[top] = false
          s.result = `${nameOf(players, top)} was voted out. They were ${ROLE_INFO[s.roles[top]][1]}.`
        } else s.result = 'No majority. Nobody was voted out.'
        s.winner = winner(s)
        s.phase = s.winner ? 'over' : 'result'
      }
    } else if (s.phase === 'result' && d.k === 'night' && isHost) {
      s.day += 1
      startNight(s)
    }
  },
  view(s, pid, players) {
    const role = s.roles[pid]
    return {
      phase: s.phase,
      day: s.day,
      role,
      alive: s.alive,
      readyMe: !!s.ready[pid],
      readyCount: Object.keys(s.ready).length,
      mates: role === 'mafia' ? players.filter((p) => s.roles[p.id] === 'mafia' && p.id !== pid).map((p) => p.name) : [],
      doneMe: !!s.night?.done?.[pid],
      doneCount: s.night ? Object.keys(s.night.done).length : 0,
      aliveCount: Object.values(s.alive).filter(Boolean).length,
      events: s.events,
      check: s.checks[pid] || null,
      myVote: s.votes[pid] || null,
      voteCount: Object.keys(s.votes).length,
      result: s.result,
      winner: s.winner,
      roles: s.phase === 'over' ? s.roles : null,
    }
  },
  Board({ v, me, players, send, isHost }) {
    const [icon, label, help] = ROLE_INFO[v.role]
    const alivePlayers = players.filter((p) => v.alive[p.id])
    const iAmAlive = v.alive[me]
    const sendNight = (t) => send({ k: 'night', target: t })
    return (
      <div className="stack">
        <div className="pill">{v.phase === 'night' ? `🌙 Night ${v.day}` : v.phase === 'role' ? 'Roles' : `☀️ Day ${v.day}`} - {v.aliveCount} alive</div>
        {v.phase === 'role' && (
          <div className="card center pop">
            <p className="muted">Your secret role. Don't show anyone.</p>
            <div className="big">{icon} {label}</div>
            <p>{help}</p>
            {v.mates.length > 0 && <p>Your partner(s): <b>{v.mates.join(', ')}</b></p>}
            <button className="btn" disabled={v.readyMe} onClick={() => send({ k: 'ready' })}>{v.readyMe ? 'Waiting...' : 'Got it'}</button>
            <p className="muted">{v.readyCount}/{players.length} ready</p>
          </div>
        )}
        {v.phase === 'night' && (
          <div className="card center pop dark">
            {!iAmAlive ? (
              <p>You are out. Watch quietly. 👻</p>
            ) : v.doneMe ? (
              <>
                <p className="big">😴 Waiting...</p>
                {v.check && <p>🔍 {v.check}</p>}
                <p className="muted">{v.doneCount}/{v.aliveCount} done</p>
              </>
            ) : v.role === 'villager' ? (
              <>
                <p>Close your eyes. Everybody taps something so nobody can tell who has a role.</p>
                <button className="btn" onClick={() => send({ k: 'sleep' })}>I'm asleep 😴</button>
              </>
            ) : (
              <>
                <h3>{icon} {label}: {v.role === 'mafia' ? 'pick a victim' : v.role === 'doctor' ? 'who do you protect?' : 'who do you check?'}</h3>
                {v.mates.length > 0 && <p className="muted">Partner(s): {v.mates.join(', ')}</p>}
                <PlayerPicker
                  players={alivePlayers.filter((p) => (v.role === 'mafia' ? !v.mates.includes(p.name) && p.id !== me : v.role === 'detective' ? p.id !== me : true))}
                  me={me}
                  includeSelf
                  onPick={sendNight}
                />
              </>
            )}
          </div>
        )}
        {v.phase === 'day' && (
          <div className="card center pop">
            <h3>☀️ Morning</h3>
            <p className="big small">{v.events}</p>
            <p className="muted">Discuss out loud. Who is acting strange?</p>
            {isHost ? <button className="btn" onClick={() => send({ k: 'toVote' })}>Start voting</button> : <p className="muted">Host will start the vote.</p>}
          </div>
        )}
        {v.phase === 'vote' && (
          <div className="card center pop">
            <h3>Vote someone out</h3>
            {iAmAlive ? (
              <PlayerPicker
                players={alivePlayers}
                me={me}
                selected={v.myVote}
                onPick={(t) => send({ k: 'vote', target: t })}
                extra={<button className={'chip' + (v.myVote === 'skip' ? ' on' : '')} onClick={() => send({ k: 'vote', target: 'skip' })}>Skip</button>}
              />
            ) : (
              <p>You are out. 👻</p>
            )}
            <p className="muted">{v.voteCount}/{v.aliveCount} voted</p>
          </div>
        )}
        {v.phase === 'result' && (
          <div className="card center pop">
            <p className="big small">{v.result}</p>
            {isHost ? <button className="btn" onClick={() => send({ k: 'night' })}>Go to night</button> : <p className="muted">Waiting for host...</p>}
          </div>
        )}
        {v.phase === 'over' && (
          <div className="card center pop">
            <h3>{v.winner === 'village' ? '🎉 Village wins!' : '😈 Mafia wins!'}</h3>
            {v.result && <p className="muted">{v.result}</p>}
            {players.map((p) => (
              <div className="row" key={p.id}>
                <span>{p.name}</span>
                <b>{ROLE_INFO[v.roles[p.id]].join(' ').split(' ').slice(0, 2).join(' ')}</b>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  },
}
