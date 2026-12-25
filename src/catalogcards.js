// Card games (original card art in src/cards). Play chips/points only: no real money anywhere.
const B = 'Bots fill empty seats.'
const BM = { modes: { standard: { name: 'With bots', desc: 'Empty seats are filled by computer players.' }, fewer: { name: 'Fewer bots', desc: 'Only as many bots as needed to reach the minimum number of players.' } } }
const mk = (id, emoji, name, min, max, blurb, how, load, extra = {}) => ({ id, emoji, name, min, max, blurb, how, load, ...extra })
export const cardGames = [
  mk('callbreak', '♠️', 'Call Break', 1, 4, 'Bid your tricks, spades are trump. Hugely popular in India and Nepal. ' + B, {
    goal: 'Win at least as many tricks as you bid, over 5 rounds. Highest total score wins.',
    steps: ['Each of the 4 players gets 13 cards. Spades are always trump.', 'Everyone bids how many tricks they expect to win (1 to 8).', 'The player after the dealer leads. You must follow the suit led. If you cannot, you must play a spade. If a higher card (or spade) is already on the table, you must beat it when you can.', 'High card of the led suit wins the trick, unless a spade is played: then the highest spade wins.', 'Make your bid: you score the bid plus 0.1 per extra trick. Miss it: you lose the bid.'],
    tips: ['Bid only the tricks you are fairly sure of: aces, kings with cover, and your spades.', 'Do not chase extra tricks, 0.1 each is tiny.'],
  }, () => import('./cards/tricksui.jsx').then((m) => m.callbreak)),
  mk('spades', '♠️', 'Spades', 1, 4, 'Partners bid together, spades are trump. 4 players in 2 teams. ' + B, {
    goal: 'Be the first team to 250 points.',
    steps: ['Four players in two teams: seats 1 and 3 versus 2 and 4 (partners sit opposite). 13 cards each, spades are trump.', 'Each player bids 0 to 9. Team bid is the sum. Bid 0 is a Nil: +100 if you take no tricks, -100 if you do.', 'Follow suit if you can. You cannot lead spades until a spade has been played (broken) unless you only hold spades.', 'Team makes its bid: 10 points per bid trick, +1 per extra trick (a bag). Misses: -10 per bid trick. Ten bags cost 100 points.'],
    tips: ['Count your sure winners honestly. Bags add up.', 'Help your partner: if they are winning the trick, play low.'],
  }, () => import('./cards/tricksui.jsx').then((m) => m.spades), { modeHow: {} }),
  mk('hearts', '♥️', 'Hearts', 1, 4, 'Dodge the hearts and the Queen of Spades. Lowest score wins. ' + B, {
    goal: 'Have the lowest score when someone reaches 50.',
    steps: ['4 players, 13 cards each. The holder of the 2 of clubs leads it.', 'Follow suit if you can. The highest card of the led suit takes the trick. There are no trumps.', 'Every heart is 1 penalty point and the Queen of Spades is 13. You do not want them.', 'Hearts cannot be led until one has been played (broken). No points can be thrown on the first trick if you have a safe card.', 'If one player takes all 26 points ("shoots the moon") everybody else gets 26 and they get 0.'],
    tips: ['Get rid of high spades early, the Queen is a bomb.', 'Short suits help you dump dangerous cards.'],
  }, () => import('./cards/tricksui.jsx').then((m) => m.hearts)),
  mk('court', '👑', 'Court Piece (Rang)', 1, 4, 'Desi trump game. Pick trump after 5 cards, partners need 7 tricks. ' + B, {
    goal: 'Be the first team to 5 points. A won hand is 1 point, taking all 13 tricks (Court) is 2.',
    steps: ['4 players in 2 teams: partners sit opposite. Everyone first gets 5 cards.', 'The player after the dealer looks at their 5 cards and names the trump suit (Rang). Then the rest are dealt, 13 each.', 'The trump caller leads. Follow the suit led. If you cannot, you may trump or throw any card.', 'Highest trump wins, else the highest card of the led suit. The team that wins 7 or more tricks wins the hand.'],
    tips: ['Pick the suit you hold the most of, with a high card.', 'Throw a low card when your partner is already winning the trick.'],
  }, () => import('./cards/tricksui.jsx').then((m) => m.court)),
  mk('eights', '8️⃣', 'Crazy Eights', 1, 7, 'Match suit or number, 8s are wild. Empty your hand first. ' + B, {
    goal: 'Be the first to get rid of all your cards.',
    steps: ['Everyone gets 5 cards (7 if two play). One card starts the discard pile.', 'On your turn play a card that matches the top card by suit or by number.', 'An 8 is wild: play it any time and name the suit that comes next.', 'No playable card? Draw until you get one. If the draw pile runs out, you pass.'],
    tips: ['Keep an 8 for the end, it saves you when you are stuck.', 'Name the suit you hold the most of.'],
  }, () => import('./cards/casualui.jsx').then((m) => m.eights), BM),
  mk('gofish', '🐟', 'Go Fish', 1, 6, 'Ask for ranks, collect sets of four. Easy for everyone. ' + B, {
    goal: 'Collect the most books (all four cards of a rank).',
    steps: ['Everyone gets 7 cards (5 with 4 or more players). The rest is the pond.', 'On your turn pick another player and a rank you already hold, and ask them for it.', 'If they have it, they hand over every card of that rank and you go again.', 'If not, "Go fish!": draw a card. If it is the rank you asked for, you go again.', 'Four of a rank is a book and is laid down. When all 13 books are made, most books wins.'],
    tips: ['Ask for the ranks you have the most of.', 'Remember what other players ask for. They hold those ranks!'],
  }, () => import('./cards/casualui.jsx').then((m) => m.gofish), BM),
  mk('oldmaid', '🧓', 'Old Maid', 1, 6, 'Pass the pairs, dodge the last Queen. 3 to 6 seats. ' + B, {
    goal: 'Do not be the one left holding the Old Maid (the unpaired Queen).',
    steps: ['One Queen (clubs) is removed, so one Queen will never find a partner. That is the Old Maid.', 'Everyone throws away every pair they were dealt (same number).', 'On your turn take one card, without seeing it, from the player on your side. If it makes a pair, throw the pair away.', 'Run out of cards and you are safe. The last player with a card loses.'],
    tips: ['Hold the cards in your head: shuffle your hand so nobody can tell which is the Queen.'],
  }, () => import('./cards/casualui.jsx').then((m) => m.oldmaid), BM),
  mk('bluff', '🤥', 'Bluff (Cheat)', 1, 8, 'Lie with cards face down. Call out liars. Classic party game. ' + B, {
    goal: 'Be the first to get rid of all your cards.',
    steps: ['All cards are dealt. Ranks go in order: Aces, 2s, 3s... up to Kings, then around again.', 'On your turn put 1 to 4 cards face down and say they are all of the rank it is now. You may lie!', 'The next player either calls "Bluff!" or plays on with the next rank.', 'A caught liar picks up the whole pile. A wrong caller picks it up instead.', 'You win by emptying your hand, as long as nobody catches you on your last cards.'],
    tips: ['Bluffing with one card is much safer than four.', 'If you hold three of the claimed rank and someone says four, they are lying.'],
  }, () => import('./cards/casualui.jsx').then((m) => m.bluff), BM),
  mk('sevens', '7️⃣', 'Sevens (Fan Tan)', 1, 8, 'Build each suit out from the 7. First to empty their hand wins. ' + B, {
    goal: 'Be the first to play all your cards.',
    steps: ['All cards are dealt. The player with the 7 of diamonds starts.', 'Sevens start a suit. After that you build up and down: 6 and 8 next to a 7, then 5 and 9, and so on.', 'On your turn play any card that fits. If none fits you must pass.', 'First to empty their hand wins.'],
    tips: ['Do not open a suit that helps others if you can avoid it.', 'Hold on to cards that your opponents need for a while.'],
  }, () => import('./cards/casualui.jsx').then((m) => m.sevens), BM),
  mk('war', '⚔️', 'War', 1, 2, 'The simplest card game: higher card wins. 2 players, or play the computer.', {
    goal: 'Win all 52 cards.',
    steps: ['The deck is split in two. Both players flip their top card.', 'The higher card wins both cards (Ace is high).', 'If they are equal it is WAR: three cards go face down, then the next flip decides who takes everything.', 'The game ends when someone has all the cards, or after 600 rounds (most cards wins).'],
    tips: ['It is all luck. Use "Flip 10 rounds" to move faster.'],
  }, () => import('./cards/casualui.jsx').then((m) => m.war)),
  mk('donkey', '🫏', 'Donkey', 1, 6, 'Pass cards, grab fast when someone has four of a kind. Last one gets a letter. ' + B, {
    goal: 'Avoid collecting the letters D-O-N-K-E-Y. Six letters and you are the Donkey.',
    steps: ['The deck has four cards for each player count. Everyone starts with 4 cards.', 'All players pick one card and pass it to the left at the same time.', 'Try to collect four cards of the same rank.', 'The moment someone has four of a kind, everyone must hit GRAB. The last one to grab gets a letter.', 'Bots grab at human speed, so be quick!'],
    tips: ['Pass the cards you have least of, keep pairs and triples.', 'Watch the screen: the alert shows as soon as the cards are passed.'],
  }, () => import('./cards/casualui.jsx').then((m) => m.donkey), BM),
  mk('rummy', '🂡', 'Rummy (Indian 13-card)', 1, 6, 'The classic 13-card Rummy with a wild joker, 101 pool. Cards auto-group as you play. ' + B, {
    goal: 'Declare first with a valid hand. Others add points for their leftover cards. At 101 you are out, last one under 101 wins.',
    steps: ['2 decks + jokers. Everyone gets 13 cards. A cut card sets the wild joker: all cards of that rank and the printed jokers are wild.', 'Each turn: draw from the stock or take the top discard, then discard one card.', 'A valid hand needs at least 2 sequences (3+ cards of one suit in a row), and at least one must be PURE (no jokers). The rest can be sets (same number, different suits) or more sequences. Jokers can fill gaps.', 'When your 13 cards are all grouped, select the card to discard and press Declare.', 'Others score their unmatched cards: A, K, Q, J = 10, other cards face value, max 80. No pure sequence means 80.'],
    tips: ['Make your pure sequence first, it is mandatory.', 'Your hand is grouped automatically and labelled (pure / sequence / set). Ungrouped cards are shown at the end.', 'Dump high cards you cannot use early.'],
  }, () => import('./cards/rummyui.jsx').then((m) => m.rummy), BM),
  mk('blackjack', '🂡', 'Blackjack (play chips)', 1, 6, 'Beat the dealer to 21. Play chips only, no real money. Solo or with friends.', {
    goal: 'Finish closer to 21 than the dealer without going over. You play with free play chips.',
    steps: ['Everyone places a bet in play chips (these are not real money).', 'You and the dealer get two cards. One dealer card stays hidden.', 'Hit to take a card, Stand to stop, Double to double your bet and take exactly one more card.', 'Cards 2-10 are face value, J/Q/K are 10, Ace is 1 or 11. Over 21 is a bust.', 'The dealer draws to 17. Win pays 1:1, Blackjack (Ace + 10 card) pays 3:2, a tie is a push.'],
    tips: ['Stand on 17 or more.', 'Double on 10 or 11 when the dealer shows a weak card.', 'This version has no split or insurance.'],
  }, () => import('./cards/chipsui.jsx').then((m) => m.blackjack)),
  mk('teenpatti', '🪷', 'Teen Patti (play chips)', 1, 6, 'The 3-card Indian classic: blind, chaal, show. Play chips only, no real money. ' + B, {
    goal: 'Win the pot with the best 3-card hand, or make everyone else pack. Play chips only: no real money.',
    steps: ['Everyone puts a small boot into the pot and gets 3 cards, face down.', 'On your turn you can stay Blind (pay the stake) or See your cards (then you pay double).', 'Chaal: pay and stay in. Raise: double the stake. Pack: fold and leave the hand.', 'When only two players remain, either can ask for a Show: the best hand wins.', 'Hand ranking: Trail (three of a kind), Pure sequence, Sequence, Color (flush), Pair, High card. A-K-Q is the top sequence, A-2-3 is second.'],
    tips: ['Playing blind is cheaper, but risky.', 'Do not call a Show with a weak hand when the stake is high.'],
  }, () => import('./cards/chipsui.jsx').then((m) => m.teenpatti), BM),
  mk('poker', '🃏', "Texas Hold'em (play chips)", 1, 8, 'Poker with 2 hole cards + 5 community cards. Play chips only, no real money. ' + B, {
    goal: 'Win chips by having the best 5-card hand at the showdown, or by making everyone fold. Play chips only: no real money.',
    steps: ['Each player gets 2 private cards. Small and big blinds (5 and 10) start the pot.', 'Betting rounds: before the flop, after the 3-card flop, after the turn card, after the river card.', 'On your turn: Fold, Check or Call, or Raise (a fixed +20 in this version, up to 3 raises per round).', 'At the showdown the best 5 cards from your 2 + the 5 on the table win.', 'Ranking, high to low: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card.'],
    tips: ['Strong starting cards: pairs, Ace-King, high suited cards.', 'It is limit poker, so big all-in bluffs are not possible.'],
  }, () => import('./cards/pokerui.jsx').then((m) => m.poker), BM),
  mk('solitaire', '🂭', 'Solitaire (Klondike)', 1, 1, 'The classic one-player card game with the new deck. Tap to move.', {
    goal: 'Move all 52 cards onto the four foundation piles, Ace up to King, one pile per suit.',
    steps: ['Seven columns are dealt, the top card of each is face up.', 'Build columns down in alternating colours (red 6 on black 7). You can move a whole run of face-up cards together.', 'Only a King can go on an empty column.', 'Tap the deck to turn over a card. Tap the card on the waste pile to select it.', 'Aces start the foundation piles, then 2, 3, ... King of the same suit.'],
    tips: ['Free up face-down cards first, they hide your options.', 'Do not rush cards to the foundation if you may need them to build columns.'],
  }, () => import('./cards/solitaire.jsx').then((m) => m.solitaire), { solo: true, lowerBetter: true, unit: 'moves' }),
  mk('gin', '🂱', 'Gin Rummy', 1, 2, 'Two-player rummy: make sets and runs, knock with 10 or less. Play the computer or a friend.', {
    goal: 'Be the first to 100 points over several deals.',
    steps: ['Each player gets 10 cards. Each turn: draw from the stock or take the top discard, then discard one card.', 'Make melds: sets (3 or 4 of a kind) and runs (3+ in a row, same suit, Ace is low). Cards not in a meld are deadwood: Ace 1, face cards 10, others face value.', 'When your deadwood is 10 or less after discarding, you may Knock. With 0 deadwood it is Gin (+25 bonus).', 'The other player may lay off their loose cards on your melds. Lower deadwood wins the difference.', 'If the other player ties or beats you, it is an undercut: they score the difference + 25.'],
    tips: ['Your hand is grouped automatically.', 'Take the discard only when it completes or builds a meld.'],
  }, () => import('./cards/ginui.jsx').then((m) => m.gin)),
]
