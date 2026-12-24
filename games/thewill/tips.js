/* The short explanations shown the first time each part of the night comes up. solo: on one phone (solo.html), where they may know
 * whether you're the killer. tv: in front of everybody, so they must be the same whoever the killer is. pic: a How to play painting. */
(root => {
"use strict";
const solo = { // each may look at V, the public view, and at whether you're the killer
  card: (V, k) => ["Who are you?", `<p>${k ? "<b>You killed Mortimer.</b> Don’t get found out, and you’ll be paid extra at dawn." : "You didn’t kill Mortimer. <b>One of the others did</b>, and it’s worth £2,000 to name them at dawn."}</p><p>Now pick a wish. If it comes true by dawn, that’s £5,000. The richest person at dawn wins.</p>`],
  where: () => ["Pick a room", "<p>Bright rooms have a prize in them: cash, a wax seal worth £3,000, an heirloom, or a clue to who the killer is.</p><p>If you’re <b>alone</b> in the room, it’s yours. If somebody else turns up, you’ll have to share it or fight over it.</p>"],
  haunt: () => ["You’re a ghost", "<p>You still play, and you can still win. Pick somebody to haunt. You take <b>half</b> of whatever they make this hour.</p>"],
  talk: () => ["Somebody else is here", "<p>With real people, this is when you’d talk them round, or lie to them. Bots don’t talk, so you can give them money, show them a clue, or just tap Done.</p>"],
  choose: () => ["Share, steal or snoop?", "<p><b>Share</b> splits the prize.</p><p><b>Steal</b> takes it all. If two of you steal, nobody gets it.</p><p><b>Snoop</b> gives up the prize, but you learn somebody’s dirty secret, to blackmail them with.</p>"],
  post: () => ["Blackmail", "<p>You know a dirty secret. Send a letter, and they must pay you £2,000 or have it read out to everybody.</p><p>They won’t be told it was you, but if they guess right, <b>you</b> pay them.</p><p>A secret is only good for blackmail. It’s the <b>clues</b> that lead to the killer.</p>"],
  reply: () => ["You’ve got a letter", "<p>Somebody knows your secret. <b>Pay</b> and it goes away. <b>Refuse</b> and it’s read out, and you lose a wax seal. Or <b>name</b> who you think sent it. If you’re right, they pay you.</p>"],
  name: (V, k) => ["The lights go out", `<p>${k ? "You’re the killer, so the name you pick is <b>who you attack</b>. You take money from them if they die." : "Everybody picks a name. Yours is only a guess at who the killer is. The killer is picking <b>who to attack</b>."}</p><p>Next, a light comes up. Keep your finger on it as it drifts. If you’re the one being attacked, a steady finger can save you.</p>`],
  mgpick: () => ["A little game", "<p>Everybody plays. The winner gets two wax seals, worth £6,000, and second gets one.</p><p>You’ll be shown how it works first.</p>"],
  inquest: () => ["The inquest", "<p>The TV shows who was close enough to have done it. <b>The killer is always one of them</b>, so remember the names.</p>"],
  vote: (V, k) => ["Who did it?", `<p>${k ? "Vote for somebody else, and hope the others do too. If you don’t get the most votes, you get away with it." : "If the killer gets the most votes, they’re cut out of the will, and you make £2,000 if you named them. Your clues are in Your pocket."}</p>`],
  unmask: () => ["Dawn", "<p>Miss Ledger counts the votes, then everybody’s money: cash, wax seals, heirlooms and wishes. Heirlooms might be worth a fortune, or nothing at all.</p>"],
};
const tv = {
  card: { pic: 1, h: "How to win", b: ["<b>Be the richest at dawn.</b> Cash, wax seals at £3,000 each, heirlooms, and a secret wish worth £5,000 all count.", "Your phone tells you if you’re the killer. If you are, don’t get caught. If you’re not, naming the killer at dawn pays you £2,000."] },
  where: { pic: 5, h: "Pick a room", b: ["The die says how many doors you can go through. Bright rooms have a prize in them.", "<b>On your own, you keep it all.</b> If somebody else turns up, you share it or fight over it."] },
  haunt: { pic: 14, h: "The dead play on", b: ["A ghost can go anywhere, and can still win.", "Each hour they pick somebody to haunt from whoever is in the room they land in, and take <b>half</b> of what that person makes."] },
  talk: { pic: 6, h: "Time to talk", b: ["Two of you want the same prize. Talk about it <b>out loud</b>, before you each choose in secret what to do.", "Promise anything you like. Nobody has to keep it."] },
  choose: { pic: 7, h: "Share, steal or snoop", b: ["<b>Share</b> splits it with anybody else who shares.", "<b>Steal</b> takes it all, but if two people steal, nobody gets it.", "<b>Snoop</b> gives it up to learn somebody’s dirty secret, for blackmail."] },
  post: { pic: 9, h: "Blackmail", b: ["If you’ve snooped on somebody, you can write to them now and demand £2,000.", "If they work out it was you, <b>you</b> pay them."] },
  reply: { pic: 8, h: "The post has come", b: ["If you’ve got a letter, you can <b>pay</b> £2,000, or <b>refuse</b>. Then your secret is read out and you lose a wax seal.", "Or <b>name</b> who sent it. If you’re right, they pay you. If you’re wrong, it’s read out."] },
  dark: { pic: 12, h: "The lights go out", b: ["Everybody picks a name on their phone, in silence. The killer is picking <b>who to attack</b>. Everybody else is only guessing who the killer is.", "Then keep your finger on the light. If you’re attacked, a steady finger can save you."] },
  mgpick: { pic: 11, h: "A little game", b: ["Everybody plays. <b>First gets two wax seals</b>, worth £6,000. Second gets one.", "You’ll be shown how it works first."] },
  inquest: { pic: 13, h: "The inquest", b: ["These are the people who were close enough to have done it. <b>The killer is always one of them.</b>", "Ask them what they were doing there, and remember the names."] },
  vote: { pic: 15, h: "Name the killer", b: ["If the killer gets the most votes, they lose all their wax seals, and everybody who named them gets £2,000.", "<b>If not, they get away with it</b>, and get two more seals. Your clues are in Your pocket."] },
};
root.WillTips = { solo, tv };
})(typeof window === "undefined" ? module.exports : window);
