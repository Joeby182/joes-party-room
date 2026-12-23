/* The words a map uses. The rules are the same on every map; only what things are called, and their pictures, changes.
 * FairRules.dress("space") puts the Galaxy's words into ITEMS, SPACES, LENGTHS, AWARDS and WORDS, and dress("") puts the fair's back.
 * Loaded by the TV page and the phones, after rules.js. A new map adds its own entry to LOOKS. */
(function (root) {
"use strict";
const R = typeof module !== "undefined" && module.exports ? require("./rules.js") : root.FairRules;
R.WORDS = { join: "Join the fair", open: "Open the gates", joined: "has joined the fair", full: "The fair is full", isOpen: "The fair is open!", loading: "Setting up the fair…", hello: "Welcome to the fair!", booth: "ticket booth", booths: "a booth", Booth: "The booth is moving!", boothPic: "booth", passing: "as you go past",
  start: "Everyone starts here", startWhat: "Tap your phone to roll the dice, and collect tokens as you go.", moves: "Sell a ticket and that booth moves somewhere else.", bin: "Litter bin!", binned: "in the bin", double: "Token spaces and litter bins count double",
  slide: "Helter-skelter!", slid: "Down goes", wheel: "Big wheel!", stall: "Roll up, roll up!", tent: "Surprise tent!", balloon: "Up, up and away!", drum: "for the music", banana: "left a banana skin on the path. Mind your step!", slip: "banana skin", mallet: "bonked", fork: "pick a path on your phone.", closing: "Closing time!", closed: "Closing time" };
const LOOKS = {
  space: {
    ITEMS: {
      sauce: { name: "Rocket Fuel", pic: "gx-fuel" }, flake: { name: "Star Map", pic: "gx-starmap" }, balloon: { name: "UFO Taxi", pic: "gx-ufo", what: "Beam straight to the ticket planet." },
      banana: { name: "Space Slime", pic: "gx-goo", what: "Leave it here. The next to step in it slips and loses 5 tokens." }, mallet: { name: "Moon Mallet" }, hook: { name: "Alien Claw", pic: "claw_open", what: "Grab 6 tokens off another player." },
      cups: { name: "Teleporter", pic: "gx-porter" }, drum: { name: "Space Disco", pic: "gx-disco" }, duck: { name: "Space Duck", pic: "gx-duckbubble" },
    },
    SPACES: { bin: { name: "Black hole" }, helter: { name: "Wormhole", what: "Fall through to another world" }, wheel: { name: "Spinning planets" }, stall: { name: "Market moon" }, tent: { name: "Crashed UFO" }, rocket: { name: "Rocket stop" } },
    LENGTHS: { short: { name: "Quick orbit" }, standard: { name: "Afternoon out" }, long: { name: "Light years" } },
    AWARDS: { wins: { name: "Champion of the Universe" }, earned: { name: "Token Tycoon" }, steps: { name: "Space Cadet", why: "travelled the furthest" }, bins: { name: "Lost in Space", why: "fell in the most black holes", unit: "black hole" }, used: { name: "Bag of Tricks" }, tents: { name: "Curious Creature", why: "looked in the most crashed UFOs", unit: "UFO" } },
    WORDS: { join: "Join the crew", open: "Blast off!", joined: "has beamed aboard", full: "The rocket is full", isOpen: "Room for one more!", loading: "Fuelling the rocket…", hello: "Welcome to the galaxy!", booth: "ticket planet", booths: "a ticket planet", Booth: "The ticket planet is moving!", boothPic: "gx-ticketplanet",
      start: "Everyone starts on Sugar Rush", startWhat: "Tap your phone to roll the dice. At a rocket, stay where you are or blast off to another world.", moves: "Sell a ticket and that planet floats off somewhere else.", bin: "Black hole!", binned: "down the black hole", double: "Token spaces and black holes count double",
      slide: "Wormhole!", slid: "In goes", wheel: "Spinning planets!", stall: "Welcome to the market moon!", tent: "Crashed UFO!", balloon: "Beam me up!", banana: "left a puddle of slime on the path. Mind your step!", slip: "space slime", fork: "stay on this world, or blast off to the next?", closing: "Time to head home!", closed: "Heading home" },
    // In the same order as TENT in rules.js, where what each one does is.
    TENT: [["The aliens lost a purse and you handed it in. Here's a reward!", "ticket"], ["You found the UFO's petty cash. You're in the money!", "token"], ["No gravity in here! Your tokens have floated off.", "token"], ["You bought everybody an ice cream. Lovely gesture!", "cone"], ["It's your birthday on this planet! Everybody gives you 2 tokens.", "mystery"], ["Free tokens for everyone! Compliments of the galaxy.", "coin_200"],
      ["You won a goldfish in a space helmet. You swapped it for something useful.", "pz_fish"], ["A space duck follows you out of the UFO.", "gx-duckbubble"], ["Half-price voucher! Your next golden ticket costs half.", "ticket"], ["Two for one! You'll roll two dice next turn.", "gx-fuel"], ["Something in there is hungry. Run forward 4 spaces!", "x-slime_pink"], ["The ticket planet has shut. It's opening somewhere else!", "gx-ticketplanet"],
      ["A space cat ran off with one of your items.", "x-spacecat"], ["Tractor beam! You came out with someone else's tokens.", "gx-ufo"], ["Lost little alien! You carried it all the way back to the start.", "pl_alien"], ["The fruit machine paid out! The player in last place gets 8.", "disc_gold"]],
  },
};
const plain = {}; let on = "";
const table = k => k === "AWARDS" ? Object.fromEntries(R.AWARDS.map(a => [a.id, a])) : R[k];
R.dress = (theme = "") => {
  if (theme === on) return; if (!plain.ITEMS) ["ITEMS", "SPACES", "LENGTHS", "AWARDS", "WORDS"].forEach(k => { plain[k] = JSON.parse(JSON.stringify(table(k))); });
  on = LOOKS[theme] ? theme : ""; const L = LOOKS[on] || {}; Object.keys(plain).forEach(k => { const t = table(k), n = L[k] || {}; Object.keys(plain[k]).forEach(q => { if (k === "WORDS") t[q] = n[q] == null ? plain[k][q] : n[q]; else Object.assign(t[q], plain[k][q], n[q]); }); }); R.tents = L.TENT || null;
};
})(typeof window !== "undefined" ? window : globalThis);
