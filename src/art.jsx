// Original flat-illustration cover art for every game, in a bold poster style:
// saturated panel, title lettering with an accent underline, and a bright
// tilted illustration per game. Everything is drawn here as SVG shapes.
// No images, no copied assets, no emoji fonts.

// ---------- shared kit ----------
const DARK = '#232A4A'
const pips = { 1: [[0, 0]], 2: [[-5, -5], [5, 5]], 3: [[-5, -5], [0, 0], [5, 5]], 4: [[-5, -5], [5, -5], [-5, 5], [5, 5]], 5: [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]], 6: [[-5, -6], [5, -6], [-5, 0], [5, 0], [-5, 6], [5, 6]] }
const Card = ({ x, y, r = 0, w = 26, h = 36, c = '#fff', children }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4.5} fill={c} stroke="#1a1f3d" strokeOpacity=".25" strokeWidth="1.6" />
    {children}
  </g>
)
const Die = ({ x, y, r = 0, s = 24, c = '#fff', p = DARK, n = 5 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s / 4.5} fill={c} stroke="#1a1f3d" strokeOpacity=".25" strokeWidth="1.6" />
    {pips[n].map(([a, b], k) => <circle key={k} cx={(a * s) / 26} cy={(b * s) / 26} r={s / 8.5} fill={p} />)}
  </g>
)
const Ball = ({ x, y, r = 8, c = '#FF5D8F' }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={c} stroke="#1a1f3d" strokeOpacity=".22" strokeWidth="1.4" />
    <circle cx={x - r / 3} cy={y - r / 3} r={r / 3.4} fill="#ffffff" opacity=".55" />
  </g>
)
const Chip = ({ x, y, r = 9, c = '#FF5D8F' }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={c} stroke="#fff" strokeWidth="2.6" strokeDasharray="4 3.4" />
    <circle cx={x} cy={y} r={r - 4.4} fill={c} stroke="#ffffff88" strokeWidth="1.2" />
  </g>
)
const Star = ({ x, y, s = 1, c = '#FFD93D' }) => (
  <path d="M0 -8 L2.2 -2.4 L8 -2.2 L3.2 1.6 L4.8 7.4 L0 4 L-4.8 7.4 L-3.2 1.6 L-8 -2.2 L-2.2 -2.4 Z" transform={`translate(${x} ${y}) scale(${s})`} fill={c} stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1" />
)
const HEART = 'M0 3 C0 -1 -5 -2.6 -6.8 .8 C-8.6 4.2 -4.2 7.6 0 10 C4.2 7.6 8.6 4.2 6.8 .8 C5 -2.6 0 -1 0 3 Z'
const SPADE = 'M0 -7 C-2.6 -2.6 -6.8 0 -6.8 3.4 C-6.8 5.9 -4.2 7.6 -1.7 6.8 C-2.6 8.5 -3.4 9.3 -4.2 10 L4.2 10 C3.4 9.3 2.6 8.5 1.7 6.8 C4.2 7.6 6.8 5.9 6.8 3.4 C6.8 0 2.6 -2.6 0 -7 Z'
const CLUB = 'M0 -6 a4.2 4.2 0 1 1 -1 8.3 L1.6 10 h-3.2 L0 2.3 A4.2 4.2 0 1 1 0 -6 Z M-4.6 1 a4.2 4.2 0 1 0 3.4 1.7 M4.6 1 a4.2 4.2 0 1 1 -3.4 1.7'
const DIAM = 'M0 -8 L5 0 L0 8 L-5 0 Z'
const Suit = ({ d, x = 0, y = 0, s = 1, c = DARK }) => <path d={d} transform={`translate(${x} ${y}) scale(${s})`} fill={c} />

// ---------- display titles (short, uppercase-ready) ----------
const TITLES = {
  uno: 'UNO', housie: 'HOUSIE', quiz: 'QUIZ BLITZ', imposter: 'ODD ONE OUT', mafia: 'NIGHT VILLAGE', mostlikely: 'MOST LIKELY TO', draw: 'DRAW & GUESS', truthdare: 'TRUTH OR DARE', neverhave: 'NEVER HAVE I EVER', twotruths: 'TWO TRUTHS & A LIE', charades: 'CHARADES', emojiquiz: 'EMOJI QUIZ', npat: 'NPAT',
  tictactoe: 'TIC TAC TOE', connect4: 'CONNECT FOUR', rps: 'ROCK PAPER SCISSORS', chess: 'CHESS', chessai: 'CHESS VS PC', checkers: 'CHECKERS', checkersai: 'CHECKERS VS PC', reversi: 'REVERSI', dots: 'DOTS & BOXES', mancala: 'MANCALA', battleship: 'BATTLESHIP', ludo: 'LUDO', snakes: 'SNAKES & LADDERS',
  g2048: '2048', memory: 'MEMORY MATCH', mines: 'MINESWEEPER', snake: 'SNAKE', sudoku: 'SUDOKU', wordguess: 'WORD GUESS', hangman: 'HANGMAN', slide: 'SLIDING PUZZLE', mastermind: 'MASTERMIND', simon: 'MEMORY SEQUENCE', reaction: 'REACTION TIME', numguess: 'NUMBER GUESS', flap: 'FLAP GLIDE', blockdrop: 'BLOCK DROP', brick: 'BRICK BREAKER', whack: 'WHACK-A-MOLE', pong: 'PONG',
  callbreak: 'CALL BREAK', spades: 'SPADES', hearts: 'HEARTS', court: 'COURT PIECE', eights: 'CRAZY EIGHTS', gofish: 'GO FISH', oldmaid: 'OLD MAID', bluff: 'BLUFF', sevens: 'SEVENS', war: 'WAR', donkey: 'DONKEY', rummy: 'RUMMY', blackjack: 'BLACKJACK', teenpatti: 'TEEN PATTI', solitaire: 'SOLITAIRE', gin: 'GIN RUMMY', poker: 'POKER',
  watersort: 'WATER SORT', nutsbolts: 'NUTS & BOLTS', blockfill: 'BLOCK FILL', colorconnect: 'COLOR CONNECT', crosssums: 'CROSS SUMS', matchnums: 'MATCHING NUMBERS', pointers: 'POINTERS', petdoku: 'PETDOKU', mazepaint: 'MAZE PAINT', wordfinder: 'WORD FINDER', escape: 'ESCAPE', tapmatch: 'TAP MATCH', colorblocks: 'COLOR BLOCKS', woodenblocks: 'WOODEN BLOCKS', numbermerge: 'NUMBER MERGE', numberconnect: 'NUMBER CONNECT', tower: 'TOWER', yatzy: 'YATZY', dominoes: 'DOMINOES', guesswho: 'GUESS THE PERSON', darts: 'DARTS', archery: 'ARCHERY', fruitmerge: 'FRUIT MERGE', ballrun: 'BALL RUN', spider: 'SPIDER SOLITAIRE', spiderette: 'SPIDERETTE', freecell: 'FREECELL',
}

// ---------- per-game panels: [bg top, bg bottom, ink, accent] ----------
const P = {
  violet: ['#7C5CFC', '#5535D6'], grape: ['#B45CF0', '#8B3BD6'], teal: ['#2BC4A8', '#0F9A84'], ocean: ['#2EA8E6', '#1B6FC2'],
  rose: ['#FF6FA5', '#E84E86'], coral: ['#FF8A5C', '#F06030'], amber: ['#FFC53D', '#F09A12'], lime: ['#8BD450', '#5CAF2E'],
  green: ['#3ECF6A', '#1FA84C'], cream: ['#FFF3D6', '#F5DFA8'], sky: ['#7ED4F5', '#3FAEE0'], blush: ['#FFB3C7', '#F586AC'],
  slate: ['#5B6B8C', '#3B4763'], wine: ['#D64E6E', '#A82E4E'], navy: ['#3D5AFE', '#2438C9'], peach: ['#FFC09A', '#F59762'],
  mint: ['#7FE3C3', '#3EC49A'], lilac: ['#D5A6F5', '#B478E8'], sand: ['#F0D9A8', '#DDBE7E'], royal: ['#6E8BFF', '#3D5BE0'],
}
const BGS = {
  uno: P.rose, housie: P.violet, quiz: P.ocean, imposter: P.slate, mafia: P.navy, mostlikely: P.coral, draw: P.amber, truthdare: P.rose, neverhave: P.grape, twotruths: P.teal, charades: P.coral, emojiquiz: P.amber, npat: P.lime,
  tictactoe: P.sky, connect4: P.ocean, rps: P.violet, chess: P.sand, chessai: P.slate, checkers: P.coral, checkersai: P.wine, reversi: P.green, dots: P.lilac, mancala: P.sand, battleship: P.ocean, ludo: P.rose, snakes: P.green,
  g2048: P.amber, memory: P.violet, mines: P.slate, snake: P.lime, sudoku: P.sky, wordguess: P.teal, hangman: P.coral, slide: P.grape, mastermind: P.navy, simon: P.rose, reaction: P.amber, numguess: P.ocean, flap: P.sky, blockdrop: P.violet, brick: P.coral, whack: P.lime, pong: P.teal,
  callbreak: P.teal, spades: P.slate, hearts: P.rose, court: P.amber, eights: P.ocean, gofish: P.sky, oldmaid: P.grape, bluff: P.wine, sevens: P.green, war: P.coral, donkey: P.lime, rummy: P.violet, blackjack: P.navy, teenpatti: P.amber, solitaire: P.green, gin: P.teal, poker: P.wine,
  watersort: P.sky, nutsbolts: P.coral, blockfill: P.grape, colorconnect: P.teal, crosssums: P.ocean, matchnums: P.green, pointers: P.amber, petdoku: P.blush, mazepaint: P.rose, wordfinder: P.violet, escape: P.sand, tapmatch: P.coral, colorblocks: P.ocean, woodenblocks: P.sand, numbermerge: P.navy, numberconnect: P.teal, tower: P.violet, yatzy: P.coral, dominoes: P.slate, guesswho: P.lilac, darts: P.green, archery: P.amber, fruitmerge: P.lime, ballrun: P.navy, spider: P.teal, spiderette: P.grape, freecell: P.ocean,
}
// light panels take dark ink
const LIGHT = new Set(['cream', 'sky', 'blush', 'amber', 'sand', 'mint', 'peach', 'lime'])
const PALKEY = {}
for (const [k, v] of Object.entries(P)) PALKEY[v[0]] = k

