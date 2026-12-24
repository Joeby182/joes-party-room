/* Murder at Gallows End: what's said out loud. Words in [square brackets] are directions for the voice, and are never shown.
 * tools/gallowsend-art/voices.py records them. Change a line here and it records that one again.
 * The rest of what the family and Miss Ledger say is already recorded for The Will (../thewill/lines.js): last words, winning and
 * losing a game, being caught, getting away with it, the hours, and the name of each game. Names here must not be used there.
 * No players' names, because these are recordings, and nothing that the TV isn't already showing. */
(function (root) {
"use strict";
// Being locked in the cellar.
const LINES = {
  vivienne: { cellar: ["[icy] There had better be gin down there.", "[bored] I've been locked up by better men."] },
  gideon: { cellar: ["[whispering] It's all right. I've got friends down there.", "[dry whisper] Nice and cold. Things keep."] },
  hester: { cellar: ["[delighted] Oh, good. I left somebody down there.", "[giggles] Leave the light off, dear."] },
  rupert: { cellar: ["[hoarse, hopeful] Is that the wine cellar?", "[weary] It's an improvement on my flat."] },
  cassius: { cellar: ["[serene] A dark hole. This is how it started last time.", "[tight, calm] I forgive you. I'm writing it down, but I forgive you."] },
  ivy: { cellar: ["[bright] I'll have a nice lie down.", "[cheerful, strained] You'll all need me by morning!"] },
  dolores: { cellar: ["[booming] I foresaw this! I packed a sandwich.", "[plain] Mind my hip. Mind my hip!"] },
  tommy: { cellar: ["[slow, gentle] That's all right. I like it down there.", "[shy] I'll wipe my feet."] },
};
const LEDGER = {
  "g-intro": ["Win the games, and you will get the clues. But do not trust anybody who tells you one.", "The snow has blocked the road. So nobody leaves until dawn. And at dawn, you will name the killer."],
  "g-card": ["Look at your phones. One of you is about to have a very bad conscience."],
  "g-first": ["Mortimer is dead already. So we begin with a game."], "g-lastclue": ["This is the last envelope. Do make it count."],
  "g-name": ["Everybody, tap a name.", "Tap a name, all of you. Give nothing away."],
  "g-spare": ["One Blackthorn fewer. We still have plenty.", "Oh dear. I had set them a place for breakfast.", "Dead. And they had only just unpacked.", "Do step round them."],
  "g-chauffeur": ["The chauffeur. So nobody is driving home."], "g-housemaid": ["The housemaid. Now who is going to clean this up?"],
  "g-player": ["I'm afraid that was one of you. Put your phone down, and die quietly.", "Murdered. You are out. Do stay and watch.", "Another one gone. The rest of you look very well."],
  "g-win": ["The winner opens the envelope.", "Well played. You may open it. Alone."], "g-locked": ["The winner is in the cellar. So the envelope goes to the next best."],
  "g-guess": ["One of you may have got to it first. So everybody guess. Which two will it clear?", "Before it is opened, everybody guess. Which two names?"],
  "g-read": ["Open it. Let nobody see.", "Open it. The rest of you, watch their face."],
  "g-claim": ["So they say.", "Pin it to the wall. Believe it if you like.", "Up it goes. Whether it is true is another matter."],
  "g-talk": ["Talk. One of you is lying.", "Who do you believe? Say so.", "Discuss. Somebody here is very good at this.", "Argue. Politely, if you can."],
  "g-vote": ["Somebody is going in the cellar. Choose.", "Vote. Who do you trust the least?"], "g-tie": ["A draw. So the winner decides."],
  "g-cellar": ["Down you go. Mind the rats.", "Lock the door behind them.", "The cellar. You won't be touching the next envelope."],
  "g-plead": ["It is nearly dawn. One last word from each of you."], "g-final": ["Now. Name the killer."], "g-mask": ["The killer is..."],
  "g-caught": ["You got them. I am almost impressed.", "Caught. The police will come when the snow melts."], "g-away": ["You let them go. They'll remember you fondly.", "The wrong name. The killer had you all fooled."],
  "g-truth": ["Now. Let us see who was lying."], "g-end": ["That will be all. Do step over the bodies on your way out."],
};
// How to play: a picture and a line each. Only ever shown when somebody asks for it. [picture, line]
const HOWTO = [
  ["../thewill/art/how-0", "Mortimer Blackthorn is dead, and one of you killed him. Your phone will tell you if it was you. Tell nobody."],
  ["../thewill/art/how-12", "Every night, the lights go out, and somebody else is murdered. You all tap a name, so nobody can tell which of you is choosing."],
  ["../thewill/art/how-11", "Then you play a game. Win it. Whoever wins gets to open the envelope."],
  ["art/envelope", "Inside is something found by the body, and it proves that two people are innocent. Only the winner sees it."],
  ["../thewill/art/how-8", "The winner tells the rest of you what it said. They may lie. And if the killer nearly won, the clue may have been swapped."],
  ["art/cellar", "So argue. Then vote. Somebody gets locked in the cellar, and can't open the next envelope."],
  ["../thewill/art/how-15", "At dawn, name the killer. If at least half of you get it right, you win. If not, the killer does."],
];
LEDGER["g-how"] = HOWTO.map(x => x[1]);
root.GallowsLines = { LINES, LEDGER, HOWTO };
})(typeof window === "undefined" ? module.exports : window);
