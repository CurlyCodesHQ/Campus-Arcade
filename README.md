# Campus Arcade

Play solo puzzles or start a multiplayer room for up to 10 people. For a round of Ludo, choose the game, create a room and share the four-letter code or invite link. Keep the host page open while you play.

Built with React and Vite. Multiplayer rooms use PeerJS and WebRTC with an optional Supabase Realtime relay.

## Games to try

Every game has a written "How to play" tutorial: tap the "How to play" button in the game, or pick the game in the lobby to read it.

**Up to 10 players (room code):** Uno (Standard and No Mercy), Housie / Bingo, Quiz Blitz (trivia), Odd One Out (spy), Night Village (Mafia), Most Likely To, Draw & Guess, Truth or Dare, Never Have I Ever, Two Truths and a Lie, Charades & Password, Emoji Quiz, Name Place Animal Thing.
**2 players (room code):** Tic-Tac-Toe, Connect Four, Rock Paper Scissors, Chess, Checkers, Reversi, Dots and Boxes, Mancala, Battleship.
**2 to 4 players (room code):** Ludo, Snakes and Ladders.
**1 player (no room needed):** 2048, Memory Match, Minesweeper, Snake, Sudoku, Word Guess, Hangman, Sliding Puzzle, Mastermind, Memory Sequence (Simon), Reaction Time, Number Guessing, Flap Glide, Block Drop, Brick Breaker, Whack-a-Mole, Chess vs Computer, Checkers vs Computer, Pong (vs computer, or 2 players on one phone).

The home screen and the lobby both have filter tabs: All / 1 player / 2 players / Up to 10. Best scores of solo games are saved on your own phone ("My best scores" on the home screen). There is no online leaderboard.

Game code is loaded only when you open a game, so the first load stays small on mobile data.

## Run it on your laptop

1. Install Node.js (LTS) from nodejs.org if you do not have it.
2. Open a terminal in this folder and run:

        npm ci
        npm run dev

