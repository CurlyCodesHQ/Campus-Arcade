import { shuffle } from '../util.js'
import { Scoreboard } from './ui.jsx'

const Q = [
  ['What is the capital of India?', ['Mumbai', 'New Delhi', 'Kolkata', 'Chennai'], 1],
  ['Which planet is known as the Red Planet?', ['Venus', 'Jupiter', 'Mars', 'Saturn'], 2],
  ['How many players are on a cricket team on the field?', ['9', '10', '11', '12'], 2],
  ['Who wrote the Indian national anthem?', ['Bankim Chandra Chatterjee', 'Rabindranath Tagore', 'Sarojini Naidu', 'Subramania Bharati'], 1],
  ['What is H2O commonly known as?', ['Salt', 'Water', 'Hydrogen', 'Oxygen'], 1],
  ['Which is the largest ocean on Earth?', ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 3],
  ['How many days are there in a leap year?', ['364', '365', '366', '367'], 2],
  ['Which river is the longest in India?', ['Yamuna', 'Godavari', 'Ganga', 'Narmada'], 2],
  ['In which year did India gain independence?', ['1945', '1947', '1950', '1952'], 1],
  ['Who is known as the Father of the Nation in India?', ['Jawaharlal Nehru', 'Sardar Patel', 'Mahatma Gandhi', 'B. R. Ambedkar'], 2],
  ['What is the largest mammal in the world?', ['African Elephant', 'Blue Whale', 'Giraffe', 'Hippopotamus'], 1],
  ['Which gas do plants absorb from the air?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Helium'], 2],
  ['How many sides does a hexagon have?', ['5', '6', '7', '8'], 1],
  ['Which country gifted the Statue of Liberty to the USA?', ['England', 'Spain', 'France', 'Italy'], 2],
  ['What is the hardest natural substance?', ['Gold', 'Iron', 'Diamond', 'Quartz'], 2],
  ['Taj Mahal is located in which city?', ['Delhi', 'Agra', 'Jaipur', 'Lucknow'], 1],
  ['Which is the smallest prime number?', ['0', '1', '2', '3'], 2],
  ['What does CPU stand for?', ['Central Processing Unit', 'Computer Personal Unit', 'Central Program Utility', 'Core Processing Update'], 0],
  ['Who painted the Mona Lisa?', ['Van Gogh', 'Picasso', 'Leonardo da Vinci', 'Michelangelo'], 2],
  ['Which festival is called the Festival of Lights?', ['Holi', 'Diwali', 'Eid', 'Pongal'], 1],
  ['How many continents are there?', ['5', '6', '7', '8'], 2],
  ['Which animal is the national animal of India?', ['Lion', 'Elephant', 'Tiger', 'Leopard'], 2],
  ['What is the boiling point of water at sea level in Celsius?', ['90', '100', '110', '120'], 1],
  ['Which is the national bird of India?', ['Sparrow', 'Peacock', 'Parrot', 'Eagle'], 1],
  ['Who is known for the theory of relativity?', ['Newton', 'Galileo', 'Albert Einstein', 'Tesla'], 2],
  ['Which is the largest state of India by area?', ['Madhya Pradesh', 'Maharashtra', 'Rajasthan', 'Uttar Pradesh'], 2],
  ['What color do you get by mixing blue and yellow?', ['Green', 'Purple', 'Orange', 'Brown'], 0],
  ['Which is the fastest land animal?', ['Lion', 'Cheetah', 'Horse', 'Leopard'], 1],
  ['What is the currency of Japan?', ['Won', 'Yuan', 'Yen', 'Ringgit'], 2],
  ['Which organ pumps blood in the human body?', ['Lungs', 'Liver', 'Heart', 'Kidney'], 2],
  ['What is the square root of 144?', ['10', '11', '12', '14'], 2],
  ['Which language has the most native speakers in the world?', ['English', 'Mandarin Chinese', 'Hindi', 'Spanish'], 1],
  ['How many strings does a standard guitar have?', ['4', '5', '6', '7'], 2],
  ['Which planet is closest to the Sun?', ['Venus', 'Mercury', 'Earth', 'Mars'], 1],
  ['What does HTML stand for?', ['HyperText Markup Language', 'High Transfer Markup Language', 'Hyper Tool Multi Language', 'Home Text Markup Level'], 0],
  ['Which sport is Sachin Tendulkar famous for?', ['Football', 'Hockey', 'Cricket', 'Tennis'], 2],
  ['What is the chemical symbol for gold?', ['Go', 'Gd', 'Au', 'Ag'], 2],
  ['Which city is known as the Pink City of India?', ['Jodhpur', 'Jaipur', 'Udaipur', 'Jaisalmer'], 1],
  ['How many colors are there in a rainbow?', ['5', '6', '7', '8'], 2],
  ['The Gateway of India is in which city?', ['Mumbai', 'Pune', 'Nashik', 'Goa'], 0],
]

