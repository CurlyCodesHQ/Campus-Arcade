import { useState, useEffect, useRef } from 'react'
import { shuffle, pick, nameOf } from '../util.js'
import { Scoreboard } from './ui.jsx'

const Wait = () => <p className="muted center">Waiting for the host...</p>
const Next = ({ isHost, send, label = 'Next' }) => (isHost ? <button className="btn" onClick={() => send({ k: 'next' })}>{label}</button> : <Wait />)
const bump = (sc, id, n) => (sc[id] = (sc[id] || 0) + n)

/* ---------------- Draw & Guess ---------------- */
const DRAW_WORDS = 'cat dog house tree sun moon car bicycle fish bird flower pizza apple banana cake ice-cream umbrella key clock phone guitar elephant giraffe snake rocket airplane boat mountain river bridge castle crown heart star cloud rain snowman robot spider butterfly camera book chair table lamp glasses hat shoe ball cricket-bat kite tent fire cup bottle laptop television watch candle ladder'.split(' ')
function Canvas({ strokes, canDraw, onSeg, onClear, onUndo }) {
  const cv = useRef(null)
  const cur = useRef(null)
  const buf = useRef([])
  const timer = useRef(0)
  useEffect(() => {
    const c = cv.current.getContext('2d')
    c.fillStyle = '#fff'; c.fillRect(0, 0, 300, 300)
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 4
    strokes.forEach((s) => {
      c.strokeStyle = s.c
      c.beginPath()
      for (let i = 0; i < s.p.length; i += 2) (i ? c.lineTo : c.moveTo).call(c, s.p[i] * 300, s.p[i + 1] * 300)
      if (s.p.length === 2) c.lineTo(s.p[0] * 300 + 0.1, s.p[1] * 300)
      c.stroke()
    })
  }, [strokes])
  const pos = (e) => { const r = cv.current.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * 1000) / 1000, Math.round(((e.clientY - r.top) / r.height) * 1000) / 1000] }
  const flush = () => { if (buf.current.length) { onSeg(cur.current.id, cur.current.c, buf.current); buf.current = [] } }
  const down = (e) => { if (!canDraw) return; cv.current.setPointerCapture(e.pointerId); cur.current = { id: Math.random().toString(36).slice(2, 8), c: cur.current?.col || '#111', col: cur.current?.col || '#111' }; buf.current = pos(e); flush(); timer.current = setInterval(flush, 250) }
  const move = (e) => { if (!canDraw || !cur.current || !e.buttons) return; const [x, y] = pos(e); buf.current.push(x, y) }
  const up = () => { clearInterval(timer.current); if (cur.current) { flush(); cur.current = { col: cur.current.col } } }
  const colors = ['#111', '#e5383b', '#2f80ed', '#27ae60', '#f2b705']
  return (
    <div className="stack">
      <canvas ref={cv} width={300} height={300} className="gc" style={{ background: '#fff', maxWidth: 340 }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {canDraw && (
        <div className="hrow">
          {colors.map((c) => <button key={c} onClick={() => (cur.current = { col: c })} style={{ width: 34, height: 34, borderRadius: '50%', background: c, border: '3px solid #fff' }} />)}
          <button className="btn small ghost" onClick={onUndo}>Undo</button>
          <button className="btn small ghost" onClick={onClear}>Clear</button>
        </div>
      )}
    </div>
  )
}
export const draw = {
  id: 'draw',
  start(players) {
    return { order: shuffle(players.map((p) => p.id)), i: 0, word: pick(DRAW_WORDS), strokes: [], guesses: [], right: [], scores: {}, phase: 'draw' }
  },
  act(s, pid, d, players, isHost) {
    const drawer = s.order[s.i]
    if (d.k === 'seg' && pid === drawer && s.phase === 'draw' && Array.isArray(d.pts)) {
      const pts = d.pts.filter((n) => typeof n === 'number').slice(0, 400)
      let st = s.strokes.find((x) => x.id === d.id)
      if (!st) { st = { id: String(d.id).slice(0, 8), c: /^#[0-9a-f]{3,6}$/i.test(d.c) ? d.c : '#111', p: [] }; s.strokes.push(st) }
      st.p.push(...pts)
      if (s.strokes.length > 300) s.strokes.shift()
    } else if (d.k === 'clear' && pid === drawer) s.strokes = []
    else if (d.k === 'undo' && pid === drawer) s.strokes.pop()
    else if (d.k === 'guess' && s.phase === 'draw' && pid !== drawer && !s.right.includes(pid)) {
      const g = String(d.text || '').trim().toLowerCase().slice(0, 30)
      if (!g) return
      if (g.replace(/[^a-z]/g, '') === s.word.replace(/[^a-z]/g, '')) {
        s.right.push(pid)
        bump(s.scores, pid, Math.max(30, 100 - 20 * (s.right.length - 1)))
        bump(s.scores, drawer, 25)
        s.guesses.push({ who: pid, ok: true })
        if (s.right.length >= s.order.length - 1) s.phase = 'reveal'
      } else s.guesses.push({ who: pid, text: g })
      s.guesses = s.guesses.slice(-12)
    } else if (d.k === 'next' && isHost) {
      if (s.phase === 'draw') s.phase = 'reveal'
      else if (s.i + 1 >= s.order.length) s.phase = 'over'
      else Object.assign(s, { i: s.i + 1, word: pick(DRAW_WORDS.filter((w) => w !== s.word)), strokes: [], guesses: [], right: [], phase: 'draw' })
    }
  },
  view(s, pid) {
    const drawer = s.order[s.i]
    return { drawer, word: pid === drawer || s.phase !== 'draw' ? s.word : null, len: s.word.length, strokes: s.strokes, guesses: s.guesses, right: s.right, scores: s.scores, phase: s.phase, round: s.i + 1, total: s.order.length }
  },
  Board({ v, me, players, send, isHost }) {
    const [g, setG] = useState('')
    const mineDraw = v.drawer === me
    const roster = players.filter((p) => v.scores[p.id] != null || true)
    return (
      <div className="stack">
        <div className="pill">{v.phase === 'over' ? 'Final scores' : `Round ${v.round}/${v.total} · ${mineDraw ? 'You draw' : nameOf(players, v.drawer) + ' draws'}`}</div>
        {v.phase !== 'over' && (
          <>
            <p className="center big small">{mineDraw ? `Draw: ${v.word.toUpperCase()}` : v.phase === 'reveal' ? `The word was ${v.word.toUpperCase()}` : `Guess the word (${v.len} letters)`}</p>
            <Canvas strokes={v.strokes} canDraw={mineDraw && v.phase === 'draw'} onSeg={(id, c, pts) => send({ k: 'seg', id, c, pts })} onClear={() => send({ k: 'clear' })} onUndo={() => send({ k: 'undo' })} />
            {v.phase === 'draw' && !mineDraw && !v.right.includes(me) && (
              <div className="hrow"><input className="input" value={g} placeholder="Type your guess" onChange={(e) => setG(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && g && (send({ k: 'guess', text: g }), setG(''))} /><button className="btn small" onClick={() => { if (g) { send({ k: 'guess', text: g }); setG('') } }}>Guess</button></div>
            )}
            {v.right.includes(me) && <p className="center">✅ You got it!</p>}
            <div className="card">{v.guesses.length ? v.guesses.map((x, i) => <div key={i} className="small">{x.ok ? `🎉 ${nameOf(players, x.who)} guessed it!` : `${nameOf(players, x.who)}: ${x.text}`}</div>) : <p className="muted small">Guesses show up here.</p>}</div>
            {(v.phase === 'reveal' || (v.phase === 'draw' && isHost)) && <Next isHost={isHost} send={send} label={v.phase === 'draw' ? 'End this round' : v.round >= v.total ? 'Finish' : 'Next drawer'} />}
          </>
        )}
        <Scoreboard players={roster} scores={v.scores} />
      </div>
    )
  },
}

/* ---------------- Truth or Dare ---------------- */
const TRUTHS = ['What is the most embarrassing thing that happened to you in school?', 'What is the last lie you told?', 'Which teacher would you pick to be stuck with on an island?', 'What is your most-used app, and how many hours a day?', 'What is a food you pretend to like?', 'Who in this room would you trust with your phone password?', 'What is the silliest thing you are scared of?', 'What is the worst gift you ever got?', 'Which song do you secretly love but never admit?', 'What is the longest you have gone without a bath or shower?', 'What was your biggest fail in an exam?', 'If you could swap lives with someone in this room for a day, who?', 'What is a habit you have that annoys others?', 'What is the weirdest dream you remember?', 'What is the most childish thing you still do?', 'What is the last thing you searched on your phone?', 'Who was your first celebrity crush?', 'What would you do if you were invisible for one day?', 'What is one thing you have never told your parents?', 'What is the most trouble you have ever got into at school?', 'What nickname do you hate the most?', 'Which of your friends is the worst at replying to messages?', 'What is your biggest pet peeve?', 'What is the most money you wasted on something silly?']
const DARES = ['Do your best impression of a teacher in the room.', 'Speak in a robot voice until your next turn.', 'Sing the chorus of any song, loudly.', 'Do 10 jumping jacks right now.', 'Talk without using the letter "S" for the next minute.', 'Let the group pick a funny pose and hold it for 20 seconds.', 'Say the alphabet backwards as fast as you can.', 'Act like a monkey for 15 seconds.', 'Balance a pen on your nose for 10 seconds.', 'Walk like a model across the room.', 'Tell a joke. If nobody laughs, tell another.', 'Make up a 4-line rap about the person on your left.', 'Do your best dance move for 15 seconds.', 'Speak in a fake accent for the next 2 turns.', 'Say "She sells sea shells by the sea shore" 3 times fast.', 'Pretend to be a news reporter and report on what is happening in the room.', 'Draw a cartoon of someone here on paper and let them guess who it is.', 'Hold a silly face for 15 seconds while everyone takes a mental photo.', 'Act out your favorite movie scene without talking.', 'Give a 20 second speech about why chai is better than coffee (or the other way round).']
export const truthdare = {
  id: 'truthdare',
  start(players) {
    return { order: shuffle(players.map((p) => p.id)), i: 0, phase: 'choose', kind: null, text: '', usedT: [], usedD: [], done: {} }
  },
  act(s, pid, d, players, isHost) {
    const cur = s.order[s.i]
    if (d.k === 'choose' && s.phase === 'choose' && pid === cur && (d.kind === 'truth' || d.kind === 'dare')) {
      const list = d.kind === 'truth' ? TRUTHS : DARES, used = d.kind === 'truth' ? s.usedT : s.usedD
      let avail = list.map((_, i) => i).filter((i) => !used.includes(i))
      if (!avail.length) { used.length = 0; avail = list.map((_, i) => i) }
      const idx = pick(avail)
      used.push(idx)
      s.kind = d.kind
      s.text = list[idx]
      s.phase = 'show'
    } else if (d.k === 'finish' && s.phase === 'show' && (pid === cur || isHost)) {
      if (d.did) s.done[cur] = (s.done[cur] || 0) + 1
      s.i = (s.i + 1) % s.order.length
      s.phase = 'choose'
    }
  },
  view(s) {
    return { cur: s.order[s.i], phase: s.phase, kind: s.kind, text: s.text, done: s.done }
  },
  Board({ v, me, players, send, isHost }) {
    const mine = v.cur === me
    return (
      <div className="stack">
        <div className="card center pop" key={v.cur + v.phase}>
          <p className="muted">{mine ? "It's you!" : `${nameOf(players, v.cur)} is in the hot seat`}</p>
          {v.phase === 'choose' ? (
            mine ? <div className="hrow"><button className="btn" onClick={() => send({ k: 'choose', kind: 'truth' })}>🤔 Truth</button><button className="btn" onClick={() => send({ k: 'choose', kind: 'dare' })}>🔥 Dare</button></div> : <h3>Waiting for them to choose Truth or Dare...</h3>
          ) : (
            <>
              <h3>{v.kind === 'truth' ? '🤔 Truth' : '🔥 Dare'}</h3>
              <h2>{v.text}</h2>
              {(mine || isHost) ? <div className="hrow"><button className="btn" onClick={() => send({ k: 'finish', did: true })}>Done ✅</button><button className="btn ghost" onClick={() => send({ k: 'finish', did: false })}>Skip</button></div> : <p className="muted">Waiting for them to finish...</p>}
            </>
          )}
        </div>
        <div className="card"><h3>Brave ones</h3>{players.map((p) => <div className="row" key={p.id}><span>{p.name}</span><b>{v.done[p.id] || 0}</b></div>)}</div>
        <p className="muted small center">Dares and questions are kept mild. Anyone can skip.</p>
      </div>
    )
  },
}

/* ---------------- Never Have I Ever ---------------- */
const NEVER = ['Never have I ever fallen asleep in class.', 'Never have I ever forgotten my homework and blamed the dog.', 'Never have I ever pretended to be sick to skip school.', 'Never have I ever sent a message to the wrong person.', 'Never have I ever eaten food that fell on the floor.', 'Never have I ever stayed up the whole night.', 'Never have I ever got lost in a new city.', 'Never have I ever laughed so hard that I cried in class.', 'Never have I ever copied someone\'s answers.', 'Never have I ever gone a whole day without my phone.', 'Never have I ever missed a bus or train by seconds.', 'Never have I ever sung in the shower.', 'Never have I ever talked to myself in the mirror.', 'Never have I ever watched a movie twice in one day.', 'Never have I ever forgotten someone\'s name right after meeting them.', 'Never have I ever dropped my phone in water.', 'Never have I ever tripped in front of a crowd.', 'Never have I ever eaten a whole pizza alone.', 'Never have I ever pretended to know a song.', 'Never have I ever fallen off a bicycle.', 'Never have I ever worn my clothes inside out by mistake.', 'Never have I ever replied "haha" without laughing.', 'Never have I ever cried at a cartoon.', 'Never have I ever been late to my own exam.']
export const neverhave = {
  id: 'neverhave',
  start() {
    return { qs: shuffle(NEVER).slice(0, 12), i: 0, ans: {}, phase: 'ask', totals: {} }
  },
  act(s, pid, d, players, isHost) {
    if (d.k === 'a' && s.phase === 'ask' && (d.v === 'have' || d.v === 'never')) {
      s.ans[pid] = d.v
      if (players.every((p) => s.ans[p.id])) {
        s.phase = 'reveal'
        players.forEach((p) => s.ans[p.id] === 'have' && bump(s.totals, p.id, 1))
      }
    } else if (d.k === 'reveal' && isHost && s.phase === 'ask') {
      s.phase = 'reveal'
      players.forEach((p) => s.ans[p.id] === 'have' && bump(s.totals, p.id, 1))
    } else if (d.k === 'next' && isHost && s.phase === 'reveal') {
      if (s.i + 1 >= s.qs.length) s.phase = 'over'
      else Object.assign(s, { i: s.i + 1, ans: {}, phase: 'ask' })
    }
  },
  view(s, pid) {
    return { q: s.qs[s.i], i: s.i, n: s.qs.length, phase: s.phase, mine: s.ans[pid] || null, count: Object.keys(s.ans).length, ans: s.phase === 'ask' ? {} : s.ans, totals: s.totals }
  },
  Board({ v, me, players, send, isHost }) {
    return (
      <div className="stack">
        {v.phase === 'over' ? <div className="card center pop"><h2>That is a wrap 🙈</h2></div> : (
          <div className="card center pop" key={v.i}>
            <p className="muted">{v.i + 1}/{v.n}</p>
            <h2>{v.q}</h2>
            {v.phase === 'ask' ? (
              <>
                <div className="hrow"><button className={'btn' + (v.mine === 'have' ? '' : ' ghost')} onClick={() => send({ k: 'a', v: 'have' })}>I have 🙋</button><button className={'btn' + (v.mine === 'never' ? '' : ' ghost')} onClick={() => send({ k: 'a', v: 'never' })}>Never 😇</button></div>
                <p className="muted">{v.count}/{players.length} answered</p>
                {isHost && <button className="btn small ghost" onClick={() => send({ k: 'reveal' })}>Reveal now</button>}
              </>
            ) : (
              <>
                {players.map((p) => <div className="row" key={p.id}><span>{p.name}</span><b>{v.ans[p.id] === 'have' ? '🙋 have' : v.ans[p.id] === 'never' ? '😇 never' : '-'}</b></div>)}
                <Next isHost={isHost} send={send} />
              </>
            )}
          </div>
        )}
        <div className="card"><h3>Times "I have"</h3>{players.map((p) => <div className="row" key={p.id}><span>{p.name}</span><b>{v.totals[p.id] || 0}</b></div>)}</div>
      </div>
    )
  },
}

/* ---------------- Two Truths and a Lie ---------------- */
export const twotruths = {
  id: 'twotruths',
  start(players) {
    return { order: shuffle(players.map((p) => p.id)), i: 0, phase: 'write', items: [], votes: {}, scores: {} }
  },
  act(s, pid, d, players, isHost) {
    const spot = s.order[s.i]
    if (d.k === 'submit' && s.phase === 'write' && pid === spot && Array.isArray(d.t) && d.t.length === 3 && d.lie >= 0 && d.lie < 3) {
      const t = d.t.map((x) => String(x).trim().slice(0, 100))
      if (t.some((x) => !x)) return
      s.items = shuffle(t.map((x, i) => ({ t: x, lie: i === d.lie })))
      s.votes = {}
      s.phase = 'vote'
    } else if (d.k === 'vote' && s.phase === 'vote' && pid !== spot && d.i >= 0 && d.i < 3) {
      s.votes[pid] = d.i
      if (players.filter((p) => p.id !== spot).every((p) => s.votes[p.id] != null)) {
        const lieIdx = s.items.findIndex((x) => x.lie)
        let fooled = 0
        Object.entries(s.votes).forEach(([id, vi]) => (vi === lieIdx ? bump(s.scores, id, 1) : fooled++))
        bump(s.scores, spot, fooled)
        s.phase = 'reveal'
      }
    } else if (d.k === 'next' && isHost && s.phase === 'reveal') {
      if (s.i + 1 >= s.order.length) s.phase = 'over'
      else Object.assign(s, { i: s.i + 1, phase: 'write', items: [], votes: {} })
    }
  },
  view(s, pid) {
    const spot = s.order[s.i]
    return { spot, phase: s.phase, items: s.items.map((x) => ({ t: x.t, lie: s.phase === 'reveal' || s.phase === 'over' ? x.lie : pid === spot ? x.lie : undefined })), mine: s.votes[pid] ?? null, votes: s.phase === 'reveal' ? s.votes : {}, count: Object.keys(s.votes).length, scores: s.scores, i: s.i, n: s.order.length }
  },
  Board({ v, me, players, send, isHost }) {
    const [t, setT] = useState(['', '', ''])
    const [lie, setLie] = useState(-1)
    const spot = v.spot === me
    return (
      <div className="stack">
        {v.phase === 'over' ? <div className="card center pop"><h2>All done 🤥</h2></div> : (
          <div className="card pop" key={v.i + v.phase}>
            <p className="muted center">{spot ? 'You are in the spotlight' : nameOf(players, v.spot) + ' is in the spotlight'} ({v.i + 1}/{v.n})</p>
            {v.phase === 'write' && (spot ? (
              <>
                <p>Write two truths and one lie about yourself. Tap the circle next to the lie.</p>
                {t.map((x, i) => <div className="hrow" key={i}><button className={'chip' + (lie === i ? ' on' : '')} onClick={() => setLie(i)}>{lie === i ? '🤥' : '○'}</button><input className="input" value={x} maxLength={100} placeholder={`Statement ${i + 1}`} onChange={(e) => setT(t.map((y, k) => (k === i ? e.target.value : y)))} /></div>)}
                <button className="btn" disabled={lie < 0 || t.some((x) => !x.trim())} onClick={() => send({ k: 'submit', t, lie })}>Submit</button>
              </>
            ) : <h3 className="center">Waiting for them to write their statements...</h3>)}
            {(v.phase === 'vote' || v.phase === 'reveal') && (
              <>
                <h3 className="center">{v.phase === 'vote' ? 'Which one is the lie?' : 'The lie was...'}</h3>
                {v.items.map((x, i) => <button key={i} className={'chip' + (v.mine === i ? ' on' : '')} style={{ width: '100%', textAlign: 'left', background: v.phase === 'reveal' ? (x.lie ? '#5a1f1f' : '#1f4a2f') : undefined }} disabled={spot || v.phase === 'reveal' || v.mine != null} onClick={() => send({ k: 'vote', i })}>{v.phase === 'reveal' ? (x.lie ? '🤥 ' : '✅ ') : spot && x.lie ? '🤥 ' : ''}{x.t}{v.phase === 'reveal' ? ` (${Object.entries(v.votes).filter(([, vi]) => vi === i).map(([id]) => nameOf(players, id)).join(', ') || 'no votes'})` : ''}</button>)}
                {v.phase === 'vote' && <p className="muted center">{v.count}/{players.length - 1} voted</p>}
                {v.phase === 'reveal' && <Next isHost={isHost} send={send} />}
              </>
            )}
          </div>
        )}
        <Scoreboard players={players} scores={v.scores} />
      </div>
    )
  },
}

/* ---------------- Charades & Password ---------------- */
const CHAR_W = ['Titanic', 'Spider-Man', 'Cricket', 'Swimming', 'Brushing teeth', 'Taking a selfie', 'Riding a bike', 'Eating spaghetti', 'Playing guitar', 'Flying a plane', 'Elephant', 'Monkey', 'Penguin', 'Chef', 'Doctor', 'Teacher', 'Dancing', 'Sleeping in class', 'Weightlifting', 'Climbing a mountain', 'Fishing', 'Driving a car', 'Painting a wall', 'Snake charmer', 'Photographer', 'Magician', 'Robot', 'Superhero', 'Lion King', 'Sleepwalking', 'Playing football', 'Washing clothes', 'Cooking rice', 'Taking a nap', 'Mobile phone', 'Birthday party']
const PASS_W = ['school', 'rain', 'pizza', 'mirror', 'bridge', 'doctor', 'cricket', 'guitar', 'library', 'airport', 'chocolate', 'summer', 'bicycle', 'mountain', 'balloon', 'treasure', 'umbrella', 'festival', 'homework', 'canteen', 'hostel', 'cinema', 'picnic', 'monsoon', 'diamond', 'rocket', 'volcano', 'jungle', 'shadow', 'password', 'battery', 'lightning', 'blanket', 'notebook', 'backpack', 'teacher']
export const charades = {
  id: 'charades',
  start(players, mode = 'charades') {
    if (mode !== 'password') mode = 'charades'
    const order = shuffle(players.map((p) => p.id))
    const rounds = [...order, ...shuffle(order)]
    const words = shuffle(mode === 'password' ? PASS_W : CHAR_W)
    return { mode, rounds, words, i: 0, scores: {}, phase: 'play', last: '' }
  },
  act(s, pid, d, players, isHost) {
    const actor = s.rounds[s.i]
    if (s.phase === 'play' && pid === actor && (d.k === 'got' || d.k === 'skip')) {
      if (d.k === 'got' && d.who && d.who !== actor && players.some((p) => p.id === d.who)) {
        bump(s.scores, d.who, 1)
        bump(s.scores, actor, 1)
        s.last = `${nameOf(players, d.who)} guessed "${s.words[s.i]}"!`
      } else if (d.k === 'skip') s.last = `Skipped: it was "${s.words[s.i]}".`
      else return
      s.phase = 'between'
    } else if (d.k === 'next' && s.phase === 'between' && isHost) {
      if (s.i + 1 >= s.rounds.length) s.phase = 'over'
      else Object.assign(s, { i: s.i + 1, phase: 'play' })
    }
  },
  view(s, pid) {
    const actor = s.rounds[s.i]
    return { mode: s.mode, actor, word: pid === actor && s.phase === 'play' ? s.words[s.i] : null, phase: s.phase, last: s.last, scores: s.scores, i: s.i, n: s.rounds.length }
  },
  Board({ v, me, players, send, isHost }) {
    const actor = v.actor === me
    return (
      <div className="stack">
        {v.phase === 'over' ? <div className="card center pop"><h2>Curtain call 🎭</h2></div> : (
          <div className="card center pop" key={v.i + v.phase}>
            <p className="muted">Turn {v.i + 1}/{v.n} · {v.mode === 'password' ? 'Password: one-word clues, spoken' : 'Charades: act it out, no talking'}</p>
            {v.phase === 'play' ? (
              actor ? (
                <>
                  <p className="muted">Your secret word:</p>
                  <div className="big">{v.word}</div>
                  <p className="muted">When someone says it, tap their name:</p>
                  <div className="picker">{players.filter((p) => p.id !== me).map((p) => <button key={p.id} className="chip" onClick={() => send({ k: 'got', who: p.id })}>{p.name}</button>)}</div>
                  <button className="btn ghost" onClick={() => send({ k: 'skip' })}>Skip word</button>
                </>
              ) : <h3>{nameOf(players, v.actor)} {v.mode === 'password' ? 'is giving clues' : 'is acting'}. Guess out loud!</h3>
            ) : (
              <>
                <h3>{v.last}</h3>
                <Next isHost={isHost} send={send} label="Next turn" />
              </>
            )}
          </div>
        )}
        <Scoreboard players={players} scores={v.scores} />
      </div>
    )
  },
}

/* ---------------- Emoji Quiz ---------------- */
const EMOJI = [
  ['🦁👑', 'The Lion King'], ['🕷️🧑', 'Spider-Man'], ['🚢🧊💔', 'Titanic'], ['🐠🔎', 'Finding Nemo'], ['🧙‍♂️💍🌋', 'The Lord of the Rings'], ['⚡👓🧙', 'Harry Potter'], ['🤖🚗', 'Transformers'], ['❄️👸⛄', 'Frozen'], ['🦇🌃', 'Batman'], ['🦈🏖️', 'Jaws'],
  ['🍕🇮🇹', 'Pizza'], ['🍜🇯🇵', 'Ramen'], ['🥔🍟', 'French fries'], ['🍚🍗🌶️', 'Biryani'], ['🍫🥛', 'Chocolate milk'], ['🥞🍁', 'Pancakes'],
  ['🗼🇫🇷', 'Eiffel Tower'], ['🗽🇺🇸', 'Statue of Liberty'], ['🕌❤️🇮🇳', 'Taj Mahal'], ['🐼🇨🇳', 'Panda'], ['🏏🇮🇳', 'Cricket'], ['⚽🏆', 'Football World Cup'],
  ['🌧️🐱🐶', 'Raining cats and dogs'], ['🐦🐦🪨', 'Kill two birds with one stone'], ['🧊🔨', 'Break the ice'], ['🍰🥄', 'Piece of cake'], ['🐘🏠', 'Elephant in the room'], ['🔥🧯', 'Fire extinguisher'],
  ['📱🔋❌', 'Low battery'], ['🌙⭐😴', 'Good night'], ['🎂🎈🎁', 'Birthday party'], ['☕📖', 'Study break'], ['🚀🌕', 'Moon landing'], ['🏫🎒📚', 'School'],
]
export const emojiquiz = {
  id: 'emojiquiz',
  start() {
    const qs = shuffle(EMOJI).slice(0, 10).map(([e, a]) => ({ e, a, opts: shuffle([a, ...shuffle(EMOJI.filter((x) => x[1] !== a)).slice(0, 3).map((x) => x[1])]) }))
    return { qs, i: 0, phase: 'ask', answers: {}, order: [], scores: {}, gained: {} }
  },
  act(s, pid, d, players, isHost) {
    if (d.k === 'ans' && s.phase === 'ask' && !s.answers[pid] && s.qs[s.i].opts.includes(d.v)) {
      s.answers[pid] = d.v
      if (d.v === s.qs[s.i].a) {
        s.order.push(pid)
        const pts = 100 + (s.order.length <= 3 ? [30, 20, 10][s.order.length - 1] : 0)
        bump(s.scores, pid, pts)
        s.gained[pid] = pts
      }
      if (players.every((p) => s.answers[p.id])) s.phase = 'reveal'
    } else if (d.k === 'reveal' && isHost && s.phase === 'ask') s.phase = 'reveal'
    else if (d.k === 'next' && isHost && s.phase === 'reveal') {
      if (s.i + 1 >= s.qs.length) s.phase = 'over'
      else Object.assign(s, { i: s.i + 1, phase: 'ask', answers: {}, order: [], gained: {} })
    }
  },
  view(s, pid) {
    const q = s.qs[s.i]
    return { e: q.e, opts: q.opts, i: s.i, n: s.qs.length, phase: s.phase, mine: s.answers[pid] || null, count: Object.keys(s.answers).length, answer: s.phase === 'reveal' || s.phase === 'over' ? q.a : null, scores: s.scores, gained: s.phase === 'ask' ? {} : s.gained }
  },
  Board({ v, me, players, send, isHost }) {
    return (
      <div className="stack">
        {v.phase === 'over' ? <div className="card center pop"><h2>Quiz over 😎</h2></div> : (
          <div className="card center pop" key={v.i}>
            <p className="muted">Puzzle {v.i + 1}/{v.n}</p>
            <div style={{ fontSize: '3.2rem' }}>{v.e}</div>
            {v.opts.map((o) => <button key={o} className="chip" style={{ width: '100%', background: v.answer ? (o === v.answer ? '#1f6b45' : v.mine === o ? '#5a1f1f' : undefined) : v.mine === o ? '#3a3210' : undefined }} disabled={!!v.mine || !!v.answer} onClick={() => send({ k: 'ans', v: o })}>{o}</button>)}
            {v.phase === 'ask' ? <><p className="muted">{v.count}/{players.length} answered</p>{isHost && <button className="btn small ghost" onClick={() => send({ k: 'reveal' })}>Reveal now</button>}</> : <Next isHost={isHost} send={send} />}
          </div>
        )}
        <Scoreboard players={players} scores={v.scores} />
      </div>
    )
  },
}

/* ---------------- Name, Place, Animal, Thing ---------------- */
const CATS = ['Name', 'Place', 'Animal', 'Thing']
const LETTERS = 'ABCDEFGHIJKLMNOPRSTW'.split('')
const tally = (s, players) => {
  const l = s.letter.toLowerCase()
  const res = {}
  CATS.forEach((_, c) => {
    const vals = players.map((p) => (s.subs[p.id]?.[c] || '').trim().toLowerCase())
    players.forEach((p, k) => {
      const v = vals[k]
      if (!v || v[0] !== l || s.struck[p.id + '-' + c]) return
      const same = vals.filter((x, j) => x === v && !s.struck[players[j].id + '-' + c]).length
      res[p.id] = (res[p.id] || 0) + (same > 1 ? 5 : 10)
    })
  })
  return res
}
export const npat = {
  id: 'npat',
  start() {
    const letters = shuffle(LETTERS).slice(0, 5)
    return { letters, r: 0, letter: letters[0], subs: {}, struck: {}, phase: 'write', scores: {}, round: {} }
  },
  act(s, pid, d, players, isHost) {
    if (!s.letter) s.letter = s.letters[s.r]
    if (d.k === 'sub' && s.phase === 'write' && Array.isArray(d.a)) {
      s.subs[pid] = CATS.map((_, i) => String(d.a[i] || '').trim().slice(0, 24))
      if (players.every((p) => s.subs[p.id])) s.phase = 'reveal'
    } else if (d.k === 'stop' && isHost && s.phase === 'write') s.phase = 'reveal'
    else if (d.k === 'strike' && isHost && s.phase === 'reveal') s.struck[d.key] = !s.struck[d.key]
    else if (d.k === 'next' && isHost && s.phase === 'reveal') {
      const t = tally(s, players)
      Object.entries(t).forEach(([id, n]) => bump(s.scores, id, n))
      if (s.r + 1 >= s.letters.length) s.phase = 'over'
      else Object.assign(s, { r: s.r + 1, letter: s.letters[s.r + 1], subs: {}, struck: {}, phase: 'write' })
    }
  },
  view(s, pid, players) {
    const letter = s.letter || s.letters[s.r]
    return { letter, r: s.r, n: s.letters.length, phase: s.phase, done: Object.keys(s.subs).length, mineDone: !!s.subs[pid], subs: s.phase === 'reveal' ? s.subs : {}, struck: s.struck, scores: s.scores, preview: s.phase === 'reveal' ? tally({ ...s, letter }, players) : {} }
  },
  Board({ v, me, players, send, isHost }) {
    const [a, setA] = useState(['', '', '', ''])
    const [left, setLeft] = useState(60)
    const sent = useRef(false)
    const aRef = useRef(a)
    aRef.current = a
    useEffect(() => { setA(['', '', '', '']); setLeft(60); sent.current = false }, [v.r])
    useEffect(() => {
      if (v.phase !== 'write' || v.mineDone) return
      const id = setInterval(() => setLeft((l) => l - 1), 1000)
      return () => clearInterval(id)
    }, [v.phase, v.mineDone, v.r])
    useEffect(() => { if (left <= 0 && v.phase === 'write' && !v.mineDone && !sent.current) { sent.current = true; send({ k: 'sub', a: aRef.current }) } }, [left])
    const ok = (x) => x.trim()[0]?.toUpperCase() === v.letter
    return (
      <div className="stack">
        {v.phase === 'over' ? <div className="card center pop"><h2>Game over 📝</h2></div> : (
          <div className="card pop" key={v.r}>
            <p className="muted center">Round {v.r + 1}/{v.n}</p>
            <div className="roomcode center" style={{ fontSize: '4rem' }}>{v.letter}</div>
            {v.phase === 'write' ? (
              v.mineDone ? <p className="center">Submitted ✅ Waiting for others ({v.done}/{players.length})</p> : (
                <>
                  <p className="center muted">⏱ {Math.max(left, 0)}s</p>
                  {CATS.map((c, i) => <div key={c}><label className="muted">{c}</label><input className="input" value={a[i]} maxLength={24} placeholder={`${c} with ${v.letter}`} onChange={(e) => setA(a.map((y, k) => (k === i ? e.target.value : y)))} style={{ borderColor: a[i] && !ok(a[i]) ? '#ff5b5b' : undefined }} /></div>)}
                  <button className="btn" onClick={() => { sent.current = true; send({ k: 'sub', a }) }}>Submit</button>
                </>
              )
            ) : (
              <>
                <p className="muted center small">{isHost ? 'Tap an answer to strike it out if it is not valid.' : 'The host can strike out invalid answers.'}</p>
                {players.map((p) => (
                  <div key={p.id} className="row" style={{ alignItems: 'flex-start', flexDirection: 'column' }}>
                    <b>{p.name} +{v.preview[p.id] || 0}</b>
                    <div className="hrow" style={{ justifyContent: 'flex-start' }}>
                      {CATS.map((c, i) => { const val = v.subs[p.id]?.[i] || ''; const bad = v.struck[p.id + '-' + i] || !ok(val); return <button key={i} className="chip" disabled={!isHost || !val} onClick={() => send({ k: 'strike', key: p.id + '-' + i })} style={{ textDecoration: bad ? 'line-through' : 'none', opacity: bad ? 0.5 : 1, padding: '6px 10px' }}>{val || '-'}</button> })}
                    </div>
                  </div>
                ))}
              </>
            )}
            {isHost && v.phase === 'write' && <button className="btn small ghost" onClick={() => send({ k: 'stop' })}>Time up, reveal now</button>}
            {v.phase === 'reveal' && <Next isHost={isHost} send={send} label={v.r + 1 >= v.n ? 'Finish' : 'Next round'} />}
          </div>
        )}
        <Scoreboard players={players} scores={v.scores} />
      </div>
    )
  },
}
