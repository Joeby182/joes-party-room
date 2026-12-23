# Play-testing the funfair mini-games
- `node play.js <ids|all> <skill 0-1> [runs]`: a pretend person plays each game to the end and the scores of all four players are printed (you first). `VW=320 VH=568` sets the phone size, `SHOT=5,15` saves pictures to /tmp.
- `node first.js <ids|all> <seconds,...> [menu]`: pictures of each game at those times, nobody playing.
- `node room.js <ids> <people> [pretend] [runs]`: several phones play one group game together, out of step, and must agree on the scores.
- `node idle.js`: nobody touches the phone; every game must still end by itself in time.
- `node bots.js [picture folder]`: adding and removing bots on the opening screen, and people taking their places.
- `node items.js`: uses the Balloon Ride with real taps, on and off the turn, with and without enough tokens.
- `node vote.js [picture folder]`: the vote on who wins a showdown, with somebody who never picks.
- `node leave.js`: somebody leaves, or the game is stopped, at every awkward moment; the right person must be next. No browser needed.
- `node route.js`: the trail to the ticket booths against the steps the phones are told, from every space.
- `node whole.js <people> [pretend] [length] [chaos]`: a whole game between the TV page and real phone pages; see its first lines.
- `node cut.js [seconds] [phone]`: a link goes silent, as on weak Wi-Fi: how long until it's back, and was the tap heard?
- `node second.js [unevenness] [seconds]`: how evenly people walk on a second TV over an uneven link.
- `node one.js <game> <people> [bots] [die|reload|slow|pause]`: one mini-game between the real TV page and real phone pages, with a phone dropping out, starting again or running late.
- `node watch-tv.js <game> <people> [pretend] [cut] [second]`: a mini-game on real phone pages, with the TV showing it live: does the TV's copy end the same as the phones? `SHOTS=dir` saves pictures.
- `node tape.js <ids|all>`: does a solo game played back from its recording come out the same? Try this before marking a game `tv: true`. If what one player sees would give the answer away to others still on the same go, use `g.early` (see Full House).
- `node golf.js`: every hole in Gravity Golf can be done, but not with a straight shot. `node golf.js find <0-2>` looks for new holes.
- `node relay.js [port]`: a small relay on this machine for the tests that need one (`npm i aedes ws`).
- `drivers.js` holds the pretend person for each game. It reads what is drawn on screen, so a big layout change can break it. `CREW=3` to 6 changes how many are playing.
Playwright must be available to `require`.
