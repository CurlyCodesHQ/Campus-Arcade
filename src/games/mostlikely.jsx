import { shuffle, topVoted, nameOf } from '../util.js'
import { PlayerPicker } from './ui.jsx'

const PROMPTS = [
  'Who is most likely to become a millionaire?',
  'Who is most likely to fall asleep in a lecture?',
  'Who is most likely to get lost with Google Maps open?',
  'Who is most likely to forget their own birthday?',
  'Who is most likely to survive a zombie apocalypse?',
  'Who is most likely to cry at a movie?',
  'Who is most likely to become famous on Instagram?',
  'Who is most likely to eat the last piece of food without asking?',
  'Who is most likely to be late to their own wedding?',
  'Who is most likely to start a business?',
  'Who is most likely to reply "ok" and nothing else?',
  'Who is most likely to win a debate with a teacher?',
  'Who is most likely to bunk the exam if they could?',
  'Who is most likely to get stuck in a lift?',
  'Who is most likely to move abroad?',
  'Who is most likely to laugh at the wrong time?',
  'Who is most likely to have 100 unread messages?',
  'Who is most likely to be the group chat dramatic one?',
  'Who is most likely to sing in the shower?',
  'Who is most likely to run out of phone battery first?',
]

export const mostlikely = {
  id: 'mostlikely',
  name: 'Most Likely To',
  emoji: '🙋',
  min: 3,
  max: 10,
  blurb: 'Vote who in the group fits each funny prompt. Pure chaos.',
  rules: 'A prompt appears. Everyone secretly votes for the person it fits best (you can vote for yourself). Then the votes are revealed. 8 prompts per game.',
  start() {
    return { prompts: shuffle(PROMPTS).slice(0, 8), i: 0, phase: 'ask', votes: {}, tally: {}, wins: {} }
  },
  act(s, pid, d, players, isHost) {
    if (d.k === 'vote' && s.phase === 'ask') {
      s.votes[pid] = d.target
      if (players.every((p) => s.votes[p.id])) {
        const { tally, top } = topVoted(s.votes)
        s.tally = tally
        if (top) s.wins[top] = (s.wins[top] || 0) + 1
        s.phase = 'reveal'
      }
    } else if (d.k === 'next' && isHost && s.phase === 'reveal') {
      if (s.i + 1 >= s.prompts.length) s.phase = 'over'
      else {
        s.i += 1
        s.votes = {}
        s.tally = {}
        s.phase = 'ask'
      }
    }
  },
  view(s, pid) {
    return { i: s.i, total: s.prompts.length, phase: s.phase, prompt: s.prompts[s.i], mine: s.votes[pid] || null, count: Object.keys(s.votes).length, tally: s.phase === 'ask' ? {} : s.tally, wins: s.wins }
  },
  Board({ v, me, players, send, isHost }) {
    const winners = Object.entries(v.wins).sort((a, b) => b[1] - a[1])
    return (
      <div className="stack">
        {v.phase !== 'over' ? (
          <div className="card center pop" key={v.i}>
            <p className="muted">Prompt {v.i + 1}/{v.total}</p>
            <h2>{v.prompt}</h2>
            {v.phase === 'ask' ? (
              <>
                <PlayerPicker players={players} me={me} includeSelf selected={v.mine} onPick={(t) => send({ k: 'vote', target: t })} />
                <p className="muted">{v.count}/{players.length} voted</p>
              </>
            ) : (
              <>
                {players.map((p) => (
                  <div className="row" key={p.id}><span>{p.name}</span><b>{'🔥'.repeat(v.tally[p.id] || 0) || '-'}</b></div>
                ))}
                {isHost ? <button className="btn" onClick={() => send({ k: 'next' })}>Next</button> : <p className="muted">Waiting for host...</p>}
              </>
            )}
          </div>
        ) : (
          <div className="card center pop"><h2>That's a wrap 🎬</h2></div>
        )}
        <div className="card">
          <h3>Most prompts won</h3>
          {winners.length ? winners.map(([id, n]) => <div className="row" key={id}><span>{nameOf(players, id)}</span><b>{n}</b></div>) : <p className="muted">Nobody yet</p>}
        </div>
      </div>
    )
  },
}
