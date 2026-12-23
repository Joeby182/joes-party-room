# Play-testing the funfair mini-games
- `node play.js <ids|all> <skill 0-1> [runs]`: a pretend person plays each game to the end and the scores of all four players are printed (you first). `VW=320 VH=568` sets the phone size, `SHOT=5,15` saves pictures to /tmp.
- `node first.js <ids|all> <seconds,...> [menu]`: pictures of each game at those times, nobody playing.
- `node room.js <ids> <people> [pretend] [runs]`: several phones play one group game together, out of step, and must agree on the scores.
- `node idle.js`: nobody touches the phone; every game must still end by itself in time.
- `node bots.js [picture folder]`: adding and removing bots on the opening screen, and people taking their places.
- `node items.js`: uses the Balloon Ride with real taps, on and off the turn, with and without enough tokens.
- `node route.js`: the trail to the ticket booths against the steps the phones are told, from every space.
- `node whole.js <people> [pretend] [length] [chaos]`: a whole game between the TV page and real phone pages; see its first lines.
- `node cut.js [seconds] [phone]`: a link goes silent, as on weak Wi-Fi: how long until it's back, and was the tap heard?
- `node second.js [unevenness] [seconds]`: how evenly people walk on a second TV over an uneven link.
- `node one.js <game> <people> [bots] [die|reload|slow]`: one mini-game between the real TV page and real phone pages, with a phone dropping out, starting again or running late.
- `drivers.js` holds the pretend person for each game. It reads what is drawn on screen, so a big layout change can break it. `CREW=3` to 6 changes how many are playing.
Playwright must be available to `require`.
