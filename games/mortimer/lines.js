/* "Who Killed Uncle Mortimer?": everything the narrator says. tools/mortimer-art/voices.py records these, and only the ones that change.
 * Each cue has a few versions, so it doesn't repeat itself. A question is put together from three: who, where and with. Names people type are never
 * recorded, so lines say "they" and "somebody". Words in [brackets] tell the voice how to say it. */
(function (root) {
"use strict";
const LINES = {
  "who-rupert": ["It was Rupert."], "who-cassius": ["It was Cassius."], "who-hester": ["It was Aunt Hester."], "who-dolores": ["It was Dolores."], "who-ivy": ["It was Nurse Ivy."], "who-vivienne": ["It was Vivienne."],
  "in-library": ["In the library."], "in-chapel": ["In the chapel."], "in-music": ["In the music room."], "in-trophy": ["In the trophy room."], "in-study": ["In the study."], "in-nursery": ["In the nursery."], "in-hothouse": ["In the hothouse."], "in-dining": ["In the dining room."], "in-kitchen": ["In the kitchen."],
  "with-knife": ["With the carving knife."], "with-poison": ["With the poison."], "with-shovel": ["With the shovel."], "with-shears": ["With the shears."], "with-poker": ["With the fire poker."], "with-shotgun": ["With the shotgun."],
  welcome: ["Do come in. Try not to die."],
  deal: ["Uncle Mortimer is dead. One of the family did it, with something nasty, in one of these nine rooms. The answer is in the envelope. The other cards are in your hands."],
  first: ["Highest roll goes first."],
  secret: ["A secret passage. How convenient.", "Behind the panelling, and down the steps."],
  none: ["Nobody can show a card. How very interesting.", "Silence. Nobody has any of them. Make of that what you will.", "Not one of you. Well, well."],
  accuse: ["An accusation. No going back now.", "Somebody is very sure of themselves. An accusation."],
  open: ["Let us look in the envelope.", "The envelope, please."],
  right: ["Correct. We have our murderer.", "That is exactly how it happened. Case closed."],
  wrong: ["Wrong. Go and stand in the hall.", "Wrong. How embarrassing. You are out, but you must still show your cards."],
  last: ["Everybody else has got it wrong. You win, by being the last fool standing."],
};
const HOW = [
  "Somebody killed Uncle Mortimer. The envelope holds three cards: <b>who</b> did it, <b>where</b>, and <b>what with</b>. Everybody else’s cards are on their phones.",
  "On your turn, <b>roll the dice</b> on your phone and pick a room to head for. Corner rooms have a secret passage to the opposite corner.",
  "When you get into a room, <b>ask</b>: a suspect and a weapon, in that room.",
  "Going round from you, the first person who has one of those cards must <b>show you one in secret</b>, on your phone. So it isn’t in the envelope.",
  "Keep track on <b>My notes</b>, like the paper sheet. Cross off your own cards first, then mark what you’re shown. Nothing is filled in for you, and nobody else can see it.",
  "Sure of all three? <b>Accuse</b> on your turn. Get it right and you win. Get it wrong and you’re out.",
];
const plain = t => t.replace(/\[[^\]]*\]\s*/g, "");
const api = { LINES, HOW, plain }; if (typeof module !== "undefined") module.exports = api; else root.MortimerLines = api;
})(this);
