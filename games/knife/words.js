/* "Who's Got the Knife?": every word that isn't a rule or a recording. The family (names, faces) come from ../thewill/words.js, because
 * it's the same family. The staff are ours: they are who gets saved or murdered, and nobody ever plays them. */
(function (root) {
"use strict";
const TITLE = "Who’s Got the Knife?";
// name: on the screen. he: for "he lives" and "she's dead". who: a line about them while they're in danger. dead: when it goes wrong.
const STAFF = {
  chauffeur: { name: "The chauffeur", he: "He", who: "Drives the hearse. Never lost a passenger.", dead: "Nobody is driving home now." },
  housemaid: { name: "The housemaid", he: "She", who: "Does everything. Gets thanked for nothing.", dead: "Who’s going to clean this up?" },
  butler: { name: "The butler", he: "He", who: "Ninety-one. Still hasn’t had a day off.", dead: "He never spilt a drop." },
  gardener: { name: "The gardener", he: "She", who: "Knows what’s under the roses.", dead: "She’ll come up lovely in the spring." },
  nanny: { name: "The nanny", he: "She", who: "Raised the lot of you. Blames herself.", dead: "Sent to bed without any supper." },
  tuner: { name: "The piano tuner", he: "He", who: "Only came to do the piano.", dead: "It still isn’t in tune." },
  postman: { name: "The postman", he: "He", who: "Snowed in since Tuesday. Rather enjoying it.", dead: "Return to sender." } };
// Bots, arguing. n is who they mean. Only ever things that everybody could have seen.
const WHY = {
  floorboards: n => [`${n} was creeping about every time he woke up.`, `Did ${n} even try to stop?`, `Heavy feet, ${n}. Very heavy feet.`],
  bury: n => [`${n}’s lantern was wrong. Fog, was it?`, `${n} sent us the wrong way.`, `I dug where I did because of ${n}.`],
  carving: n => [`Look at the size of what ${n} cut.`, `Has ${n} ever seen an ounce?`, `${n} had one job and a knife.`],
  gut: n => [`I don’t like the look of ${n}.`, `${n} has gone very quiet.`, `It’s ${n}. I can feel it.`, `I wouldn’t turn my back on ${n}.`, `Look at ${n}. That’s a guilty face.`] };
const said = (s, name) => { const l = (WHY[s.why] || WHY.gut)(name); return l[s.i % l.length]; };
const HELP = {
  wait: "One of you is the killer. You all play together, and the killer secretly tries to ruin it. The TV will tell you when it’s time to do something.",
  mini: "Play well together and somebody’s life is saved. The killer wants it to go wrong, without getting noticed.",
  talk: "Somebody might have spoiled that on purpose, or it might have been bad luck. Say who you think it was, and why.",
  vote: "If more than half of you pick the same person, they have to show who they are. If it’s the killer, they’re caught, and somebody else secretly picks up the knife." };
root.KnifeWords = { TITLE, STAFF, WHY, said, HELP };
})(typeof window === "undefined" ? module.exports : window);