3. Open the address it prints (http://localhost:5173). To test with several players on one laptop, open extra browser tabs, or add `?local` to the address (`http://localhost:5173/?local`), which links tabs in the same browser without internet.
4. To test from phones on the same wifi, open the "Network" address that `npm run dev` prints.

## How multiplayer works

One phone (the host who creates the room) runs the game and keeps its screen open. Everybody else sends their moves to the host. If the host closes the app, the game stops, so the host should keep the page open. If someone refreshes their page they rejoin automatically.

Vite exposes every `VITE_` value to the browser. Use only public client configuration. Never put a Supabase service role key or private long-lived TURN password in these variables.

There are two ways messages travel:

- Default (no setup): direct phone-to-phone using PeerJS/WebRTC, with several free STUN servers plus the free Open Relay TURN server (openrelayproject.org) so it also works when a network blocks direct paths (same-router hairpin problems, blocked UDP, strict NAT).
- Recommended for unreliable networks: a free Supabase Realtime channel as the relay.
  1. Create a free project at supabase.com. Nothing else to configure, no database tables needed.
  2. Project Settings -> API: copy the Project URL and the `anon` public key.
  3. Copy `.env.example` to `.env` and paste them in. In Vercel, add the same two names (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) under Project Settings -> Environment Variables, then redeploy (env vars only apply after a rebuild/redeploy).
  4. If rooms fail with "The online relay refused the room", open your Supabase project -> Realtime -> Settings and make sure public channels/broadcast are allowed (new projects allow them by default; if you enabled "private channels only", turn it off or add a broadcast RLS policy).

When both Supabase variables exist, the host listens on BOTH paths at once and guests try direct first, then the relay automatically - so a friend on a network that blocks direct connections can still join. Without the variables it uses direct connections only. The small tag next to the player count in a room shows which path is in use: "direct", "relay" or "direct+relay". Your own TURN server can be added with VITE_TURN_URL, VITE_TURN_USER and VITE_TURN_PASS.

Troubleshooting "cannot join" on wifi:
- "Found the room, but your network blocked the direct connection" - the wifi/router blocks the direct path (common on routers without NAT hairpinning when both phones share one wifi). Mobile data working is the classic sign. Fix for everyone: set up the free Supabase relay above.
- "Cannot reach the matchmaking server" - the network blocks the PeerJS signaling server. Try mobile data once; if it works there, use the relay.
- "No room with this code" - the code is wrong or the host closed/refreshed their page. The host must keep the room page open.

Note: the game state is held by the host's phone, so a determined player could peek at hidden info (like roles) with browser developer tools. Fine for friends, not for competitions.

## Deploy to Vercel

        npm run build        (checks it builds)
        vercel --prod

It is a plain static site (Vite), no server needed.

## Adding a game

Each game is one file in `src/games/` with `start`, `act`, `view` and a `Board` component, then it is added to the list in `src/catalog.js` (with its How to Play text). Look at `mostlikely.jsx` as the smallest example.

## Card games (new)
Original 52-card deck art lives in `src/cards/` (SVG suits, pip layouts, J/Q/K portraits, joker, card back). Games are lazy-loaded.
- Trick-taking: Call Break, Spades, Hearts, Court Piece (`tricks.js`)
- Casual: Crazy Eights, Go Fish, Old Maid, Bluff, Sevens, War, Donkey (`casual.js`)
- Indian 13-card Rummy, 101 pool (`rummy.js`, `melds.js`)
All card games use play points/chips only. No real money.
Bots fill empty seats; the host can pick "Fewer bots" in the lobby.

## Redesign (premium dashboard)

- `src/art.jsx` - original SVG artwork: one generated illustration per game plus the logo. No images, no emoji icons.
- `src/shell.jsx` - dashboard layout: sidebar (desktop, collapsible), top bar + bottom nav (mobile), hero, featured games (configurable via FEATURED), category pills, game cards, search, Surprise Me, rooms panel, loading skeleton.
- `src/categories.js` - game categories; only categories with real games are shown.
- `src/store.js` - favorites and recently played in localStorage (pp-favs, pp-recent).
- `src/toast.jsx` - toast notifications.
- Views can be linked directly: ?view=games|rooms|favs, ?play=<gameId>, ?room=<CODE>.
- Room flow, transports (PeerJS / Supabase relay / local), game code and saved scores are unchanged.

## Newer solo games (round 3)
27 games added under `src/games/n/` (logic in `logic*.js`, UI in `ui*.jsx`), listed in `src/catalognew.js`, art in `src/art2.jsx`. All lazy-loaded, solo with local best scores. Dominoes and Guess the Person play against the computer.

## Cover art (Oct 16)
All game covers were redrawn in a bold flat-illustration poster style (saturated panel, title lettering with an accent underline, tilted illustration per game), all original SVG in `src/art.jsx`. Card bodies no longer repeat the game name under the art; small thumbnails (recently played, featured side list) use untitled art with the printed name. Any future game without a scene in `art.jsx` gets a generic gamepad cover automatically.

## Animations & reconnects (2026-10-22 update)

- One shared animation system (`src/anim.jsx`): animated dice (tumble + land on the real result), pieces that walk their path cell by cell, capture bursts, turn pulses, confetti wins, and tiny WebAudio sound effects with a per-device mute toggle (🔊 button in games). Everything respects the phone's reduced-motion setting.
- Ludo and Snakes & Ladders are fully animated; Chess, Checkers, Connect Four, Tic-Tac-Toe, Reversi, Dots, Mancala, Battleship, Uno and Yatzy all picked up movement/feedback animations from the same system.
- Reconnect fix: your player id is now stable per device (localStorage `pp-id`). Dropping off wifi and rejoining a room puts you back in your old seat instead of adding you as a duplicate player, and you can rejoin a game that already started. Host can still kick from the lobby.
