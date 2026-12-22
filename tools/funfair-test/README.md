# Play-testing the funfair mini-games
- `node play.js <ids|all> <skill 0-1> [runs]`: a pretend person plays each game to the end and the scores of all four players are printed (you first). `VW=320 VH=568` sets the phone size, `SHOT=5,15` saves pictures to /tmp.
- `node first.js <ids|all> <seconds,...> [menu]`: pictures of each game at those times, nobody playing.
- `drivers.js` holds the pretend person for each game. It reads what is drawn on screen, so a big layout change can break it. Buzz Wire has none yet.
Playwright must be available to `require`.
