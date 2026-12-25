import { cardGames } from './catalogcards.js'
import { newGames } from './catalognew.js'
// Light list of every game (no game code here). Game code loads only when you open a game.
const L = {
  uno: () => import('./games/uno.jsx').then((m) => m.uno),
  housie: () => import('./games/housie.jsx').then((m) => m.housie),
  quiz: () => import('./games/quiz.jsx').then((m) => m.quiz),
  imposter: () => import('./games/imposter.jsx').then((m) => m.imposter),
  mafia: () => import('./games/mafia.jsx').then((m) => m.mafia),
  mostlikely: () => import('./games/mostlikely.jsx').then((m) => m.mostlikely),
  tictactoe: () => import('./games/twoplayer.jsx').then((m) => m.tictactoe),
  connect4: () => import('./games/twoplayer.jsx').then((m) => m.connect4),
  rps: () => import('./games/twoplayer.jsx').then((m) => m.rps),
  g2048: () => import('./games/solo.jsx').then((m) => m.soloGames.find((g) => g.id === 'g2048')),
  memory: () => import('./games/solo.jsx').then((m) => m.soloGames.find((g) => g.id === 'memory')),
  mines: () => import('./games/solo.jsx').then((m) => m.soloGames.find((g) => g.id === 'mines')),
  snake: () => import('./games/solo.jsx').then((m) => m.soloGames.find((g) => g.id === 'snake')),
}
const P = (file, names) => names.forEach((n) => (L[n] = () => import(`./games/${file}.jsx`).then((m) => m[n])))
P('puzzles', ['sudoku', 'wordguess', 'hangman', 'slide', 'mastermind', 'simon', 'reaction', 'numguess'])
P('arcade', ['flap', 'blockdrop', 'brick', 'whack', 'pong'])
P('chessgame', ['chessai', 'chess'])
P('checkersgame', ['checkersai', 'checkers'])
P('board2', ['reversi', 'dots', 'mancala', 'battleship'])
P('boards', ['ludo', 'snakes'])
P('party2', ['draw', 'truthdare', 'neverhave', 'twotruths', 'charades', 'emojiquiz', 'npat'])

const g = (id, emoji, name, min, max, blurb, how, extra = {}) => ({ id, emoji, name, min, max, blurb, how, load: L[id], ...extra })
const S = { solo: true }

