// Category for each game, used by the category pills and badges.
// Only categories with real games are shown in the UI.
import { newCats } from './catalognew.js'
const CATS = {
  ...newCats,
  uno: 'cards', housie: 'party', quiz: 'party', imposter: 'party', mafia: 'party', mostlikely: 'party', draw: 'party', truthdare: 'party', neverhave: 'party', twotruths: 'party', charades: 'party', emojiquiz: 'party', npat: 'word',
  tictactoe: 'board', connect4: 'board', rps: 'quick', chess: 'strategy', checkers: 'strategy', reversi: 'strategy', dots: 'board', mancala: 'strategy', battleship: 'strategy', ludo: 'board', snakes: 'board',
  g2048: 'puzzle', memory: 'puzzle', mines: 'puzzle', snake: 'quick', sudoku: 'puzzle', wordguess: 'word', hangman: 'word', slide: 'puzzle', mastermind: 'puzzle', simon: 'puzzle', reaction: 'quick', numguess: 'quick', flap: 'quick', blockdrop: 'puzzle', brick: 'quick', whack: 'quick', pong: 'quick', chessai: 'strategy', checkersai: 'strategy',
  callbreak: 'cards', spades: 'cards', hearts: 'cards', court: 'cards', eights: 'cards', gofish: 'cards', oldmaid: 'cards', bluff: 'cards', sevens: 'cards', war: 'cards', donkey: 'cards', rummy: 'cards', blackjack: 'cards', teenpatti: 'cards', poker: 'cards', solitaire: 'cards', gin: 'cards',
}
export const CAT_LABELS = { cards: 'Card Games', board: 'Board Games', party: 'Party Games', puzzle: 'Puzzle Games', word: 'Word Games', strategy: 'Strategy Games', quick: 'Quick Games' }
const ORDER = ['cards', 'board', 'party', 'puzzle', 'strategy', 'word', 'quick']
export const catOf = (id) => CATS[id] || 'quick'
export const catsIn = (games) => ORDER.filter((c) => games.some((g) => catOf(g.id) === c))
