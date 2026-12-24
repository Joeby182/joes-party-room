/* Murder at Gallows End: every word that isn't a rule or a recording. The family themselves (names, faces) come from
 * ../thewill/words.js, because it's the same family.
 *
 * EVIDENCE. A clue is something found by the body, and why it rules two people out. Every pair of Blackthorns has two, so
 * whichever two names somebody claims, true or not, there is evidence that sounds just as good. That's what makes a lie easy
 * to tell and impossible to spot from its wording. Never add one that points at somebody, or that rules out a third. */
(function (root) {
"use strict";
const TITLE = "Murder at Gallows End";
const STAFF = { chauffeur: { name: "The chauffeur", who: "Drives the hearse. Worked here for years." }, housemaid: { name: "The housemaid", who: "Does everything. Gets thanked for nothing." } };
// What everybody can see about each of them, from the start: on the TV while you look at your card, under their portrait on the
// wall (tag), and on the phones. The reasons below only ever use things like these. They match the paintings.
const FACTS = {
  vivienne: { tag: "Heels, furs, gin", l: ["White fur, high heels, real-looking diamonds", "Never leaves a drink, and never lifts a finger"] },
  gideon: { tag: "Whispers, bad back", l: ["Only whispers. Bad back, and hardly any hair", "Stuffs animals, and talks to a crow"] },
  hester: { tag: "Barefoot, giggling", l: ["Barefoot, in an old wedding dress with a long train", "Giggles, eats candles, and lives in the wall"] },
  rupert: { tag: "Drunk, shaky", l: ["Drunk, late, and his hands shake", "Would sell anything. The police know him well"] },
  cassius: { tag: "Sandals, calm", l: ["One cream robe, and a pair of sandals", "Holy, hungry, and never raises his voice"] },
  ivy: { tag: "Hums, loves pills", l: ["Always in uniform, always humming and smiling", "Handy with a needle, and too fond of tablets"] },
  dolores: { tag: "Beads, bad hip", l: ["A big woman with a bad hip, and beads everywhere", "Talks to the dead, and reads tea leaves"] },
  tommy: { tag: "Huge, bald, shy", l: ["Huge hands, huge boots, and no hair", "Shy, polite, and very tidy with a body"] } };
const E = {
  "vivienne gideon": [["Drag marks, right across the floor", "Vivienne won’t lift a glass, and Gideon’s back has gone"], ["The killer was heard singing", "Gideon only whispers, and Vivienne can’t be bothered"]],
  "vivienne hester": [["Big muddy boot prints", "Vivienne wears heels, and Aunt Hester goes barefoot"], ["A good candle, left burning", "Aunt Hester would have eaten it, and Vivienne would have walked off with it"]],
  "vivienne rupert": [["A full glass of gin, untouched", "Vivienne and Rupert have never left a drink in their lives"], ["The victim’s watch, still ticking", "Rupert would have pawned it, and Vivienne would be wearing it"]],
  "vivienne cassius": [["Somebody had washed up afterwards", "Vivienne has never washed a cup, and Cassius has followers for that"], ["A wardrobe, shoved against the door", "Vivienne lifts nothing, and Cassius only lifts spirits"]],
  "vivienne ivy": [["Nobody heard any footsteps", "Vivienne’s heels click, and Nurse Ivy hums"], ["The room smelled of nothing at all", "Vivienne reeks of perfume, and Nurse Ivy of disinfectant"]],
  "vivienne dolores": [["Not a rattle in the dark", "Vivienne’s diamonds clink, and Dolores’s beads clatter"], ["A tiny window, left open", "Dolores wouldn’t fit, and Vivienne wouldn’t crease the fur"]],
  "vivienne tommy": [["Ordinary shoe prints, medium size", "Vivienne wears heels, and Tommy’s boots are enormous"], ["A long, chatty note", "Tommy hardly says a word, and Vivienne can’t be bothered"]],
  "gideon hester": [["A dead mouse, left where it was", "Gideon would have stuffed it, and Aunt Hester would have named it"], ["The print of a brand new shoe", "Gideon’s are from the war, and Aunt Hester goes barefoot"]],
  "gideon rupert": [["A loud, clear voice in the dark", "Gideon only whispers, and Rupert slurs"], ["The victim’s gold teeth, still in", "Rupert would have sold them, and Gideon would have worn them"]],
  "gideon cassius": [["A furious shout", "Gideon only whispers, and Cassius never raises his voice"], ["A spotless floor", "Gideon’s crow drops feathers, and Cassius drops biscuit crumbs"]],
  "gideon ivy": [["Very clumsy knife work", "Gideon and Nurse Ivy both know exactly where to cut"], ["A needle, bent in half", "Gideon and Nurse Ivy are both good with a needle"]],
  "gideon dolores": [["Hand prints up the drainpipe", "Gideon’s back has gone, and so has Dolores’s hip"], ["Not a word was said", "Gideon talks to his crow, and Dolores talks to the dead"]],
  "gideon tommy": [["A long hair on the knife", "Tommy is bald, and Gideon nearly is"], ["The body, just left lying there", "Tommy would have buried it, and Gideon would have kept it"]],
  "hester rupert": [["Footprints in a dead straight line", "Aunt Hester skips, and Rupert hasn’t walked straight for years"], ["The silver spoons, all still there", "Rupert would have sold them, and Aunt Hester has a big bodice"]],
  "hester cassius": [["A smear of black shoe polish", "Aunt Hester goes barefoot, and Cassius wears sandals"], ["Black thread under the fingernails", "Aunt Hester and Cassius only wear cream"]],
  "hester ivy": [["The killer never made a sound", "Aunt Hester giggles, and Nurse Ivy can’t stop laughing"], ["A door, slammed in a temper", "Aunt Hester is having a lovely time, and Nurse Ivy never stops smiling"]],
  "hester dolores": [["Somebody ran off through the snow", "Aunt Hester would trip on her train, and Dolores has a bad hip"], ["Nothing dropped. Not one thread", "Aunt Hester sheds lace, and Dolores sheds beads"]],
  "hester tommy": [["The door, kicked in", "Aunt Hester comes through the wall, and Tommy always knocks"], ["A neatly typed threat", "Tommy’s fingers hit three keys at once, and Aunt Hester writes in wax"]],
  "rupert cassius": [["A plan, timed to the minute", "Rupert is late for everything, and Cassius says time is a circle"], ["Half a pork pie, left behind", "Cassius would have finished it, and Rupert would have sold it"]],
  "rupert ivy": [["Very steady handwriting", "Rupert shakes until noon, and Nurse Ivy shakes after it"], ["A full bottle of pills", "Nurse Ivy would have taken them, and Rupert would have sold them"]],
  "rupert dolores": [["A five pound note, on the floor", "Rupert and Dolores have never left money lying about"], ["They got out without a stumble", "Rupert is drunk, and Dolores has a bad hip"]],
  "rupert tommy": [["Fingerprints the police don’t know", "They’ve got Rupert’s already, and Tommy’s won’t fit on the card"], ["A dainty little bow, tied in the rope", "Rupert’s hands shake, and Tommy’s are like shovels"]],
  "cassius ivy": [["A button off a winter coat", "Cassius lives in that robe, and Nurse Ivy in that uniform"], ["Somebody swore. A lot", "Cassius only blesses people, and Nurse Ivy only says “sharp scratch”"]],
  "cassius dolores": [["It was done with no fuss at all", "Cassius and Dolores would both have made a speech"], ["A cheap alarm clock, set for ten", "Cassius doesn’t believe in clocks, and Dolores asks the spirits"]],
  "cassius tommy": [["A very rude note", "Cassius is too holy, and Tommy is too shy"], ["Nobody said sorry", "Tommy says sorry to furniture, and Cassius forgives everybody"]],
  "ivy dolores": [["Somebody had hidden under the bed", "Nurse Ivy can’t stop humming, and Dolores would still be there"], ["A cup of tea, with nothing in it", "Nurse Ivy would have added tablets, and Dolores would have read it"]],
  "ivy tommy": [["A dreadful mess, just left", "Nurse Ivy and Tommy always tidy up after a death"], ["The victim’s eyes, still open", "Nurse Ivy and Tommy would both have closed them"]],
  "dolores tommy": [["Dust knocked off a narrow secret passage", "Dolores and Tommy would both have got stuck"], ["A tiny lock, neatly picked", "Tommy’s fingers are too big, and Dolores’s have too many rings"]],
};
// What was found, for two characters. The second time the same two come up it's something else. before: how often they have already.
function evidence(a, b, before = 0) { const l = E[a + " " + b] || E[b + " " + a] || [["Something odd", "It doesn’t fit either of them"]], x = l[before % l.length]; return { found: x[0], why: x[1] }; }
// The same, straight from the public view: out is the two players, r the round, and earlier claims are counted.
function clue(V, out, r) { const p = id => V.players.find(x => x.id === id) || {}, same = c => c.r < r && c.out.every(x => out.includes(x)); return evidence(p(out[0]).char, p(out[1]).char, (V.claims || []).filter(same).length); }

// Where a round's clue was found.
function found(V, r) { const v = r === 1 ? null : V.players.concat(V.spare || []).find(p => p.dead === r); return "Found by " + (!v ? "Mortimer’s body" : v.name ? v.name + "’s body" : v.staff ? STAFF[v.char].name.toLowerCase() + "’s body" : v.char === "hester" ? "Aunt Hester’s body" : v.char === "ivy" ? "Nurse Ivy’s body" : v.char[0].toUpperCase() + v.char.slice(1) + "’s body"); }

// Bots, arguing. n is who they mean. Only ever things that everybody could have seen.
const WHY = {
  self: n => [`Funny how ${n}’s clue cleared ${n}.`, `${n} found out that ${n} is innocent. How handy.`], near: n => [`${n} keeps coming close. Close enough to swap an envelope.`, `Second again, ${n}? Hmm.`],
  again: n => [`I’d put ${n} back in the cellar.`, `The cellar was the right place for ${n}.`], uncleared: n => [`Nobody has cleared ${n} yet. Just saying.`, `Where’s the clue that clears ${n}?`],
  wins: n => [`${n} opens a lot of envelopes. Do we believe them all?`, `We’ve only got ${n}’s word for half of this.`], handy: n => [`That clue was very kind to ${n}. Who came second?`, `${n} could have written that one.`],
  gut: n => [`I don’t like the look of ${n}.`, `${n} has gone very quiet.`, `It’s ${n}. I can feel it.`, `I wouldn’t turn my back on ${n}.`, `Look at ${n}. That’s a guilty face.`, `Has anybody asked ${n} where they were?`] };
const PLEAD = ["It wasn’t me. Ask anybody who’s still alive.", "I was in bed. Alone. As usual.", "If it was me, I’d have done it years ago.", "I’m too nice. Everybody says so.", "I’ve told you the truth all night. Mostly.", "Would I still be here if I’d done it? Don’t answer that.", "One of you is a very good liar. It isn’t me.", "I faint at blood. I’ve fainted twice tonight."];
const said = (s, name) => { const l = (WHY[s.why] || WHY.gut)(name); return l[s.i % l.length]; };
const HELP = {
  wait: "One of you is the killer. The TV will tell you when it’s time to do something.", card: "This is who you are. If you’re the killer, don’t get caught. If you’re not, work out who is.",
  name: "Everybody taps a name, so nobody can tell who’s really choosing. Only the killer’s choice counts.", mini: "Win, and you open the envelope. It rules two people out.",
  guess: "Somebody may have swapped what’s in the envelope. Everybody guesses, so nobody can tell who.", read: "You’re the only one who can see this. Tell the room what it says, or don’t. Then tap the two names you told them.",
  talk: "Somebody is lying. Say who you think it is, and why. Then everybody votes on who to lock up.", vote: "Whoever gets the most votes is locked in the cellar. They still play the next game, but they can’t open its envelope.",
  final: "At least half of you have to name the killer. A draw lets them go." };
root.GallowsWords = { TITLE, STAFF, FACTS, E, evidence, clue, found, said, PLEAD, HELP };
})(typeof window === "undefined" ? module.exports : window);
