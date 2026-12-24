# Joe's Party Room

Family party games for the TV. Live at https://joeby182.github.io/joes-party-room/

- `index.html` – the hub. Add a game by adding a line to `GAMES` (and a shelf to `SHELVES` if needed), then make its picture.
- `art/` – the landing page pictures, one per game, made from the games' own graphics by `tools/hub-art/build.js`. Run that again when a game's look changes. A new game needs an entry in it.
- `play/` – the phone page. Players scan the QR code on the TV or type the 4-letter room code.
- `tv/` – where a second TV in another house types the 6-digit code from the main one. It then opens that game's page with `?follow=123456`, which draws what the main TV sends (`PR.host({ mirror })` and `PR.follow()` in `live.js`). Only the funfair does this so far; a new game needs both, and a line in `GAMES` in `tv/index.html`.
- `test/` – phone test room (join and buzz) to check phones work before a party.
- `live/` – shared live-room code. Phones and the TV talk through a free public MQTT relay (HiveMQ, backup EMQX). `live.js` has `PR.host()` for TV pages.
- `live/bots.js` – practice players, for trying a phone game with one phone. Hold the room code in a game's lobby for two seconds. A new phone game needs an entry in `GAMES` there, and `peek` in its `PR.host()` call. Jammy Bugger doesn't use it: bots are a normal option on its opening screen (`addBot` in `games/funfair/game.js`).
- `games/` – one folder per game. Donkey Derby, Hold Your Nerve, Great Minds, Last Light On, More or Less, Say Owt! and Celebrity Imposter use phones; Chase the Ace can.
- `games/funfair/` – the funfair board game and its 35 mini-games, on the hub's Board Games shelf. `try.html` plays them on one phone with pretend rivals: hold the hub's title for two seconds to open it. `engine.js` runs a game and moves the characters (explained at its top); the games are in `minis/`.
- `games/funfair/` board game – `rules.js` is every rule and price with no drawing in it, `board-map.js` is the spaces, `board.js` draws the board and everyone on it, `board-route.js` draws the way to the ticket booths (worked out from the map, so a new map needs nothing extra), `game.js` runs the TV page, `phone.js` is the phone screens (loaded by `play/`). `solo.html` runs the whole thing on one phone. `?demo=4` on the TV page plays by itself. The name (Jammy Bugger, with this board as its first map) is set once, in `title.js`. A new map needs its own `board-map.js`, `board-life.js`, `art/` and mini-games; the rules and phone screens don't change, apart from the space names, tent events and greetings at the top of `rules.js`, `game.js` and `phone.js`.
- `games/thewill/` and `games/gallowsend/` – two games PUT AWAY on 24 December. Their own pages only say so, and nothing links to them. `games/knife/` uses their pictures, recordings and code, so it needs these folders if it ever comes back. The last commit with both playing is `05504d7d0d5186f05fa0f007a8dda674837532cb`. To bring them back, revert the commit "Put The Will and Murder at Gallows End away". Their tests need that too.
- `games/thewill/` – The Will, the dark board game for grown-ups. `rules.js` is every rule, `words.js` and `lines.js` are the writing, `minis/` the ten mini-games (the contract is at the top of `games.js`), and `solo.html` is the whole game on one phone with bots. Its tests are in `tools/thewill-test/`, its art and sound tools in `tools/thewill-art/`.
- `games/knife/` – Who’s Got the Knife?, the sabotage game, also PUT AWAY on 24 December. The last commit with it playing is `3e65900d8223e3979b8c175ada5ae8eb1e01e088`; revert the commit "Put Who's Got the Knife? away" to bring it back. Its tests are in `tools/knife-test/`, its art and sound tools in `tools/knife-art/`.
- `games/gallowsend/` – Murder at Gallows End, the simpler whodunnit in the same house. It borrows The Will's pictures, recordings, mini-games, `secret.js` and `speed.js`, so `games/thewill/` must stay. Its tests are in `tools/gallowsend-test/`, its art and sound tools in `tools/gallowsend-art/`.
- `tools/funfair-art/` – the Blender scripts that draw the funfair's characters, props and backdrops (`pip install bpy pillow`). `charall.sh` draws the characters, `all.sh` the rest, then `strips.py` and `pack.py` turn them into `games/funfair/art/`.
- `tools/funfair-test/` – a scripted player for the mini-games, `sim.js` (whole games through the rules in seconds), `whole.js` (whole games with real phone pages) and `phone-views.js` (a picture of every phone screen).
- `games/say-owt/prompts.txt` – the Say Owt! sentences, one per line. `___` is a blank, `{A}` and `{B}` become players' names. Add lines and push.
- `games/say-owt/phone.js` – the Say Owt! phone screens (loaded by `play/`).
- `games/chase-the-ace/phone.js` – Chase the Ace phone screens for Phones mode (loaded by `play/`). The TV page works without phones in Real cards mode.
- `games/donkey-derby/questions.json` – snapshot of the Quiz Night question bank. `qbank.js` next to it is shared by every quiz here, so a question used in one doesn't repeat in another.
- `games/hold-your-nerve/` – `game.js` runs the quiz on the TV, `phone.js` is the phone screens (loaded by `play/`), `art.js` draws everything.
- `games/great-minds/prompts.txt` – the Great Minds questions, one per line under a `## Subject`. Add lines and push.
- `games/great-minds/same-words.txt` – different words that count as the same answer (`tv = telly`). Add lines and push. `real-words.txt` stops real words being taken for misspellings of each other.
- `games/great-minds/` – `game.js` runs the show on the TV, `match.js` decides which answers are the same, `phone.js` is the phone screens (loaded by `play/`), `art.js` draws everything.
- `games/more-or-less/facts.txt` – the More or Less numbers, one per line under a `## Subject`, with where each was checked. The top of the file explains the format. Add lines, run `node tools/more-or-less-pics.js` for any new pictures, and push.
- `games/more-or-less/` – `game.js` runs the game on the TV, `facts.js` reads the numbers and picks the next one, `phone.js` is the phone screens (loaded by `play/`), `art.js` draws the logo and the number wheels. `pics/` are Microsoft's Fluent 3D emoji (MIT licence).
- `games/last-light-on/puzzles.txt` – the Last Light On puzzles under `## 90` down to `## 1` (the percentage of people we'd expect to solve them). `Q:` question, `P:` picture (kinds are in `pics.js`), `T:` type, `*` right answer, `-` wrong ones, or `=` for a typed answer with other spellings split by `|`, and `W:` why. Add puzzles and push.
- `games/last-light-on/` – `game.js` runs the show on the TV, `puzzles.js` picks puzzles and marks typed answers, `pics.js` draws the puzzle pictures, `phone.js` is the phone screens (loaded by `play/`), `art.js` draws the studio.
- `games/reel-it-off/categories.txt` – the Reel It Off categories, one per line under `## Easy`, `## Medium`, `## Tricky` or `## Double or Bust`. Add lines and push.
- `games/reel-it-off/` – `game.js` runs the game on the TV and takes the score by touch, `phone.js` is the scorer's phone screen (loaded by `play/`), `art.js` draws the logo, the commentator and the stadium.
- `live/audio.js` – the shared sound player: recorded effects, announcer lines and background ambience, with each game's simple tones as a fallback.
- `live/resume.js` – the "Carry on or start fresh?" question. Every game asks it when it opens and finds one left part way through. A new game that saves itself must use it (explained at its top).
- `live/tvnav.js` – arrow keys and OK for the TV remote (or a keyboard), on every TV page. It does nothing until an arrow is pressed, and a tap or click switches it off again. A new game must load it (the marks it understands are explained at its top).
- `live/hostphone.js` and `host/` – a host phone for games that don't use everybody's phones (Sophia's games, both quizzes, Higher or Lower, Chase the Ace with real cards). The TV shows a QR code, and the phone that scans it gets the TV's own buttons and text boxes. It is only sent words the TV is already showing. The room code is the same in every game, so one scan lasts the night. A new game without a phone option must use it (explained at its top). `tools/tv-test/hostphone.js` plays each game from the phone alone.
- `live/fullscreen.js` – the full-screen button in the bottom-left corner of every TV page, bigger and labelled on a TV browser. A new game must load it, after `tvnav.js`. `tools/tv-test/fullscreen.js` checks it on every game.
- `tools/tv-test/arrows.js` – checks every TV page with arrows, clicks and taps.
- `live/fit.js` – keeps every player screen on the screen on tablets: it spreads out when held sideways, then shrinks if it still has to. Phones are left alone. `tools/tablet-test/fit.js` plays a game on four tablet shapes and lists anything past the bottom.
- `live/cards.js` – the playing card faces used by both card games, on the TV and on phones.
- `sounds/` – the recorded files. `sounds/README.md` lists every line and effect, including characters ready for future games.
- `tools/sounds/` – the scripts for the lines and effects, and the tools that record and build them. Sounds were made with ElevenLabs. No key is stored here.

Not on the site yet (kept private until tested): the Question Bank editor and the Living Room Games.

Hosted with GitHub Pages from the `main` branch.