export const catalog = [
  // ---- up to 10 players (room) ----
  g('uno', '🃏', 'Uno', 2, 10, 'Match colors and numbers, dump your hand first. Standard or No Mercy mode.', {
    goal: 'Be the first player to get rid of all your cards.',
    steps: ['Everyone starts with 7 cards. The top card of the pile shows the color and number to match.', 'On your turn, tap a card with the same color or the same number/symbol as the top card, or tap a Wild card and pick a color.', 'No playable card? Draw one. If it fits you can play it, otherwise your turn passes.', 'Skip jumps the next player, Reverse flips the direction, +2 makes the next player draw 2 and lose their turn, Wild +4 also lets you pick the color and makes the next player draw 4.'],
    tips: ['Save Wild cards for when you are stuck.', 'Change the color to one you hold a lot of.'],
  }, {
    modes: { standard: { name: 'Standard', desc: 'Classic rules.' }, nomercy: { name: 'No Mercy', desc: 'Stacking draws, brutal cards, 25-card knockout.' } },
    modeHow: { nomercy: 'Draw cards stack: if you are hit with +2/+4/+6/+10 you can pass it on with a draw card of equal or higher value, and the total grows until someone takes it. If you cannot play, you keep drawing until you get a card you can play. A 7 swaps hands with a player you choose, a 0 passes everyone\'s hand along. Discard All dumps all your cards of one color, Skip Everyone gives you another turn, Color Roulette makes the next player draw until they hit a color. At 25 or more cards you are knocked out.' },
  }),
  g('housie', '🎱', 'Housie / Bingo', 2, 10, 'Classic number-calling bingo (Tambola). Host calls numbers, you cross them off.', {
    goal: 'Cross off numbers as they are called and claim prizes first.',
    steps: ['Each player gets a ticket with 15 numbers.', 'The host taps Draw (or turns on Auto) to call a number from 1 to 90.', 'If the number is on your ticket, tap it to cross it off.', 'Claim a prize the moment you have it: Early Five (any 5 numbers), Top Line, Middle Line, Bottom Line or Full House.'],
    tips: ['Watch the called numbers list so you do not miss one.', 'A wrong claim is shown to everyone, so check before you press.'],
  }),
  g('quiz', '🧠', 'Quiz Blitz', 2, 10, '10 quick questions. Be right and be fast to score more. (Trivia battle)', {
    goal: 'Score the most points over 10 questions.',
    steps: ['Everyone sees the same question and four options.', 'Tap your answer as fast as you can.', 'A correct answer gives 100 points, and the first three correct players get a speed bonus.', 'When everyone has answered, or the host taps Reveal, the right answer is shown.'],
    tips: ['Wrong answers do not lose points, so guess if you are unsure.'],
  }),
  g('imposter', '🕵️', 'Odd One Out (Spy)', 3, 10, 'Everyone gets a secret word except one. Find the imposter by talking.', {
    goal: 'Crew: find the imposter. Imposter: blend in without being caught.',
    steps: ['Everyone sees the same secret word, except one player who only sees the category.', 'Take turns saying one word or short sentence about the secret word, out loud, without giving it away.', 'After the talking, everybody votes for who they think the imposter is.', 'Catch the imposter and the crew scores 1. If the imposter escapes, they score 2.'],
    tips: ['Imposter: listen first, then say something vague that fits.', 'Crew: be specific enough for friends, vague enough for the imposter.'],
  }),
  g('mafia', '🌙', 'Night Village (Mafia)', 4, 10, 'Hidden roles. Villagers hunt the mafia, the mafia hunts villagers.', {
    goal: 'Village: vote out all the mafia. Mafia: end up equal in number to everyone else.',
    steps: ['Everyone gets a secret role on their phone.', 'At night everybody taps something, so nobody can tell who has a role. The mafia choose a victim, the doctor protects someone, the detective checks someone.', 'In the morning the phones tell you what happened. Discuss out loud who is suspicious.', 'Everyone votes one person out. Repeat until one side wins.'],
    tips: ['Tap something during the night even if you have no role, so you look the same as everyone.'],
  }),
  g('mostlikely', '🙋', 'Most Likely To', 3, 10, 'Vote who in the group fits each funny prompt.', {
    goal: 'Just have fun. Win the most prompts if you want bragging rights.',
    steps: ['A prompt like "Who is most likely to ..." appears.', 'Everyone secretly votes for the person it fits best (you can vote for yourself).', 'Votes are revealed together. 8 prompts per game.'],
  }),
  g('draw', '🎨', 'Draw & Guess', 3, 10, 'One person draws a secret word, everyone else guesses it.', {
    goal: 'Guess the drawing before the others do. The drawer scores when people guess it.',
    steps: ['Each round one player is the drawer and sees a secret word on their phone.', 'The drawer draws it on the canvas with a finger. No letters or numbers!', 'Everyone else types guesses. The first correct guess scores more, and the drawer gets points for every correct guesser.', 'Everyone draws once. The highest score wins.'],
    tips: ['Draw big, simple shapes first.', 'Guesses are not case sensitive.'],
  }),
  g('truthdare', '🔥', 'Truth or Dare', 2, 10, 'The phone picks who is in the hot seat and gives a question or a dare.', {
    goal: 'Have fun and do not chicken out.',
    steps: ['The phone picks a player. They choose Truth or Dare.', 'A question or dare appears on everyone\'s screen. Answer it or do it out loud, in person.', 'Tap Done (or Skip) and the next player is picked.'],
    tips: ['Dares are kept mild and safe for a classroom. Skip anything that makes someone uncomfortable.'],
  }),
  g('neverhave', '🙈', 'Never Have I Ever', 2, 10, 'Tap if you have done it. See who has done the most.', {
    goal: 'Admit what you have done, find out what your friends did.',
    steps: ['A "Never have I ever..." statement appears.', 'If you HAVE done it, tap "I have". If not, tap "Never".', 'When everybody has answered, the host reveals who has done it. The counter shows how many "I have" each player collected.'],
  }),
  g('twotruths', '🤥', 'Two Truths and a Lie', 3, 10, 'Write two truths and one lie. Friends vote on the lie.', {
    goal: 'Fool your friends with your lie, and spot theirs.',
    steps: ['Each round one player is in the spotlight. They type three statements about themselves and mark which one is the lie.', 'The statements appear in a random order for everyone else, who vote for the one they think is the lie.', 'Everyone who finds the lie scores 1. The spotlight player scores 1 for every person they fooled.', 'Every player gets a turn in the spotlight.'],
  }),
  g('charades', '🎭', 'Charades & Password', 3, 10, 'Act it out silently, or give one-word clues.', {
    goal: 'Get your team to say the word as fast as possible.',
    steps: ['One player is the actor and sees a secret word on their phone. Everyone else only sees who is acting.', 'Charades mode: act it out with no words and no sound. Password mode: say only one-word clues out loud, never the word itself.', 'When someone guesses it, the actor taps "Got it" and picks who guessed. Both score a point. Tap "Skip" if you are stuck.', 'Each player is the actor twice. Most points wins.'],
    tips: ['Say the clue words out loud; the phones only hold the secret word and the score.'],
  }, { modes: { charades: { name: 'Charades', desc: 'Act it out, no talking.' }, password: { name: 'Password', desc: 'One-word clues, spoken.' } } }),
  g('emojiquiz', '😎', 'Emoji Quiz', 2, 10, 'Guess the movie, song, food or place from emojis.', {
    goal: 'Decode the most emoji puzzles.',
    steps: ['Everyone sees the same row of emojis and four answer choices.', 'Tap the answer you think matches. Faster correct answers score more.', '10 puzzles per game.'],
    tips: ['This is the legal version of "Guess the Song / Movie": it uses emoji clues, no copyrighted music or clips.'],
  }),
  g('npat', '📝', 'Name, Place, Animal, Thing', 2, 10, 'A letter appears. Fill 4 categories before time runs out.', {
    goal: 'Score the most points by writing valid, unique answers that start with the letter.',
    steps: ['A letter appears. You have 60 seconds to write a Name, a Place, an Animal and a Thing starting with it.', 'When time is up (or everyone is done), all answers are revealed.', 'An answer that starts with the letter scores 10 if nobody else wrote the same, 5 if someone did. The host can strike out an answer that is not valid by tapping it.', '5 rounds per game.'],
  }),
  // ---- 2 players (room) ----
  g('tictactoe', '❌', 'Tic-Tac-Toe', 2, 2, 'The classic 3x3. Best of as many as you like.', {
    goal: 'Get three of your marks in a row.',
    steps: ['Take turns tapping an empty square to place your mark (X or O).', 'Three in a row, across, down or diagonal, wins.', 'The host can start a new game after one ends. The player who goes first swaps each game.'],
    tips: ['Take the middle square if you can.'],
  }),
  g('connect4', '🔴', 'Connect Four', 2, 2, 'Drop discs, connect four in any direction.', {
    goal: 'Line up four of your discs in a row.',
    steps: ['Take turns tapping a column to drop a disc into it.', 'Four discs in a row, horizontal, vertical or diagonal, wins.', 'If the board fills up with no winner, it is a draw.'],
    tips: ['Build in the middle columns, they give the most options.'],
  }),
  g('rps', '✊', 'Rock Paper Scissors', 2, 2, 'Best of 5, picks revealed together.', {
    goal: 'Be the first to win 3 rounds.',
    steps: ['Both players secretly pick rock, paper or scissors.', 'The picks are revealed together. Rock beats scissors, scissors beat paper, paper beats rock.', 'A tie replays the round. First to 3 round wins takes the match.'],
  }),
  g('chess', '♟️', 'Chess', 2, 2, 'Full chess for two phones, with check, castling, en passant and promotion.', {
    goal: 'Checkmate the other king: attack it so it cannot escape.',
    steps: ['White moves first. Tap one of your pieces, the squares it can go to light up, then tap a square to move.', 'Pieces: pawn (forward, captures diagonally), rook (straight), bishop (diagonal), queen (both), knight (L-shape, jumps), king (one step any way).', 'You cannot make a move that leaves your own king in check. Special moves: castling (tap king, then the square two steps toward a rook), en passant, and a pawn reaching the far end promotes (to a queen here).', 'Checkmate wins. If the player to move has no legal move and is not in check, it is a draw (stalemate).'],
    tips: ['Control the center, develop knights and bishops early, castle to protect your king.'],
  }),
  g('checkers', '⚪', 'Checkers', 2, 2, 'Classic draughts: jump and capture. Captures are compulsory.', {
    goal: 'Capture all of the other player\'s pieces or block them so they cannot move.',
    steps: ['Pieces move one square diagonally forward on the dark squares. Tap a piece, then a highlighted square.', 'To capture, jump over an enemy piece diagonally into the empty square behind it. You may keep jumping in the same turn.', 'If you can capture, you must (the board only lets you pick a capturing move).', 'A piece that reaches the far row becomes a king and can move and capture backward too.'],
  }),
  g('reversi', '⚫', 'Reversi (Othello)', 2, 2, 'Flank the other color to flip their discs.', {
    goal: 'Have the most discs of your color when the board is full or nobody can move.',
    steps: ['Take turns placing a disc on a highlighted square. A legal square traps a line of enemy discs between your new disc and another of your discs.', 'All trapped discs flip to your color.', 'If you have no legal move you pass automatically.', 'When neither player can move, the player with more discs wins.'],
    tips: ['Corners cannot be flipped, so grab them.'],
  }),
  g('dots', '🔲', 'Dots and Boxes', 2, 2, 'Draw lines, close boxes, take another turn.', {
    goal: 'Close more boxes than the other player.',
    steps: ['Take turns tapping a gap between two dots to draw a line.', 'Draw the fourth side of a box and it becomes yours. You then play again.', 'When all boxes are taken, the player with more boxes wins.'],
    tips: ['Avoid drawing the third side of a box, it hands it to your opponent.'],
  }),
  g('mancala', '🥜', 'Mancala', 2, 2, 'Sow seeds around the board and capture the most.', {
    goal: 'Collect more seeds in your store (big pit) than the other player.',
    steps: ['Each player owns the 6 pits on their side and the big store on their right.', 'On your turn tap one of your pits. The seeds are dropped one by one counter-clockwise, including your store but skipping the opponent\'s store.', 'If your last seed lands in your store, you play again.', 'If it lands in an empty pit on your side, you capture that seed plus everything in the opposite pit.', 'When one side is empty, the other player keeps their remaining seeds. Most seeds wins.'],
  }),
  g('battleship', '🚢', 'Battleship', 2, 2, 'Hide your fleet, sink the other one.', {
    goal: 'Sink all of the other player\'s ships first.',
    steps: ['Your fleet (5 ships) is placed randomly. Tap Shuffle to re-roll the layout, then tap Ready.', 'Take turns tapping a square on the enemy sea to fire. A hit is red, a miss is white.', 'A ship is sunk when all its squares are hit. The first fleet to go down loses.'],
    tips: ['After a hit, fire at the squares next to it.'],
  }),
  // ---- board games, 2 to 4 ----
  g('ludo', '🎲', 'Ludo', 2, 4, 'Race four tokens home. Roll a 6 to start. (Also covers Parcheesi-style play.)', {
    goal: 'Move all 4 of your tokens around the board and into the center home.',
    steps: ['Tap Roll on your turn. You need a 6 to bring a token out of the yard.', 'Tap a highlighted token to move it by the number rolled. A 6 gives you another roll.', 'Landing on an opponent token (outside a safe star square) sends it back to its yard.', 'You need the exact number to land in the home square. First player with all 4 tokens home wins.'],
  }),
  g('snakes', '🐍', 'Snakes and Ladders', 2, 4, 'Roll, climb ladders, slide down snakes. Race to 100.', {
    goal: 'Be the first to reach square 100.',
    steps: ['Tap Roll on your turn and your piece moves that many squares.', 'Land at the bottom of a ladder and you climb up. Land on a snake\'s head and you slide down.', 'You must roll the exact number to land on 100. Rolling too high means you stay where you are.'],
  }),
  // ---- 1 player / same phone ----
  g('g2048', '🔢', '2048', 1, 1, 'Swipe, merge, reach 2048.', {
    goal: 'Merge tiles until you make a 2048 tile.',
    steps: ['Swipe (or use arrow keys) to slide all tiles in one direction.', 'When two tiles with the same number touch, they merge into one with double the value.', 'A new tile appears after every move. The game ends when the board is full and nothing can merge.'],
    tips: ['Keep your biggest tile in a corner.'],
  }, S),
  g('memory', '🧩', 'Memory Match', 1, 1, 'Flip cards, find all the pairs.', {
    goal: 'Find all the matching pairs in as few moves as you can.',
    steps: ['Tap a card to flip it, then tap a second card.', 'If they match they stay face up. If not, they flip back.', 'Remember where each card is. Clear the board to win.'],
  }, S),
  g('mines', '💣', 'Minesweeper', 1, 1, 'Clear the field without hitting a mine.', {
    goal: 'Open every square that has no mine.',
    steps: ['Tap a square to open it. A number tells you how many of the 8 neighbouring squares hold a mine.', 'Use the numbers to work out where the mines are. Switch to flag mode to mark them.', 'Open a mine and the game is over.'],
  }, S),
  g('snake', '🐍', 'Snake', 1, 1, 'Eat, grow, do not crash.', {
    goal: 'Eat as much as you can without hitting a wall or yourself.',
    steps: ['Steer the snake with the on-screen arrows or by swiping.', 'Eating food makes the snake longer and scores a point.', 'Crash into a wall or your own tail and it is over.'],
  }, S),
  g('sudoku', '🔟', 'Sudoku', 1, 1, 'Fill the grid so every row, column and box has 1-9. Three levels.', {
    goal: 'Fill every empty square so that each row, each column and each 3x3 box contains the numbers 1 to 9 once.',
    steps: ['Tap an empty square, then tap a number below the grid to fill it.', 'Wrong numbers that clash with the solution turn red.', 'Use Notes mode to jot small candidate numbers. Use Erase to clear a square.', 'Pick Easy, Medium or Hard before you start. Puzzles have exactly one solution.'],
    tips: ['Look for a row, column or box that is almost full.'],
  }, { ...S, lowerBetter: true, unit: 'sec' }),
  g('wordguess', '🔤', 'Word Guess', 1, 1, 'Guess the 5-letter word in 6 tries. Green, yellow, grey hints.', {
    goal: 'Find the hidden 5-letter word in 6 guesses.',
    steps: ['Type a 5-letter word and press Enter.', 'Green = right letter in the right place. Yellow = the letter is in the word but elsewhere. Grey = not in the word.', 'Use the clues to make better guesses. You have 6 tries.'],
    tips: ['Start with a word with lots of different common letters, like "STARE".'],
  }, { ...S, lowerBetter: true, unit: 'guesses' }),
  g('hangman', '🪢', 'Hangman', 1, 1, 'Guess the word one letter at a time before the drawing is finished.', {
    goal: 'Find the hidden word before you run out of wrong guesses.',
    steps: ['Tap letters to guess. Right letters appear in the word.', 'Each wrong letter adds a part to the drawing. You have 7 wrong guesses.', 'Pick a category first: animals, food, places or tech.'],
  }, S),
  g('slide', '🧮', 'Sliding Puzzle', 1, 1, 'Slide the tiles into order.', {
    goal: 'Put the numbers in order from 1 with the empty space at the end.',
    steps: ['Tap a tile next to the empty space to slide it in.', 'Keep sliding until the numbers read 1, 2, 3 ... in order.', 'Pick 3x3, 4x4 or 5x5. Every shuffle is solvable.'],
  }, { ...S, lowerBetter: true, unit: 'moves' }),
  g('mastermind', '🔐', 'Mastermind', 1, 1, 'Crack the secret color code in 10 tries.', {
    goal: 'Work out the secret code of 4 colors in 10 guesses.',
    steps: ['Pick 4 colors for your guess (a color can repeat), then tap Check.', 'Each black peg means one color is right AND in the right place. Each white peg means a right color in the wrong place.', 'Use the pegs to narrow it down. Crack it in 10 guesses to win.'],
  }, { ...S, lowerBetter: true, unit: 'guesses' }),
  g('simon', '🟢', 'Memory Sequence (Simon)', 1, 1, 'Watch the pattern, repeat it. It gets longer every round.', {
    goal: 'Repeat the sequence of colors as long as you can.',
    steps: ['Press Start. The colored pads light up in a sequence.', 'Repeat the sequence by tapping the pads in the same order.', 'Each round adds one more step. One mistake and it is over. Your score is the number of rounds cleared.'],
  }, { ...S, unit: 'rounds' }),
  g('reaction', '⚡', 'Reaction Time', 1, 1, 'Tap as fast as you can when the screen turns green.', {
    goal: 'Get the lowest reaction time.',
    steps: ['Tap the red box to start. Wait for it to turn green. Do not tap early!', 'The moment it turns green, tap it. Your time shows in milliseconds.', 'Your best time of the session is saved. Average human reaction is about 250 ms.'],
  }, { ...S, lowerBetter: true, unit: 'ms' }),
  g('numguess', '🎯', 'Number Guessing', 1, 1, 'Guess the secret number with higher/lower hints.', {
    goal: 'Find the number in as few guesses as you can.',
    steps: ['The game picks a secret number (1-100, 1-1000 on Hard).', 'Type a guess. You are told if the secret is higher or lower.', 'Fewer guesses is a better score. A smart strategy finds it in 7.'],
    tips: ['Always guess the middle of the range that is left.'],
  }, { ...S, lowerBetter: true, unit: 'guesses' }),
  g('flap', '🐦', 'Flap Glide', 1, 1, 'Tap to flap through the gaps. (Flappy-style.)', {
    goal: 'Fly as far as you can by going through the gaps in the pipes.',
    steps: ['Tap the screen (or press Space) to flap upward. Gravity pulls you down.', 'Fly through the gap between each pair of pipes to score a point.', 'Touch a pipe, the ground or the sky and it is over.'],
    tips: ['Short, even taps are better than panic taps.'],
  }, { ...S, unit: 'pts' }),
  g('blockdrop', '🧱', 'Block Drop', 1, 1, 'Fit falling blocks into complete lines. (Tetris-style.)', {
    goal: 'Clear lines for points before the stack reaches the top.',
    steps: ['Seven kinds of falling blocks come down one at a time.', 'Use the buttons (or arrow keys) to move left, right, rotate and drop faster.', 'Fill a whole row with no gaps to clear it. More lines at once score more.', 'The game gets faster as you clear lines.'],
  }, { ...S, unit: 'pts' }),
  g('brick', '🧨', 'Brick Breaker', 1, 1, 'Bounce the ball and break all the bricks.', {
    goal: 'Break every brick without letting the ball fall.',
    steps: ['Drag your finger (or move the mouse) to slide the paddle.', 'Bounce the ball into the bricks. Where the ball hits the paddle changes its angle.', 'You have 3 lives. Clear all the bricks to go to the next level.'],
  }, { ...S, unit: 'pts' }),
  g('whack', '🔨', 'Whack-a-Mole', 1, 1, 'Tap the moles as they pop up. 30 seconds.', {
    goal: 'Whack as many moles as you can in 30 seconds.',
    steps: ['Moles pop up from the holes for a short time.', 'Tap a mole to whack it for a point. Do not tap the bombs, they cost points.', 'They get faster as time goes on.'],
  }, { ...S, unit: 'pts' }),
  g('pong', '🏓', 'Pong (Table Tennis)', 1, 2, 'Paddle ball vs the computer, or two thumbs on one phone.', {
    goal: 'Be first to 7 points.',
    steps: ['Choose 1 player (against the computer) or 2 players on the same phone, one thumb each at the top and bottom.', 'Slide your finger along your side of the screen to move your paddle.', 'Hit the ball back. Miss it and the other side scores. The ball speeds up with each hit.'],
  }, S),
  g('chessai', '♞', 'Chess vs Computer', 1, 1, 'Play chess against the computer, Easy, Medium or Hard.', {
    goal: 'Checkmate the computer\'s king.',
    steps: ['You play white. Tap one of your pieces, the squares it can go to light up, tap a square to move.', 'Pieces: pawn, rook, bishop, queen, knight and king move in their usual ways. Castling, en passant and promotion (to queen) are supported.', 'Pick a level before the game: Easy plays quickly and makes mistakes, Hard thinks a few moves ahead.', 'Checkmate wins. No legal move but not in check is a draw.'],
    tips: ['Easy is a good place to learn the moves.'],
  }, S),
  g('checkersai', '🔘', 'Checkers vs Computer', 1, 1, 'Play draughts against the computer.', {
    goal: 'Capture all the computer\'s pieces or leave it with no moves.',
    steps: ['You play the light pieces, moving up the board. Tap a piece, then a highlighted square.', 'Jump over an enemy piece diagonally to capture. Captures are compulsory.', 'Reach the far row to become a king, which can move and capture backward.'],
  }, S),
  ...cardGames,
  ...newGames,
]
