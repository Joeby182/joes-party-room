/* "Who's Got the Knife?": what's said out loud. Words in [square brackets] are directions for the voice, and are never shown.
 * tools/knife-art/voices.py records them. Change a line here and it records that one again.
 * The rest of what the family and Miss Ledger say is already recorded for The Will (../thewill/lines.js): being caught, being picked, and
 * the name of each game. Names here must not be used there. No players' names, because these are recordings, and nothing that the TV isn't
 * already showing. She must never hint at whether a ruined game was the killer's doing. */
(function (root) {
"use strict";
// Being unmasked, and being innocent.
const LINES = {
  vivienne: { clean: ["[icy] I'd like an apology. And a gin."] }, gideon: { clean: ["[dry whisper] I told you. Nobody ever listens."] }, hester: { clean: ["[giggles] Not me! Not this time."] },
  rupert: { clean: ["[hoarse, relieved] For once in my life, I didn't do it."] }, cassius: { clean: ["[serene, smug] The innocent have nothing to fear. I did say."] }, ivy: { clean: ["[bright] No harm done! I've written down who said it."] },
  dolores: { clean: ["[booming] The spirits told you! You never listen!"] }, tommy: { clean: ["[shy, gentle] That's all right. I do look like that."] } };
const LEDGER = {
  "k-intro": ["One of you has a knife. You will play every game together, and that person will be trying to ruin it.", "Do well, and somebody lives. Do badly, and I shall need a mop."],
  "k-danger": ["Somebody in this house is in danger.", "Another life in your hands. I do wish it were not.", "Who is it tonight? Ah.", "Somebody else to save. Or not."],
  "k-check": ["Look at your phones. Show nobody."], "k-same": ["Look at your phones, please. All of you. Nothing may have changed.", "Phones, everybody. Faces like stone."],
  "k-fresh": ["Somebody else has picked up the knife. Look at your phones."],
  "k-saved": ["Saved. I am as surprised as you are.", "They live. How very unlike this family.", "Well done. One fewer to bury.", "Nobody died. I hardly know what to write down."],
  "k-dead": ["Dead. Was that bad luck, or bad company?", "Oh dear. Somebody will have to tell the agency.", "That went badly. Somebody here may be pleased.", "Dead. I am sure you all did your best. Nearly all."],
  "k-talk": ["Talk. Who was it?", "Did somebody do that on purpose? Discuss.", "Accuse each other. It is what you are good at.", "Look around. Somebody is a very good actor."],
  "k-vote": ["Vote. Who has the knife?", "Point the finger. More than half of you must agree."],
  "k-count": ["The votes, please."],
  "k-split": ["You cannot agree. So the knife stays where it is.", "Not enough of you agree. The killer must be delighted."],
  "k-wrong": ["Innocent. I do hope you feel dreadful.", "Innocent. The killer is still sitting there."], "k-right": ["Caught. I am almost impressed.", "Got them. Take the knife away. Carefully."],
  "k-last": ["This is the last one before dawn."], "k-truth": ["Dawn. Now, let us see who had the knife."], "k-end": ["That will be all. Do step over the staff on your way out."],
};
// How to play: a picture and a line each. Only ever shown when somebody asks for it. [picture, line]
const HOWTO = [
  ["../thewill/art/how-0", "It is a very long night at Gallows End, and one of you is the killer. Your phone will tell you if it is you. Tell nobody."],
  ["art/s-housemaid", "Every round, one of the staff is in danger. You all play a game together to save them. Do it well, and they live."],
  ["../thewill/art/how-11", "But the killer is playing too, and trying to ruin it without being noticed. Honest people make mistakes as well. So you can never be sure."],
  ["../thewill/art/how-8", "Then you argue. Who did that? Was it an accident? Say what you saw."],
  ["../gallowsend/art/cellar", "And you vote. If more than half of you pick the same person, they must show who they are."],
  ["../thewill/art/how-12", "Catch the killer, and somebody else secretly picks up the knife. It could be any of you. So nobody is ever out, and nobody is ever safe."],
  ["../thewill/art/how-15", "At dawn, you find out who had the knife, and when. You score for saving people and for spotting the killer. The killer scores for getting away with it."],
];
LEDGER["k-how"] = HOWTO.map(x => x[1]);
root.KnifeLines = { LINES, LEDGER, HOWTO };
})(typeof window === "undefined" ? module.exports : window);