const BONUS = [50, 30, 20]

export const quiz = {
  id: 'quiz',
  name: 'Quiz Blitz',
  emoji: '🧠',
  min: 2,
  max: 10,
  blurb: '10 quick questions. Be right and be fast to score more.',
  rules:
    'Everyone sees the same question and four options. Pick fast. Correct answers score 100 points, plus a speed bonus for the first three correct answers. When everyone has answered (or the host taps Reveal) the answer is shown.',
  start() {
    return { qs: shuffle(Q).slice(0, 10), i: 0, phase: 'ask', answers: {}, scores: {}, gained: {} }
  },
  act(s, pid, d, players, isHost) {
    const reveal = () => {
      const right = s.qs[s.i][2]
      const ok = Object.entries(s.answers).filter(([, a]) => a.choice === right).sort((a, b) => a[1].order - b[1].order)
      s.gained = {}
      ok.forEach(([id], rank) => {
        const g = 100 + (BONUS[rank] || 0)
        s.gained[id] = g
        s.scores[id] = (s.scores[id] || 0) + g
      })
      s.phase = 'reveal'
    }
    if (d.k === 'answer' && s.phase === 'ask' && !s.answers[pid] && d.choice >= 0 && d.choice < 4) {
      s.answers[pid] = { choice: d.choice, order: Object.keys(s.answers).length }
      if (players.every((p) => s.answers[p.id])) reveal()
    } else if (d.k === 'reveal' && isHost && s.phase === 'ask') reveal()
    else if (d.k === 'next' && isHost && s.phase === 'reveal') {
      if (s.i + 1 >= s.qs.length) s.phase = 'over'
      else {
        s.i += 1
        s.answers = {}
        s.gained = {}
        s.phase = 'ask'
      }
    }
  },
  view(s, pid) {
    const q = s.qs[s.i]
    const revealed = s.phase !== 'ask'
    return {
      i: s.i,
      total: s.qs.length,
      phase: s.phase,
      text: q[0],
      options: q[1],
      mine: s.answers[pid]?.choice ?? null,
      answered: Object.keys(s.answers).length,
      right: revealed ? q[2] : null,
      picks: revealed ? Object.fromEntries(Object.entries(s.answers).map(([k, a]) => [k, a.choice])) : null,
      gained: s.gained,
      scores: s.scores,
    }
  },
  Board({ v, players, send, isHost, me }) {
    return (
      <div className="stack">
        {v.phase !== 'over' && (
          <div className="card pop" key={v.i}>
            <p className="muted">Question {v.i + 1}/{v.total}</p>
            <h2>{v.text}</h2>
            <div className="opts">
              {v.options.map((o, idx) => {
                let cls = 'opt'
                if (v.mine === idx) cls += ' mine'
                if (v.right !== null) cls += idx === v.right ? ' right' : v.mine === idx ? ' wrong' : ''
                return (
                  <button key={idx} className={cls} disabled={v.mine !== null || v.phase !== 'ask'} onClick={() => send({ k: 'answer', choice: idx })}>
                    {o}
                  </button>
                )
              })}
            </div>
            {v.phase === 'ask' && <p className="muted center">{v.answered}/{players.length} answered</p>}
            {v.phase === 'reveal' && <p className="center">{v.gained[me] ? `+${v.gained[me]} points!` : 'No points this time'}</p>}
            {isHost && v.phase === 'ask' && <button className="btn ghost" onClick={() => send({ k: 'reveal' })}>Reveal now</button>}
            {isHost && v.phase === 'reveal' && <button className="btn" onClick={() => send({ k: 'next' })}>{v.i + 1 >= v.total ? 'Finish' : 'Next question'}</button>}
          </div>
        )}
        {v.phase === 'over' && <div className="card center pop"><h2>Quiz over! 🏁</h2></div>}
        <Scoreboard players={players} scores={v.scores} />
      </div>
    )
  },
}
