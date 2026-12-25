import { pick, shuffle, topVoted, nameOf } from '../util.js'
import { Scoreboard, PlayerPicker } from './ui.jsx'

const WORDS = {
  Food: ['Biryani', 'Pani Puri', 'Samosa', 'Dosa', 'Vada Pav', 'Pizza', 'Maggi', 'Gulab Jamun', 'Chai', 'Paneer Tikka', 'Ice Cream', 'Burger'],
  Places: ['Railway Station', 'Hospital', 'Cinema Hall', 'Library', 'Temple', 'Beach', 'Airport', 'Cricket Stadium', 'College Canteen', 'Wedding Hall', 'Petrol Pump', 'Zoo'],
  Animals: ['Elephant', 'Peacock', 'Tiger', 'Monkey', 'Camel', 'Dolphin', 'Parrot', 'Cow', 'Crocodile', 'Penguin', 'Bat', 'Giraffe'],
  Things: ['Umbrella', 'Mobile Charger', 'Backpack', 'Mirror', 'Pen', 'Cycle', 'Helmet', 'Watch', 'Spectacles', 'Bucket', 'Torch', 'Fan'],
  Jobs: ['Doctor', 'Pilot', 'Chef', 'Teacher', 'Cricketer', 'Police Officer', 'Farmer', 'Barber', 'Singer', 'Engineer', 'Photographer', 'Driver'],
}

const newRound = (s, players) => {
  const cat = pick(Object.keys(WORDS))
  s.category = cat
  s.word = pick(WORDS[cat])
  s.imposter = pick(players).id
  s.phase = 'reveal'
  s.seen = {}
  s.votes = {}
  s.result = null
  s.round += 1
}

export const imposter = {
  id: 'imposter',
  name: 'Odd One Out',
  emoji: '🕵️',
  min: 3,
  max: 10,
  blurb: 'Everyone gets a secret word except one. Find the imposter by talking.',
  rules:
    'Everyone sees the same secret word, except one imposter who only sees the category. Take turns saying one word or sentence about the secret without giving it away. The imposter tries to blend in. Then vote. Catch the imposter and the crew scores 1. If the imposter escapes they score 2.',
  start(players) {
    const s = { round: 0, scores: {} }
    newRound(s, players)
    return s
  },
  act(s, pid, d, players, isHost) {
    if (d.k === 'seen' && s.phase === 'reveal') {
      s.seen[pid] = true
      if (players.every((p) => s.seen[p.id])) s.phase = 'discuss'
    } else if (d.k === 'toVote' && isHost && s.phase === 'discuss') s.phase = 'vote'
    else if (d.k === 'vote' && s.phase === 'vote' && d.target !== pid) {
      s.votes[pid] = d.target
      if (players.every((p) => s.votes[p.id])) {
        const { tally, top } = topVoted(s.votes)
        const caught = top === s.imposter
        players.forEach((p) => {
          if (caught && p.id !== s.imposter) s.scores[p.id] = (s.scores[p.id] || 0) + 1
        })
        if (!caught) s.scores[s.imposter] = (s.scores[s.imposter] || 0) + 2
        s.result = { accused: top, caught, tally }
        s.phase = 'result'
      }
    } else if (d.k === 'next' && isHost && s.phase === 'result') newRound(s, players)
  },
  view(s, pid, players) {
    const isImp = pid === s.imposter
    return {
      round: s.round,
      phase: s.phase,
      category: s.category,
      isImposter: isImp,
      word: isImp ? null : s.word,
      seenMe: !!s.seen[pid],
      seenCount: Object.keys(s.seen).length,
      myVote: s.votes[pid] || null,
      voteCount: Object.keys(s.votes).length,
      scores: s.scores,
      result: s.phase === 'result' ? { ...s.result, imposter: s.imposter, word: s.word } : null,
    }
  },
  Board({ v, me, players, send, isHost }) {
    return (
      <div className="stack">
        <div className="pill">Round {v.round} - category: <b>{v.category}</b></div>
        {v.phase === 'reveal' && (
          <div className="card center pop">
            <p className="muted">Look at your secret, then tap ready. Don't show anyone.</p>
            {v.isImposter ? <div className="big bad">You are the IMPOSTER</div> : <div className="big">{v.word}</div>}
            {v.isImposter && <p className="muted">Blend in. You only know the category.</p>}
            <button className="btn" disabled={v.seenMe} onClick={() => send({ k: 'seen' })}>
              {v.seenMe ? 'Waiting for others...' : 'Ready'}
            </button>
            <p className="muted">{v.seenCount}/{players.length} ready</p>
          </div>
        )}
        {v.phase === 'discuss' && (
          <div className="card center pop">
            <div className="big">{v.isImposter ? 'Fake it!' : v.word}</div>
            <p className="muted">Go around the group. Each person says one clue about the secret. Argue, accuse, laugh.</p>
            {isHost ? <button className="btn" onClick={() => send({ k: 'toVote' })}>Start voting</button> : <p className="muted">Host will start the vote.</p>}
          </div>
        )}
        {v.phase === 'vote' && (
          <div className="card center pop">
            <h3>Who is the imposter?</h3>
            <PlayerPicker players={players} me={me} selected={v.myVote} onPick={(t) => send({ k: 'vote', target: t })} />
            <p className="muted">{v.voteCount}/{players.length} voted. You can change your vote until everyone is done.</p>
          </div>
        )}
        {v.phase === 'result' && (
          <div className="card center pop">
            <h3>{v.result.caught ? '🎉 Imposter caught!' : '😈 Imposter escaped!'}</h3>
            <p>The imposter was <b>{nameOf(players, v.result.imposter)}</b>. The word was <b>{v.result.word}</b>.</p>
            <p className="muted">Votes: {players.map((p) => `${p.name} ${v.result.tally[p.id] || 0}`).join(' / ')}</p>
            {isHost ? <button className="btn" onClick={() => send({ k: 'next' })}>Next round</button> : <p className="muted">Waiting for host...</p>}
          </div>
        )}
        <Scoreboard players={players} scores={v.scores} />
      </div>
    )
  },
}