// ---------- scenes (drawn for a 160x100 panel, title zone is top-left ~y<30) ----------
const MOTIFS = {
  uno: (
    <g transform="rotate(-8 80 70)">
      <Card x={56} y={66} r={-12}><ellipse cx="0" cy="0" rx="9" ry="6" fill="#F44E4E" transform="rotate(-25)" /></Card>
      <Card x={82} y={64} r={2}><ellipse cx="0" cy="0" rx="9" ry="6" fill="#3ECF6A" transform="rotate(-25)" /></Card>
      <Card x={108} y={66} r={14}><text x="0" y="5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B82F6">+4</text></Card>
    </g>
  ),
  housie: (
    <g transform="rotate(-4 80 66)">
      <rect x="44" y="40" width="72" height="48" rx="7" fill="#fff" />
      {[0, 1, 2, 3].map((c) => [0, 1].map((r) => <circle key={c + '' + r} cx={56 + c * 16} cy={54 + r * 16} r="5" fill={(c + r) % 3 === 0 ? '#FFC53D' : '#E8E4F5'} stroke="#1a1f3d" strokeOpacity=".12" strokeWidth="1" />))}
      <Ball x={124} y={44} r={9} c="#FF6FA5" />
      <text x="124" y="48" textAnchor="middle" fontSize="9" fontWeight="900" fill="#fff">7</text>
    </g>
  ),
  quiz: (
    <g>
      <circle cx="80" cy="66" r="26" fill="#fff" />
      <text x="80" y="78" textAnchor="middle" fontSize="36" fontWeight="900" fill="#2EA8E6">?</text>
      <Star x={118} y={40} s={0.9} /><Star x={46} y={48} s={0.6} c="#fff" />
    </g>
  ),
  imposter: (
    <g>
      <g transform="translate(62 66)"><circle cx="0" cy="-12" r="11" fill="#fff" /><path d="M-13 12 c0-13 26-13 26 0 Z" fill="#fff" /></g>
      <g transform="translate(100 68)"><circle cx="0" cy="-12" r="11" fill="#FFC53D" /><path d="M-13 12 c0-13 26-13 26 0 Z" fill="#FFC53D" /><circle cx="13" cy="-24" r="7" fill="#232A4A" /><circle cx="15.5" cy="-26.5" r="2" fill="#fff" /></g>
    </g>
  ),
  mafia: (
    <g>
      <path d="M88 34 A30 30 0 1 0 88 94 A23 23 0 1 1 88 34 Z" fill="#FFF3D6" />
      <Star x={120} y={42} s={0.8} /><Star x={52} y={88} s={0.55} c="#fff" />
      <circle cx="58" cy="46" r="2.4" fill="#fff" opacity=".8" /><circle cx="70" cy="96" r="1.8" fill="#fff" opacity=".6" />
    </g>
  ),
  mostlikely: (
    <g>
      {[54, 80, 106].map((x, i) => (
        <g key={x} opacity={i === 1 ? 1 : 0.55}>
          <circle cx={x} cy="52" r="10" fill={i === 1 ? '#232A4A' : '#ffffff66'} />
          <path d={`M${x - 12} 74 c0-12 24-12 24 0 Z`} fill={i === 1 ? '#232A4A' : '#ffffff66'} />
        </g>
      ))}
      <path d="M80 74 v10 M74 80 h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  draw: (
    <g transform="rotate(-6 80 64)">
      <rect x="46" y="38" width="56" height="44" rx="6" fill="#fff" />
      <path d="M54 66 q10-18 20-8 t18-10" stroke="#FF6FA5" strokeWidth="3.6" fill="none" strokeLinecap="round" />
      <g transform="translate(112 40) rotate(40)"><rect x="-4" y="-12" width="8" height="20" rx="2.5" fill="#FFC53D" stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1.2" /><path d="M-4 8 L0 16 L4 8 Z" fill="#232A4A" /></g>
    </g>
  ),
  truthdare: (
    <g transform="translate(80 64)">
      <path d="M0 -26 c5 10 16 14 16 28 a16 16 0 1 1 -32 0 c0-8 5-12 7-18 c3 5 5 7 9 7 c-2-7-2-12 0-17 Z" fill="#FFF3D6" />
      <path d="M0 -12 c2.6 5 8 7 8 14 a8 8 0 1 1 -16 0 c0-4 2.6-6 3.6-9 c1.6 2.6 2.4 3.4 4.4 3.4 c-1-3.6-1-6 0-8.4 Z" fill="#FF8A5C" />
    </g>
  ),
  neverhave: (
    <g transform="translate(80 62)">
      <path d="M-16 10 V-12 a4.5 4.5 0 0 1 9 0 v13 M-7 4 V-20 a4.5 4.5 0 0 1 9 0 v22 M2 2 V-18 a4.5 4.5 0 0 1 9 0 v22 M11 4 V-8 a4.5 4.5 0 0 1 9 0 v22 c0 11 -7 15 -18 15 c-9 0 -13-3.5 -18-10.5 l-7-9 a4.2 4.2 0 0 1 6.5-5.4 l5.5 5.4" fill="#FFF3D6" stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1.6" />
    </g>
  ),
  twotruths: (
    <g>
      <circle cx="58" cy="62" r="17" fill="#fff" /><path d="M50 62 l6 6 11-11" stroke="#1FA84C" strokeWidth="4.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="104" cy="62" r="17" fill="#fff" /><path d="M97 55 l14 14 M111 55 l-14 14" stroke="#F44E4E" strokeWidth="4.4" strokeLinecap="round" />
    </g>
  ),
  charades: (
    <g>
      <g transform="translate(62 64)"><rect x="-16" y="-18" width="32" height="36" rx="12" fill="#FFF3D6" /><circle cx="-6" cy="-5" r="2.6" fill="#232A4A" /><circle cx="6" cy="-5" r="2.6" fill="#232A4A" /><path d="M-7 6 q7 7 14 0" stroke="#232A4A" strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
      <g transform="translate(100 66)"><rect x="-16" y="-18" width="32" height="36" rx="12" fill="#fff" /><circle cx="-6" cy="-5" r="2.6" fill="#232A4A" /><circle cx="6" cy="-5" r="2.6" fill="#232A4A" /><path d="M-7 10 q7 -7 14 0" stroke="#232A4A" strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>
    </g>
  ),
  emojiquiz: (
    <g>
      <circle cx="66" cy="64" r="20" fill="#FFF3D6" />
      <circle cx="59" cy="59" r="2.8" fill="#232A4A" /><circle cx="73" cy="59" r="2.8" fill="#232A4A" />
      <path d="M58 70 q8 8 16 0" stroke="#232A4A" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="106" cy="60" r="13" fill="#fff" /><text x="106" y="66" textAnchor="middle" fontSize="17" fontWeight="900" fill="#F09A12">?</text>
    </g>
  ),
  npat: (
    <g transform="rotate(-3 80 60)">
      <rect x="48" y="38" width="64" height="46" rx="7" fill="#fff" />
      <line x1="58" y1="52" x2="102" y2="52" stroke="#B9C2E0" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="58" y1="63" x2="102" y2="63" stroke="#B9C2E0" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="58" y1="74" x2="88" y2="74" stroke="#B9C2E0" strokeWidth="3.4" strokeLinecap="round" />
      <text x="118" y="84" fontSize="19" fontWeight="900" fill="#232A4A" transform="rotate(10 118 84)">Aa</text>
    </g>
  ),
  tictactoe: (
    <g transform="rotate(-5 80 64)">
      <rect x="46" y="32" width="68" height="62" rx="9" fill="#fff" />
      <line x1="69" y1="40" x2="69" y2="86" stroke="#B9C2E0" strokeWidth="3" /><line x1="91" y1="40" x2="91" y2="86" stroke="#B9C2E0" strokeWidth="3" />
      <line x1="54" y1="55" x2="106" y2="55" stroke="#B9C2E0" strokeWidth="3" /><line x1="54" y1="71" x2="106" y2="71" stroke="#B9C2E0" strokeWidth="3" />
      <path d="M55 41 l9 9 M64 41 l-9 9" stroke="#F44E4E" strokeWidth="4" strokeLinecap="round" />
      <path d="M77 57 l9 9 M86 57 l-9 9" stroke="#F44E4E" strokeWidth="4" strokeLinecap="round" />
      <circle cx="80" cy="47.5" r="5.5" stroke="#2EA8E6" strokeWidth="4" fill="none" />
      <circle cx="102" cy="79" r="5.5" stroke="#2EA8E6" strokeWidth="4" fill="none" />
    </g>
  ),
  connect4: (
    <g transform="rotate(3 80 64)">
      <rect x="48" y="34" width="64" height="56" rx="9" fill="#2456C9" />
      {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => <circle key={c + '' + r} cx={61 + c * 13} cy={46 + r * 13} r="4.8" fill={r === 2 && c < 3 ? (c % 2 ? '#FFC53D' : '#F44E4E') : '#12306B'} />))}
    </g>
  ),
  rps: (
    <g>
      <circle cx="58" cy="52" r="13" fill="#8D99B8" /><circle cx="54" cy="48" r="3.4" fill="#AEB9D4" />
      <g transform="translate(104 50)"><rect x="-9" y="-12" width="18" height="22" rx="6" fill="#fff" /><line x1="-3" y1="-12" x2="-3" y2="-4" stroke="#B9C2E0" strokeWidth="2.4" /><line x1="3" y1="-12" x2="3" y2="-4" stroke="#B9C2E0" strokeWidth="2.4" /></g>
      <g transform="translate(80 84)"><path d="M-8 8 L0 -8 L8 8 Z" fill="#FFC53D" /><line x1="-3" y1="2" x2="3" y2="2" stroke="#F09A12" strokeWidth="2.2" /></g>
    </g>
  ),
  chess: (
    <g transform="rotate(-4 80 66)">
      <rect x="40" y="36" width="80" height="56" rx="7" fill="#fff" />
      {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => (c + r) % 2 === 0 && <rect key={c + '' + r} x={40 + c * 20} y={36 + r * 18.6} width="20" height="18.6" fill="#E8D3A8" />))}
      <path d="M74 84 L74 70 C74 60 80 57 87 54 L84 47 L89 49 C91 44 95 41 99 41 L98 47 C102 49 103 54 102 58 L95 62 C94 66 94 74 94 84 Z" fill="#232A4A" />
      <circle cx="58" cy="50" r="6" fill="#fff" stroke="#232A4A" strokeWidth="2.6" />
    </g>
  ),
  chessai: (
    <g transform="rotate(3 80 66)">
      <rect x="40" y="36" width="80" height="56" rx="7" fill="#2B3350" />
      {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => (c + r) % 2 === 1 && <rect key={c + '' + r} x={40 + c * 20} y={36 + r * 18.6} width="20" height="18.6" fill="#3D4A73" />))}
      <path d="M70 88 L70 74 C70 64 76 61 83 58 L80 51 L85 53 C87 48 91 45 95 45 L94 51 C98 53 99 58 98 62 L91 66 C90 70 90 78 90 88 Z" fill="#fff" />
      <rect x="98" y="42" width="16" height="12" rx="3" fill="#3ECF6A" /><circle cx="103" cy="48" r="1.8" fill="#232A4A" /><circle cx="109" cy="48" r="1.8" fill="#232A4A" />
    </g>
  ),
  checkers: (
    <g transform="rotate(-4 80 64)">
      <rect x="44" y="34" width="72" height="56" rx="7" fill="#F5DFA8" />
      {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => (c + r) % 2 === 0 && <rect key={c + '' + r} x={44 + c * 18} y={34 + r * 18.6} width="18" height="18.6" fill="#C98B4E" />))}
      {[58, 80, 102].map((x) => <circle key={x} cx={x} cy="43" r="6.4" fill="#232A4A" stroke="#000" strokeOpacity=".2" strokeWidth="1" />)}
      {[69, 91].map((x) => <circle key={x} cx={x} cy="80" r="6.4" fill="#fff" stroke="#1a1f3d" strokeOpacity=".25" strokeWidth="1.4" />)}
      <circle cx="80" cy="61" r="6.4" fill="#F44E4E" stroke="#fff" strokeWidth="1.6" />
    </g>
  ),
  checkersai: (
    <g transform="rotate(4 80 64)">
      <rect x="44" y="34" width="72" height="56" rx="7" fill="#4A3350" />
      {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => (c + r) % 2 === 1 && <rect key={c + '' + r} x={44 + c * 18} y={34 + r * 18.6} width="18" height="18.6" fill="#6B4470" />))}
      {[58, 80, 102].map((x) => <circle key={x} cx={x} cy="43" r="6.4" fill="#FFC53D" stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1" />)}
      {[69, 91].map((x) => <circle key={x} cx={x} cy="80" r="6.4" fill="#fff" stroke="#1a1f3d" strokeOpacity=".25" strokeWidth="1.4" />)}
      <rect x="72" y="55" width="16" height="12" rx="3" fill="#3ECF6A" /><circle cx="77" cy="61" r="1.8" fill="#232A4A" /><circle cx="83" cy="61" r="1.8" fill="#232A4A" />
    </g>
  ),
  reversi: (
    <g transform="rotate(-3 80 64)">
      <rect x="44" y="32" width="72" height="62" rx="7" fill="#1FA84C" />
      {[1, 2, 3].map((i) => <line key={'v' + i} x1={44 + i * 18} y1="34" x2={44 + i * 18} y2="92" stroke="#157A38" strokeWidth="2" />)}
      {[1, 2].map((i) => <line key={'h' + i} x1="46" y1={32 + i * 20.6} x2="114" y2={32 + i * 20.6} stroke="#157A38" strokeWidth="2" />)}
      <circle cx="71" cy="63" r="7" fill="#fff" /><circle cx="89" cy="63" r="7" fill="#232A4A" />
      <circle cx="89" cy="43" r="7" fill="#fff" /><circle cx="71" cy="43" r="7" fill="#232A4A" />
    </g>
  ),
  dots: (
    <g>
      {[52, 80, 108].map((x) => [44, 68, 92].map((y) => <circle key={x + '' + y} cx={x} cy={y} r="3.6" fill="#fff" />))}
      <line x1="52" y1="44" x2="80" y2="44" stroke="#FFC53D" strokeWidth="4" strokeLinecap="round" />
      <line x1="80" y1="44" x2="80" y2="68" stroke="#FF6FA5" strokeWidth="4" strokeLinecap="round" />
      <line x1="80" y1="68" x2="52" y2="68" stroke="#2EA8E6" strokeWidth="4" strokeLinecap="round" />
      <line x1="108" y1="68" x2="108" y2="92" stroke="#3ECF6A" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  mancala: (
    <g transform="rotate(-3 80 62)">
      <rect x="36" y="40" width="88" height="40" rx="20" fill="#B0763E" />
      <rect x="36" y="40" width="88" height="40" rx="20" fill="#00000018" />
      {[54, 71, 88, 105].map((x) => <circle key={x} cx={x} cy="52" r="6.6" fill="#7A4A20" />)}
      {[54, 71, 88, 105].map((x) => <circle key={x} cx={x} cy="68" r="6.6" fill="#7A4A20" />)}
      <circle cx="70" cy="51" r="2.4" fill="#FFC53D" /><circle cx="73.5" cy="54" r="2.4" fill="#2EA8E6" /><circle cx="87" cy="67" r="2.4" fill="#FF6FA5" /><circle cx="90.5" cy="70" r="2.4" fill="#FFC53D" />
    </g>
  ),
  battleship: (
    <g>
      <path d="M40 66 h80 l-9 16 h-62 Z" fill="#4A5A80" />
      <rect x="64" y="50" width="10" height="16" fill="#8D99B8" /><rect x="78" y="44" width="9" height="22" fill="#8D99B8" /><rect x="91" y="54" width="8" height="12" fill="#8D99B8" />
      <path d="M34 84 q8-6 16 0 t16 0 t16 0 t16 0 t16 0" stroke="#7ED4F5" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <circle cx="116" cy="38" r="7" fill="none" stroke="#FFC53D" strokeWidth="3" /><line x1="116" y1="29" x2="116" y2="47" stroke="#FFC53D" strokeWidth="3" /><line x1="107" y1="38" x2="125" y2="38" stroke="#FFC53D" strokeWidth="3" />
    </g>
  ),
  ludo: (
    <g transform="rotate(-4 80 62)">
      <rect x="42" y="34" width="76" height="56" rx="9" fill="#fff" />
      <rect x="46" y="38" width="20" height="20" rx="4" fill="#F44E4E" /><rect x="94" y="38" width="20" height="20" rx="4" fill="#3ECF6A" />
      <rect x="46" y="66" width="20" height="20" rx="4" fill="#3B82F6" /><rect x="94" y="66" width="20" height="20" rx="4" fill="#FFC53D" />
      <circle cx="80" cy="62" r="8" fill="#E8E4F5" stroke="#B9C2E0" strokeWidth="1.6" />
      <circle cx="56" cy="48" r="4.4" fill="#fff" /><circle cx="104" cy="48" r="4.4" fill="#fff" /><circle cx="56" cy="76" r="4.4" fill="#fff" /><circle cx="104" cy="76" r="4.4" fill="#232A4A" />
    </g>
  ),
  snakes: (
    <g>
      <path d="M46 84 q10-6 4-14 q-6-9 6-12 q14-3 10-14 q-3-8 8-8" stroke="#FFC53D" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="75" cy="36" r="5.6" fill="#FFC53D" /><circle cx="77" cy="34.4" r="1.5" fill="#232A4A" />
      <g transform="rotate(8 108 60)"><rect x="102" y="34" width="4.6" height="50" fill="#fff" /><rect x="114" y="34" width="4.6" height="50" fill="#fff" />{[42, 54, 66, 78].map((y) => <rect key={y} x="102" y={y} width="16.6" height="4" fill="#fff" />)}</g>
    </g>
  ),
  g2048: (
    <g transform="rotate(-3 80 62)">
      {[['#F5DFA8', 0, 0, '2', '#8a6d3b'], ['#FFC53D', 1, 0, '4', '#fff'], ['#FF8A5C', 0, 1, '64', '#fff'], ['#F44E4E', 1, 1, '128', '#fff']].map(([c, cx, ry, t, tc], i) => (
        <g key={i}><rect x={46 + cx * 36} y={36 + ry * 28} width="32" height="24" rx="6" fill={c} /><text x={62 + cx * 36} y={53 + ry * 28} textAnchor="middle" fontSize="11.5" fontWeight="900" fill={tc}>{t}</text></g>
      ))}
      <Star x={116} y={38} s={0.7} />
    </g>
  ),
  memory: (
    <g>
      <Card x={62} y={62} r={-10} w={32} h={44}><rect x="-11" y="-16" width="22" height="32" rx="3" fill="#7C5CFC" opacity=".28" /><Suit d={SPADE} s={0.9} c="#7C5CFC" /></Card>
      <Card x={96} y={62} r={9} w={32} h={44}><Star x={0} y={2} s={1.1} /></Card>
    </g>
  ),
  mines: (
    <g>
      <circle cx="76" cy="64" r="17" fill="#232A4A" />
      <line x1="76" y1="47" x2="76" y2="38" stroke="#232A4A" strokeWidth="4" strokeLinecap="round" />
      <path d="M76 38 q7-7 13-2" stroke="#FFC53D" strokeWidth="3" fill="none" strokeLinecap="round" />
      {[0, 60, 120, 180, 240, 300].map((a) => <line key={a} x1={76 + 21 * Math.cos((a * Math.PI) / 180)} y1={64 + 21 * Math.sin((a * Math.PI) / 180)} x2={76 + 26 * Math.cos((a * Math.PI) / 180)} y2={64 + 26 * Math.sin((a * Math.PI) / 180)} stroke="#FFC53D" strokeWidth="3.4" strokeLinecap="round" />)}
      <circle cx="70" cy="59" r="4" fill="#8D99B8" />
      <path d="M112 44 v14 M105 51 h14" stroke="#F44E4E" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  snake: (
    <g>
      <path d="M42 76 h22 a10 10 0 0 0 0-20 h-12 a10 10 0 0 1 0-20 h30" stroke="#1FA84C" strokeWidth="10" fill="none" strokeLinecap="round" />
      <circle cx="86" cy="36" r="8" fill="#1FA84C" /><circle cx="88.5" cy="33.5" r="1.8" fill="#fff" />
      <circle cx="112" cy="72" r="7.5" fill="#F44E4E" /><path d="M112 64.5 q3-4 6-2" stroke="#1FA84C" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </g>
  ),
  sudoku: (
    <g transform="rotate(3 80 62)">
      <rect x="50" y="30" width="60" height="64" rx="7" fill="#fff" />
      <line x1="70" y1="32" x2="70" y2="92" stroke="#B9C2E0" strokeWidth="2.4" /><line x1="90" y1="32" x2="90" y2="92" stroke="#B9C2E0" strokeWidth="2.4" />
      <line x1="52" y1="51" x2="108" y2="51" stroke="#B9C2E0" strokeWidth="2.4" /><line x1="52" y1="72" x2="108" y2="72" stroke="#B9C2E0" strokeWidth="2.4" />
      <text x="60" y="46" fontSize="12" fontWeight="900" fill="#232A4A">5</text><text x="80" y="66" fontSize="12" fontWeight="900" fill="#2EA8E6">3</text>
      <text x="99" y="46" fontSize="12" fontWeight="900" fill="#232A4A">9</text><text x="60" y="88" fontSize="12" fontWeight="900" fill="#F44E4E">7</text>
      <text x="99" y="88" fontSize="12" fontWeight="900" fill="#B9C2E0">2</text>
    </g>
  ),
  wordguess: (
    <g transform="rotate(-2 80 60)">
      {['W', 'O', 'R', 'D'].map((ch, i) => (
        <g key={ch}>
          <rect x={38 + i * 23} y="40" width="19" height="24" rx="5" fill={i < 2 ? '#3ECF6A' : i === 2 ? '#FFC53D' : '#ffffff55'} />
          <text x={47.5 + i * 23} y="57" textAnchor="middle" fontSize="13" fontWeight="900" fill={i < 3 ? '#fff' : '#ffffffcc'}>{ch}</text>
        </g>
      ))}
      <rect x="38" y="70" width="19" height="24" rx="5" fill="#ffffff33" />
      <rect x="61" y="70" width="19" height="24" rx="5" fill="#ffffff33" />
    </g>
  ),
  hangman: (
    <g>
      <line x1="52" y1="88" x2="52" y2="34" stroke="#7A4A20" strokeWidth="5" strokeLinecap="round" />
      <line x1="52" y1="36" x2="94" y2="36" stroke="#7A4A20" strokeWidth="5" strokeLinecap="round" />
      <line x1="42" y1="88" x2="72" y2="88" stroke="#7A4A20" strokeWidth="5" strokeLinecap="round" />
      <line x1="94" y1="36" x2="94" y2="45" stroke="#7A4A20" strokeWidth="3.4" />
      <circle cx="94" cy="53" r="8" fill="#FFF3D6" stroke="#1a1f3d" strokeOpacity=".25" strokeWidth="1.6" />
      <line x1="94" y1="61" x2="94" y2="76" stroke="#FFF3D6" strokeWidth="4.4" strokeLinecap="round" />
      <line x1="94" y1="65" x2="85" y2="70" stroke="#FFF3D6" strokeWidth="4" strokeLinecap="round" />
      <line x1="94" y1="65" x2="103" y2="70" stroke="#FFF3D6" strokeWidth="4" strokeLinecap="round" />
      <line x1="94" y1="76" x2="87" y2="86" stroke="#FFF3D6" strokeWidth="4" strokeLinecap="round" />
      <line x1="94" y1="76" x2="101" y2="86" stroke="#FFF3D6" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  slide: (
    <g transform="rotate(-3 80 60)">
      {[0, 1, 2].map((c) => [0, 1, 2].map((r) => (c !== 2 || r !== 2) && (
        <g key={c + '' + r}><rect x={48 + c * 23} y={30 + r * 20} width="21" height="18" rx="4" fill={['#FFC53D', '#FF8A5C', '#FF6FA5', '#2EA8E6', '#3ECF6A', '#B45CF0', '#F44E4E', '#7ED4F5'][(r * 3 + c) % 8]} /><text x={58.5 + c * 23} y={43 + r * 20} textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff">{r * 3 + c + 1}</text></g>
      )))}
      <path d="M112 82 l9 0 m0 0 l-4 -4 m4 4 l-4 4" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  ),
  mastermind: (
    <g>
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={50 + i * 20} cy="52" r="9" fill={['#FF6FA5', '#2EA8E6', '#FFC53D', '#3ECF6A'][i]} stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.4" />)}
      <circle cx="66" cy="78" r="3.6" fill="#fff" /><circle cx="80" cy="78" r="3.6" fill="#fff" />
      <circle cx="94" cy="78" r="3.6" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="108" cy="78" r="3.6" fill="none" stroke="#fff" strokeWidth="2" />
    </g>
  ),
  simon: (
    <g>
      <path d="M80 66 L80 40 A26 26 0 0 0 54 66 Z" fill="#F44E4E" />
      <path d="M80 66 L80 40 A26 26 0 0 1 106 66 Z" fill="#3ECF6A" />
      <path d="M80 66 L54 66 A26 26 0 0 0 80 92 Z" fill="#FFC53D" />
      <path d="M80 66 L106 66 A26 26 0 0 1 80 92 Z" fill="#2EA8E6" />
      <circle cx="80" cy="66" r="9" fill="#232A4A" stroke="#fff" strokeWidth="2.6" />
    </g>
  ),
  reaction: <path d="M90 32 L58 70 L77 70 L70 96 L104 56 L83 56 Z" fill="#FFF3D6" stroke="#F09A12" strokeWidth="2.4" strokeLinejoin="round" />,
  numguess: (
    <g>
      <circle cx="76" cy="64" r="24" fill="none" stroke="#fff" strokeWidth="4" />
      <circle cx="76" cy="64" r="13" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="76" cy="64" r="4.6" fill="#FFC53D" />
      <text x="112" y="52" fontSize="20" fontWeight="900" fill="#fff">?</text>
    </g>
  ),
  flap: (
    <g>
      <path d="M56 58 q10-14 24-8 q14 6 22-2 q-2 14-14 18 q-16 6-26 2 q-8-3-6-10 Z" fill="#FFC53D" stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.4" />
      <circle cx="92" cy="52" r="2.6" fill="#232A4A" />
      <path d="M102 56 l10 2 -10 4 Z" fill="#F44E4E" />
      <rect x="36" y="30" width="11" height="26" rx="3" fill="#1FA84C" /><rect x="36" y="76" width="11" height="26" rx="3" fill="#1FA84C" />
      <rect x="120" y="48" width="11" height="26" rx="3" fill="#1FA84C" />
    </g>
  ),
  blockdrop: (
    <g>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={44 + i * 18} y="72" width="17" height="16" rx="3" fill="#2EA8E6" />)}
      <rect x="62" y="38" width="17" height="16" rx="3" fill="#FFC53D" /><rect x="79" y="38" width="17" height="16" rx="3" fill="#FFC53D" />
      <rect x="62" y="54" width="17" height="16" rx="3" fill="#FFC53D" /><rect x="79" y="54" width="17" height="16" rx="3" fill="#FFC53D" />
      <rect x="98" y="55" width="17" height="16" rx="3" fill="#FF6FA5" />
    </g>
  ),
  brick: (
    <g>
      {[0, 1, 2, 3].map((c) => <rect key={c} x={38 + c * 23} y="32" width="20" height="10" rx="2.5" fill={['#F44E4E', '#FFC53D', '#2EA8E6', '#3ECF6A'][c]} />)}
      {[0, 1, 2].map((c) => <rect key={c} x={49 + c * 23} y="46" width="20" height="10" rx="2.5" fill={['#B45CF0', '#FF8A5C', '#7ED4F5'][c]} />)}
      <circle cx="80" cy="68" r="5" fill="#fff" />
      <rect x="56" y="84" width="48" height="7" rx="3.5" fill="#FFF3D6" />
    </g>
  ),
  whack: (
    <g>
      <ellipse cx="80" cy="84" rx="27" ry="8" fill="#7A4A20" />
      <ellipse cx="80" cy="82" rx="27" ry="8" fill="#5C3413" />
      <circle cx="80" cy="60" r="17" fill="#C98B4E" stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.4" />
      <circle cx="74" cy="57" r="2.6" fill="#232A4A" /><circle cx="86" cy="57" r="2.6" fill="#232A4A" />
      <ellipse cx="80" cy="65" rx="4.4" ry="3.2" fill="#FF6FA5" />
      <path d="M70 45 q-3-6 2-8 M90 45 q3-6 -2-8" stroke="#C98B4E" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Star x={112} y={44} s={0.8} />
    </g>
  ),
  pong: (
    <g>
      <rect x="44" y="42" width="8" height="34" rx="4" fill="#2EA8E6" />
      <rect x="108" y="42" width="8" height="34" rx="4" fill="#F44E4E" />
      <circle cx="80" cy="59" r="6.5" fill="#fff" />
      <line x1="80" y1="34" x2="80" y2="44" stroke="#ffffff88" strokeWidth="2.6" strokeDasharray="3 4" />
      <line x1="80" y1="76" x2="80" y2="86" stroke="#ffffff88" strokeWidth="2.6" strokeDasharray="3 4" />
    </g>
  ),
  callbreak: (
    <g>
      <Card x={62} y={62} r={-10}><text x="0" y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill="#232A4A">A</text><Suit d={SPADE} y={-9} s={0.62} /></Card>
      <Card x={88} y={62} r={2}><text x="0" y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill="#232A4A">K</text><Suit d={SPADE} y={-9} s={0.62} /></Card>
      <Card x={112} y={64} r={13}><Suit d={SPADE} s={1.3} /></Card>
    </g>
  ),
  spades: (
    <g>
      <Card x={64} y={62} r={-9}><text x="0" y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill="#232A4A">Q</text><Suit d={SPADE} y={-9} s={0.62} /></Card>
      <Card x={96} y={62} r={9}><Suit d={SPADE} s={1.5} /></Card>
    </g>
  ),
  hearts: (
    <g>
      <Card x={64} y={62} r={-9}><text x="0" y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill="#F44E4E">A</text><Suit d={HEART} y={-9} s={0.62} c="#F44E4E" /></Card>
      <Card x={96} y={62} r={9}><Suit d={HEART} s={1.5} c="#F44E4E" /></Card>
    </g>
  ),
  court: (
    <g>
      <path d="M62 78 L57 50 L70 61 L80 44 L90 61 L103 50 L98 78 Z" fill="#FFC53D" stroke="#B4760F" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="57" cy="50" r="3" fill="#FFC53D" /><circle cx="80" cy="44" r="3" fill="#FFC53D" /><circle cx="103" cy="50" r="3" fill="#FFC53D" />
      <Card x={116} y={52} r={14} w={22} h={30}><Suit d={SPADE} s={0.9} /></Card>
    </g>
  ),
  eights: (
    <g>
      <Card x={66} y={62} r={-10}><text x="0" y="7" textAnchor="middle" fontSize="18" fontWeight="900" fill="#232A4A">8</text><Suit d={CLUB} y={-9} s={0.6} /></Card>
      <Card x={96} y={62} r={10}><text x="0" y="7" textAnchor="middle" fontSize="18" fontWeight="900" fill="#F44E4E">8</text><Suit d={DIAM} y={-9} s={0.6} c="#F44E4E" /></Card>
    </g>
  ),
  gofish: (
    <g>
      <path d="M46 62 q20-18 42 0 q-22 18-42 0 Z" fill="#7ED4F5" stroke="#1a6a94" strokeWidth="1.6" />
      <path d="M88 62 l15-11 v22 Z" fill="#7ED4F5" stroke="#1a6a94" strokeWidth="1.6" />
      <circle cx="57" cy="59" r="2.8" fill="#123" />
      <path d="M64 54 q7 8 0 16" stroke="#1a6a94" strokeWidth="2.2" fill="none" />
      <circle cx="112" cy="42" r="3.4" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="120" cy="34" r="2.2" fill="none" stroke="#fff" strokeWidth="2" />
    </g>
  ),
  oldmaid: (
    <g>
      <Card x={64} y={62} r={-9}><rect x="-9" y="-13" width="18" height="26" rx="3" fill="#B45CF0" opacity=".3" /><text x="0" y="5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#8B3BD6">?</text></Card>
      <Card x={96} y={62} r={9}><text x="0" y="7" textAnchor="middle" fontSize="18" fontWeight="900" fill="#232A4A">Q</text><Suit d={SPADE} y={-9} s={0.62} /></Card>
    </g>
  ),
  bluff: (
    <g>
      <Card x={64} y={62} r={-9}><rect x="-8" y="-12" width="16" height="24" rx="2.5" fill="none" stroke="#B9C2E0" strokeWidth="2" /><path d="M-8 -12 L8 12 M8 -12 L-8 12" stroke="#B9C2E0" strokeWidth="2" /></Card>
      <Card x={96} y={62} r={9}><text x="0" y="8" textAnchor="middle" fontSize="20" fontWeight="900" fill="#F44E4E">?</text></Card>
    </g>
  ),
  sevens: (
    <g>
      <Card x={56} y={62} r={-12}><text x="0" y="6" textAnchor="middle" fontSize="15" fontWeight="900" fill="#232A4A">6</text><Suit d={SPADE} y={-9} s={0.55} /></Card>
      <Card x={80} y={61} r={0}><text x="0" y="7" textAnchor="middle" fontSize="17" fontWeight="900" fill="#F44E4E">7</text><Suit d={HEART} y={-9} s={0.6} c="#F44E4E" /></Card>
      <Card x={104} y={62} r={12}><text x="0" y="6" textAnchor="middle" fontSize="15" fontWeight="900" fill="#232A4A">8</text><Suit d={CLUB} y={-9} s={0.55} /></Card>
    </g>
  ),
  war: (
    <g>
      <Card x={62} y={60} r={-11}><text x="0" y="7" textAnchor="middle" fontSize="16" fontWeight="900" fill="#232A4A">A</text><Suit d={SPADE} y={-9} s={0.6} /></Card>
      <Card x={98} y={60} r={11}><text x="0" y="7" textAnchor="middle" fontSize="16" fontWeight="900" fill="#F44E4E">K</text><Suit d={HEART} y={-9} s={0.6} c="#F44E4E" /></Card>
      <Star x={80} y={88} s={0.8} />
    </g>
  ),
  donkey: (
    <g>
      {[46, 70, 94, 118].map((x, i) => <circle key={x} cx={x} cy={i === 3 ? 44 : 66} r="11" fill={i === 3 ? '#FFC53D' : '#FFF3D6'} stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1.4" />)}
      <text x="118" y="49" textAnchor="middle" fontSize="12" fontWeight="900" fill="#7A4A20">!</text>
    </g>
  ),
  rummy: (
    <g>
      <Card x={54} y={62} r={-10}><text x="0" y="6" textAnchor="middle" fontSize="14" fontWeight="900" fill="#F44E4E">5</text><Suit d={HEART} y={-9} s={0.55} c="#F44E4E" /></Card>
      <Card x={80} y={61} r={0}><text x="0" y="6" textAnchor="middle" fontSize="14" fontWeight="900" fill="#F44E4E">6</text><Suit d={HEART} y={-9} s={0.55} c="#F44E4E" /></Card>
      <Card x={106} y={62} r={10}><text x="0" y="6" textAnchor="middle" fontSize="14" fontWeight="900" fill="#F44E4E">7</text><Suit d={HEART} y={-9} s={0.55} c="#F44E4E" /></Card>
    </g>
  ),
  blackjack: (
    <g>
      <Card x={66} y={60} r={-9}><text x="0" y="7" textAnchor="middle" fontSize="17" fontWeight="900" fill="#232A4A">A</text><Suit d={SPADE} y={-10} s={0.6} /></Card>
      <Card x={94} y={60} r={9}><text x="0" y="7" textAnchor="middle" fontSize="17" fontWeight="900" fill="#232A4A">K</text><Suit d={SPADE} y={-10} s={0.6} /></Card>
      <text x="126" y="90" fontSize="15" fontWeight="900" fill="#FFC53D">21</text>
    </g>
  ),
  teenpatti: (
    <g>
      <Card x={56} y={60} r={-13} w={24} h={34}><rect x="-8" y="-12" width="16" height="24" rx="3" fill="#F09A12" opacity=".35" /></Card>
      <Card x={80} y={57} r={0} w={24} h={34}><rect x="-8" y="-12" width="16" height="24" rx="3" fill="#F09A12" opacity=".35" /></Card>
      <Card x={104} y={60} r={13} w={24} h={34}><rect x="-8" y="-12" width="16" height="24" rx="3" fill="#F09A12" opacity=".35" /></Card>
      <Chip x={80} y={88} r={8} c="#F44E4E" />
    </g>
  ),
  solitaire: (
    <g>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={44 + i * 17} y={34 + i * 5} width="24" height="34" rx="4" fill="#fff" stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1.4" />)}
      <text x="56" y="57" fontSize="13" fontWeight="900" fill="#232A4A" textAnchor="middle">K</text>
      <Suit d={SPADE} x={120} y={76} s={1.15} />
    </g>
  ),
  gin: (
    <g>
      <Card x={56} y={62} r={-11}><text x="0" y="6" textAnchor="middle" fontSize="14" fontWeight="900" fill="#232A4A">3</text><Suit d={SPADE} y={-9} s={0.55} /></Card>
      <Card x={80} y={61} r={0}><text x="0" y="6" textAnchor="middle" fontSize="14" fontWeight="900" fill="#232A4A">4</text><Suit d={SPADE} y={-9} s={0.55} /></Card>
      <Card x={104} y={62} r={11}><text x="0" y="6" textAnchor="middle" fontSize="14" fontWeight="900" fill="#232A4A">5</text><Suit d={SPADE} y={-9} s={0.55} /></Card>
    </g>
  ),
  poker: (
    <g>
      {[0, 1, 2].map((i) => <ellipse key={i} cx="62" cy={72 - i * 8} rx="13" ry="6" fill={['#F44E4E', '#fff', '#2EA8E6'][i]} stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1.2" />)}
      {[0, 1].map((i) => <ellipse key={i} cx="96" cy={76 - i * 8} rx="13" ry="6" fill={['#FFC53D', '#3ECF6A'][i]} stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1.2" />)}
      <Card x={116} y={48} r={12} w={22} h={30}><text x="0" y="5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#232A4A">A</text></Card>
    </g>
  ),
  watersort: (
    <g>
      {[54, 82, 110].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 8} 36 v34 a8 8 0 0 0 16 0 v-34`} fill="#ffffff38" stroke="#fff" strokeWidth="2.2" />
          <rect x={x - 6} y={58 - i * 7} width="12" height={18 + i * 7} rx="3" fill={['#FFC53D', '#FF6FA5', '#2EA8E6'][i]} />
        </g>
      ))}
      <rect x="48" y="40" width="12" height="9" rx="2" fill="#3ECF6A" transform="rotate(-24 54 44)" />
    </g>
  ),
  nutsbolts: (
    <g>
      {[52, 80, 108].map((x, i) => (
        <g key={x}>
          <rect x={x - 2.2} y="30" width="4.4" height="52" rx="2.2" fill="#B9C2E0" />
          <rect x={x - 12} y="66" width="24" height="11" rx="3" fill={['#FFC53D', '#2EA8E6', '#FF6FA5'][i]} stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.2" />
          {i < 2 && <rect x={x - 12} y="53" width="24" height="11" rx="3" fill={['#FF6FA5', '#FFC53D'][i]} stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.2" />}
        </g>
      ))}
    </g>
  ),
  blockfill: (
    <g>
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={46 + (i % 4) * 18} y={32 + Math.floor(i / 4) * 15} width="16" height="13" rx="3" fill="#ffffff2e" />)}
      <polyline points="54,38 54,86 72,86 72,38 90,38 90,86 108,86" stroke="#FFC53D" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="54" cy="38" r="5" fill="#FFC53D" />
    </g>
  ),
  colorconnect: (
    <g>
      <polyline points="42,42 68,42 68,62" stroke="#2EA8E6" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="42,84 96,84 96,62 118,62" stroke="#FFC53D" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="94,36 118,36 118,48" stroke="#FF6FA5" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="42" cy="42" r="6.4" fill="#2EA8E6" /><circle cx="68" cy="62" r="6.4" fill="#2EA8E6" />
      <circle cx="42" cy="84" r="6.4" fill="#FFC53D" /><circle cx="118" cy="62" r="6.4" fill="#FFC53D" />
      <circle cx="94" cy="36" r="6.4" fill="#FF6FA5" /><circle cx="118" cy="48" r="6.4" fill="#FF6FA5" />
    </g>
  ),
  crosssums: (
    <g>
      {[3, 7, 2, 5, 9, 4, 8, 1, 6].map((v, i) => <text key={i} x={52 + (i % 3) * 24} y={48 + Math.floor(i / 3) * 20} fontSize="15" fontWeight="900" fill="#fff" opacity={(i + Math.floor(i / 3)) % 2 ? 0.42 : 1}>{v}</text>)}
      <line x1="66" y1="56" x2="86" y2="72" stroke="#FFC53D" strokeWidth="3" strokeLinecap="round" />
      <text x="126" y="48" fontSize="13" fontWeight="900" fill="#FFC53D">12</text>
      <text x="126" y="68" fontSize="13" fontWeight="900" fill="#FFC53D">14</text>
      <text x="126" y="88" fontSize="13" fontWeight="900" fill="#FFC53D">9</text>
    </g>
  ),
  matchnums: (
    <g>
      {[[0, 0, 3, '#fff'], [1, 0, 7, '#fff'], [2, 0, 5, '#FFC53D'], [0, 1, 4, '#fff'], [1, 1, 6, '#FFC53D'], [2, 1, 1, '#fff'], [0, 2, 9, '#fff'], [1, 2, 9, '#fff'], [2, 2, 2, '#fff']].map(([c, r, v, col], i) => (
        <g key={i}><rect x={44 + c * 24} y={34 + r * 19} width="22" height="17" rx="4" fill="#ffffff22" /><text x={55 + c * 24} y={47 + r * 19} textAnchor="middle" fontSize="12" fontWeight="900" fill={col}>{v}</text></g>
      ))}
    </g>
  ),
  pointers: (
    <g>
      {[[0, 0, 0], [1, 0, 1], [2, 0, 2], [0, 1, 3], [1, 1, 0], [2, 1, 1]].map(([c, r, d], i) => (
        <g key={i} transform={`translate(${54 + c * 27} ${50 + r * 27}) rotate(${d * 90})`}>
          <path d="M0 10 V-10 M-7 -2 L0 -10 L7 -2" stroke={i === 4 ? '#232A4A' : '#fff'} strokeWidth="4.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </g>
  ),
  petdoku: (
    <g>
      <rect x="42" y="30" width="76" height="62" rx="8" fill="#ffffff30" stroke="#ffffff88" strokeWidth="2" />
      <line x1="80" y1="32" x2="80" y2="90" stroke="#ffffff88" strokeWidth="2" /><line x1="44" y1="61" x2="116" y2="61" stroke="#ffffff88" strokeWidth="2" />
      <g><circle cx="61" cy="47" r="8" fill="#fff" /><circle cx="55.5" cy="38.5" r="3.4" fill="#fff" /><circle cx="66.5" cy="38.5" r="3.4" fill="#fff" /><circle cx="58.5" cy="45.5" r="1.4" fill="#232A4A" /><circle cx="63.5" cy="45.5" r="1.4" fill="#232A4A" /></g>
      <g><circle cx="99" cy="76" r="8" fill="#232A4A" /><circle cx="93.5" cy="67.5" r="3.4" fill="#232A4A" /><circle cx="104.5" cy="67.5" r="3.4" fill="#232A4A" /><circle cx="96.5" cy="74.5" r="1.4" fill="#fff" /><circle cx="101.5" cy="74.5" r="1.4" fill="#fff" /></g>
    </g>
  ),
  mazepaint: (
    <g>
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={48 + (i % 4) * 17} y={30 + Math.floor(i / 4) * 16} width="15" height="14" rx="3" fill="#ffffff2e" />)}
      {[0, 1, 2, 3].map((c) => <rect key={c} x={48 + c * 17} y={78} width="15" height="14" rx="3" fill="#fff" />)}
      <rect x={99} y={62} width="15" height="14" rx="3" fill="#fff" /><rect x={99} y={46} width="15" height="14" rx="3" fill="#fff" />
      <Ball x={106.5} y={53} r={6} c="#FFC53D" />
    </g>
  ),
  wordfinder: (
    <g>
      {'SKYAN'.split('').map((ch, i) => <text key={i} x={46 + i * 16} y={48} fontSize="14" fontWeight="900" fill="#ffffff88">{ch}</text>)}
      {'FIND'.split('').map((ch, i) => <text key={i} x={46 + i * 16} y={68} fontSize="14" fontWeight="900" fill="#fff">{ch}</text>)}
      {'RGTLE'.split('').map((ch, i) => <text key={i} x={46 + i * 16} y={88} fontSize="14" fontWeight="900" fill="#ffffff88">{ch}</text>)}
      <rect x="41" y="53" width="70" height="19" rx="9.5" fill="none" stroke="#FFC53D" strokeWidth="3" />
    </g>
  ),
  escape: (
    <g>
      <rect x="36" y="32" width="88" height="60" rx="8" fill="#0000001f" />
      <rect x="42" y="56" width="38" height="15" rx="5" fill="#F44E4E" stroke="#fff" strokeWidth="2" />
      <rect x="86" y="38" width="14" height="34" rx="5" fill="#FFC53D" stroke="#fff" strokeWidth="2" />
      <rect x="44" y="76" width="34" height="12" rx="5" fill="#2EA8E6" stroke="#fff" strokeWidth="2" />
      <rect x="106" y="54" width="13" height="34" rx="5" fill="#B45CF0" stroke="#fff" strokeWidth="2" />
      <path d="M124 63 h14 M132 57 l6 6 l-6 6" stroke="#232A4A" strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  tapmatch: (
    <g>
      <g transform="rotate(-8 58 60)"><rect x="42" y="42" width="30" height="38" rx="7" fill="#fff" /><circle cx="57" cy="61" r="9" fill="#F44E4E" /><path d="M57 52 q4 -5 8 -2" stroke="#1FA84C" strokeWidth="2.4" fill="none" /></g>
      <g transform="rotate(8 104 60)"><rect x="89" y="42" width="30" height="38" rx="7" fill="#fff" /><circle cx="104" cy="61" r="9" fill="#F44E4E" /><path d="M104 52 q4 -5 8 -2" stroke="#1FA84C" strokeWidth="2.4" fill="none" /></g>
      <polyline points="57,36 57,30 104,30 104,36" stroke="#FFC53D" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  ),
  colorblocks: (
    <g>
      {[['#F44E4E', 0, 2], ['#F44E4E', 1, 2], ['#3ECF6A', 2, 2], ['#3ECF6A', 2, 1], ['#2EA8E6', 0, 1], ['#2EA8E6', 0, 0], ['#FFC53D', 1, 1], ['#FFC53D', 1, 0], ['#B45CF0', 2, 0]].map(([c, x, y], i) => (
        <rect key={i} x={50 + x * 21} y={32 + y * 19} width="19" height="17" rx="4" fill={c} />
      ))}
      <rect x="116" y="70" width="19" height="17" rx="4" fill="#3ECF6A" /><rect x="116" y="51" width="19" height="17" rx="4" fill="#2EA8E6" />
    </g>
  ),
  woodenblocks: (
    <g transform="rotate(-2 80 62)">
      <rect x="34" y="30" width="92" height="64" rx="8" fill="#00000026" />
      {[[0, 0], [1, 0], [0, 1], [3, 3], [4, 3], [4, 2], [4, 4]].map(([c, r], i) => <rect key={i} x={41 + c * 16} y={36 + r * 13} width="14" height="11" rx="2.5" fill="#E7C08A" />)}
      {[[2, 4], [3, 4]].map(([c, r], i) => <rect key={'b' + i} x={41 + c * 16} y={36 + r * 13} width="14" height="11" rx="2.5" fill="#FFC53D" />)}
    </g>
  ),
  numbermerge: (
    <g>
      {[0, 1, 2].map((c) => <rect key={c} x={42 + c * 32} y="32" width="26" height="62" rx="6" fill="#ffffff22" />)}
      {[[0, '#2EA8E6', '4', 70], [0, '#3ECF6A', '2', 48], [1, '#FFC53D', '8', 68], [2, '#F44E4E', '32', 66], [2, '#3ECF6A', '2', 44]].map(([c, col, v, y], i) => (
        <g key={i}><rect x={44 + c * 32} y={y} width="22" height="20" rx="4" fill={col} /><text x={55 + c * 32} y={y + 14} textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#fff">{v}</text></g>
      ))}
    </g>
  ),
  numberconnect: (
    <g>
      {[[0, 0, 4], [1, 0, 4], [2, 0, 2], [0, 1, 8], [1, 1, 4], [2, 1, 4], [0, 2, 2], [1, 2, 8], [2, 2, 2]].map(([c, r, v], i) => (
        <g key={i}><rect x={44 + c * 26} y={30 + r * 22} width="24" height="20" rx="5" fill="#ffffff28" /><text x={56 + c * 26} y={45 + r * 22} textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff">{v}</text></g>
      ))}
      <polyline points="56,40 82,40 82,62 108,62" stroke="#FFC53D" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  tower: (
    <g>
      {[[46, 80, 68, '#7C5CFC'], [52, 67, 58, '#2EA8E6'], [44, 54, 62, '#FF6FA5'], [56, 41, 48, '#FFC53D']].map(([x, y, w, c], i) => (
        <rect key={i} x={x} y={y} width={w} height="12" rx="3" fill={c} stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.2" />
      ))}
      <rect x="60" y="28" width="34" height="11" rx="3" fill="#ffffff55" stroke="#fff" strokeWidth="1.6" strokeDasharray="4 3" />
    </g>
  ),
  yatzy: (
    <g>
      <Die x={56} y={56} r={-10} n={5} /><Die x={90} y={48} r={12} n={3} /><Die x={70} y={80} r={-4} n={6} />
      <Die x={114} y={72} r={15} n={4} c="#232A4A" p="#FFC53D" />
    </g>
  ),
  dominoes: (
    <g>
      <g transform="rotate(-12 62 62)">
        <rect x="32" y="48" width="60" height="28" rx="6" fill="#fff" stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1.4" />
        <line x1="62" y1="50" x2="62" y2="74" stroke="#B9C2E0" strokeWidth="2.4" />
        <circle cx="42" cy="57" r="3" fill="#232A4A" /><circle cx="52" cy="67" r="3" fill="#232A4A" />
        <circle cx="72" cy="57" r="3" fill="#232A4A" /><circle cx="82" cy="57" r="3" fill="#232A4A" /><circle cx="72" cy="67" r="3" fill="#232A4A" /><circle cx="82" cy="67" r="3" fill="#232A4A" /><circle cx="77" cy="62" r="3" fill="#232A4A" />
      </g>
      <g transform="rotate(10 116 70)">
        <rect x="90" y="56" width="52" height="26" rx="6" fill="#fff" stroke="#1a1f3d" strokeOpacity=".2" strokeWidth="1.4" />
        <line x1="116" y1="58" x2="116" y2="80" stroke="#B9C2E0" strokeWidth="2.4" />
        <circle cx="103" cy="69" r="3" fill="#232A4A" /><circle cx="129" cy="64" r="3" fill="#232A4A" /><circle cx="129" cy="74" r="3" fill="#232A4A" />
      </g>
    </g>
  ),
  guesswho: (
    <g>
      {[[50, 44], [80, 44], [110, 44], [50, 78], [80, 78], [110, 78]].map(([x, y], i) => (
        <g key={i} opacity={i === 4 ? 1 : 0.5}>
          <circle cx={x} cy={y} r="13" fill={['#F3C9A5', '#D9A07A', '#A8704A'][i % 3]} stroke="#fff" strokeWidth="2" />
          <circle cx={x - 4.5} cy={y - 2} r="1.7" fill="#232A4A" /><circle cx={x + 4.5} cy={y - 2} r="1.7" fill="#232A4A" />
          <path d={`M${x - 4.5} ${y + 4.5} q4.5 3.6 9 0`} stroke="#7A3B2E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="80" cy="78" r="17.5" fill="none" stroke="#FFC53D" strokeWidth="3" />
    </g>
  ),
  darts: (
    <g>
      <circle cx="72" cy="62" r="34" fill="#232A4A" />
      <circle cx="72" cy="62" r="34" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="10.7 10.7" opacity=".8" />
      <circle cx="72" cy="62" r="22" fill="none" stroke="#F44E4E" strokeWidth="6" strokeDasharray="11.5 11.5" />
      <circle cx="72" cy="62" r="9" fill="#3ECF6A" /><circle cx="72" cy="62" r="3.6" fill="#F44E4E" />
      <path d="M72 62 L122 24 M115 20 l13 -3 l-3 13" stroke="#fff" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  archery: (
    <g>
      <circle cx="100" cy="60" r="30" fill="#FFF3D6" stroke="#1a1f3d" strokeOpacity=".15" strokeWidth="1.4" />
      <circle cx="100" cy="60" r="21" fill="#F44E4E" /><circle cx="100" cy="60" r="13" fill="#FFF3D6" /><circle cx="100" cy="60" r="6" fill="#FFC53D" />
      <path d="M30 60 H96 M30 60 l9 -6 M30 60 l9 6 M88 53 l9 7 l-9 7" stroke="#7A4A20" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  fruitmerge: (
    <g>
      <path d="M46 32 V90 H114 V32" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <circle cx="66" cy="78" r="11" fill="#FF8A5C" stroke="#1a1f3d" strokeOpacity=".16" strokeWidth="1.2" />
      <circle cx="92" cy="73" r="15" fill="#1FA84C" stroke="#1a1f3d" strokeOpacity=".16" strokeWidth="1.2" />
      <circle cx="79" cy="52" r="8" fill="#FF6FA5" stroke="#1a1f3d" strokeOpacity=".16" strokeWidth="1.2" />
      <path d="M88 66 q5 -4 9 0" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </g>
  ),
  ballrun: (
    <g>
      <path d="M52 96 L68 32 M108 96 L92 32 M80 96 V32" stroke="#ffffff66" strokeWidth="2.6" fill="none" />
      <rect x="56" y="42" width="22" height="12" rx="3" fill="#F44E4E" stroke="#fff" strokeWidth="1.8" />
      <circle cx="98" cy="56" r="4" fill="#FFC53D" />
      <Ball x={80} y={80} r={12} c="#B45CF0" />
    </g>
  ),
  spider: (
    <g>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={42 + i * 16} y={32} width="26" height="38" rx="5" fill="#fff" stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.4" />)}
      <text x="55" y="56" fontSize="15" fontWeight="900" fill="#232A4A" textAnchor="middle">K</text>
      <circle cx="110" cy="80" r="6.5" fill="#232A4A" />
      <path d="M110 80 L96 70 M110 80 L94 82 M110 80 L98 92 M110 80 L124 70 M110 80 L126 82 M110 80 L122 92" stroke="#232A4A" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  ),
  spiderette: (
    <g>
      {[0, 1, 2].map((i) => <rect key={i} x={40 + i * 20} y={30 + i * 8} width="30" height="42" rx="5" fill="#fff" stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.4" />)}
      <text x="55" y="60" fontSize="15" fontWeight="900" fill="#232A4A" textAnchor="middle">A</text>
      <circle cx="118" cy="76" r="6" fill="#232A4A" />
      <path d="M118 76 L105 67 M118 76 L103 78 M118 76 L107 88 M118 76 L131 67 M118 76 L133 78 M118 76 L129 88" stroke="#232A4A" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  ),
  freecell: (
    <g>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={30 + i * 21} y="30" width="17" height="22" rx="4" fill="none" stroke="#fff" strokeWidth="2.2" strokeDasharray={i < 2 ? '3.4 3.4' : ''} />)}
      <rect x="116" y="30" width="17" height="22" rx="4" fill="#ffffff38" stroke="#fff" strokeWidth="2" />
      {[0, 1, 2].map((i) => <rect key={i} x={48 + i * 20} y={58 + i * 6} width="28" height="28" rx="5" fill="#fff" stroke="#1a1f3d" strokeOpacity=".18" strokeWidth="1.4" />)}
      <text x="62" y="78" fontSize="13" fontWeight="900" fill="#232A4A" textAnchor="middle">K</text>
      <Suit d={HEART} x={122} y={86} s={0.9} c="#F44E4E" />
    </g>
  ),
}

// ---------- fallback (any future game without bespoke art) ----------
const FALLBACK = (
  <g>
    <path d="M52 52 h56 a9 9 0 0 1 9 9 v11 a11 11 0 0 1 -20 6.5 L90 70 h-20 l-7 8.5 A11 11 0 0 1 43 72 v-11 a9 9 0 0 1 9-9 Z" fill="#fff" />
    <line x1="60" y1="60" x2="72" y2="60" stroke="#232A4A" strokeWidth="3" strokeLinecap="round" />
    <line x1="66" y1="54" x2="66" y2="66" stroke="#232A4A" strokeWidth="3" strokeLinecap="round" />
    <circle cx="99" cy="57" r="3.4" fill="#F44E4E" /><circle cx="107" cy="64" r="3.4" fill="#3ECF6A" />
  </g>
)

// ---------- title lettering ----------
const wrapTitle = (t) => {
  const words = t.split(' ')
  const lines = ['']
  for (const w of words) {
    const cur = lines[lines.length - 1]
    if (cur && (cur + ' ' + w).length > 12) lines.push(w)
    else lines[lines.length - 1] = cur ? cur + ' ' + w : w
  }
  return lines
}
const Title = ({ id, ink, accent }) => {
  const t = TITLES[id]
  if (!t) return null
  const lines = wrapTitle(t)
  const two = lines.length > 1
  const fs = two ? 10.5 : 12
  return (
    <g fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" fontWeight="900" letterSpacing=".6">
      {lines.map((ln, i) => (
        <text key={i} x="11" y={two ? 15 + i * 14 : 19} fontSize={fs} fill={ink}>{ln}</text>
      ))}
      <rect x="11" y={two ? 18.5 : 23} width={Math.min(34, lines[0].length * fs * 0.62)} height="3.6" rx="1.8" fill={accent} />
    </g>
  )
}

const ACCENT_DARK = '#FFE14D'
export const artColors = (id) => BGS[id] || P.violet
export function GameArt({ id, className = '', fit = 'slice', titled = true }) {
  const bg = BGS[id] || P.violet
  const light = LIGHT.has(PALKEY[bg[0]])
  const ink = light ? DARK : '#FFFFFF'
  const accent = light ? DARK : ACCENT_DARK
  const gid = 'art-' + id
  return (
    <svg className={'gart ' + className} viewBox="0 0 160 100" role="img" aria-hidden="true" preserveAspectRatio={fit === 'meet' ? 'xMidYMid meet' : 'xMidYMid slice'}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bg[0]} />
          <stop offset="1" stopColor={bg[1]} />
        </linearGradient>
      </defs>
      <rect width="160" height="100" fill={`url(#${gid})`} />
      <circle cx="140" cy="10" r="26" fill="#ffffff" opacity="0.08" />
      <circle cx="12" cy="94" r="20" fill="#ffffff" opacity="0.06" />
      {MOTIFS[id] || FALLBACK}
      {titled && <Title id={id} ink={ink} accent={accent} />}
    </svg>
  )
}

export function Logo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Campus Arcade logo">
      <defs>
        <linearGradient id="calogo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8B5CF6" />
          <stop offset="0.55" stopColor="#A855F7" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#calogo)" />
      <path d="M13 20 h22 a7 7 0 0 1 7 7 v5 a6 6 0 0 1 -11 3.4 L28 32 h-8 l-3 3.4 A6 6 0 0 1 6 32 v-5 a7 7 0 0 1 7-7 Z" fill="#0b1020" opacity=".88" />
      <line x1="14" y1="26" x2="20" y2="26" stroke="#22D3EE" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="17" y1="23" x2="17" y2="29" stroke="#22D3EE" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="31" cy="24.6" r="2" fill="#FACC15" />
      <circle cx="35.4" cy="28" r="2" fill="#F472B6" />
    </svg>
  )
}
