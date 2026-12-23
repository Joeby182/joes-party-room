/* Shared sound player for the TV pages: recorded effects, announcer lines and background ambience.
 *
 *   const snd = PartyAudio.create({ pack: "derby", ctx: ac, on: () => soundOn, synth: SFX, map: { ding: "right" } });
 *   snd.fx("cheer");  snd.say("win", { p: 3 });  snd.ambience("seaside");
 *   snd.layer("stadium-roar", .4);   // a loop whose loudness the game changes as it goes; several can play at once, 0 fades it out
 *   const l = snd.line("sure"); if (l) { bubble(l.text); snd.say("sure", { n: l.n }); }   // words on screen too
 *
 * voice: false makes a game effects only: no announcer, and the sound button is just on and off.
 * sounds/manifest.json lists the files. A sound that is missing or hasn't loaded falls back to the
 * game's own synthesised one (synth), and a missing announcer line is simply not said, so a game
 * never waits for a sound. ctx() returns the game's AudioContext (or null before the first tap).
 */
(function () {
  "use strict";
  const here = document.currentScript && document.currentScript.src;
  const BASE = new URL("../sounds/", here || location.href).href;
  const VKEY = "pr.announcer";
  // iPad and iPhone: play even when the device is switched to silent.
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {}

  // Browsers keep a page silent until someone taps it, and a finger only counts when it lifts off, not when it
  // lands. iPads also stop the sound after a call, Siri or a switch to another app (state "interrupted").
  // So every AudioContext made after this file loads is noted here, and any that isn't running is started
  // again on each tap, click or key press, and when the page comes back into view.
  const contexts = new Set(), players = new Set(), Native = window.AudioContext || window.webkitAudioContext;
  const GESTURES = ["pointerup", "touchend", "click", "keydown"];
  let touchedAt = -1e9;
  const started = () => players.forEach(p => p());
  if (Native) try {
    window.AudioContext = class extends Native {
      constructor(...a) { super(...a); contexts.add(this); this.addEventListener("statechange", () => { if (this.state === "running") started(); }); }
    };
  } catch (_) {}
  function wake() {
    contexts.forEach(c => {
      if (c.state === "closed") contexts.delete(c);
      else if (c.state !== "running") try { const p = c.resume(); if (p) p.catch(() => {}); } catch (_) {}
    });
  }
  GESTURES.forEach(e => addEventListener(e, () => { touchedAt = performance.now(); wake(); }, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") wake(); });
  addEventListener("pageshow", wake);
  // Just after a tap the sound can take a moment to start: a line said on that tap waits for it.
  async function starting(c) {
    while (c && c.state !== "running" && performance.now() - touchedAt < 1000) await new Promise(r => setTimeout(r, 40));
  }

  let manifestP = null;
  const manifest = () => manifestP || (manifestP = fetch(BASE + "manifest.json", { cache: "no-cache" })
    .then(r => r.ok ? r.json() : null).catch(() => null));

  function create({ pack, ctx, on, synth, map, voice = true }) {
    let M = null, voiceOn = true, chain = null, current = null, amb = null, lastSaid = 0, waiting = null;
    try { voiceOn = voice && localStorage.getItem(VKEY) !== "off"; } catch (_) { voiceOn = voice; }
    const raw = new Map(), decoded = new Map(), bags = {}, packs = [pack];

    const load = f => {
      if (!raw.has(f)) raw.set(f, fetch(BASE + f).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { raw.delete(f); return null; }));
      return raw.get(f);
    };
    const decode = (c, buf) => new Promise((res, rej) => { const p = c.decodeAudioData(buf.slice(0), res, rej); if (p && p.catch) p.catch(rej); });
    function buffer(c, f, keep) {
      if (decoded.has(f)) return decoded.get(f);
      const p = load(f).then(b => b && decode(c, b)).catch(() => null).then(b => { if (!b || !keep) decoded.delete(f); else decoded.set(f, b); return b; });
      if (keep) decoded.set(f, p);
      return p;
    }
    // Voices sit on top: effects and ambience dip while someone is talking, and a limiter stops pile-ups.
    function out(c) {
      if (chain && chain.c === c) return chain;
      const lim = c.createDynamicsCompressor();
      lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2;
      lim.connect(c.destination);
      const bus = () => { const g = c.createGain(); g.connect(lim); return g; };
      return chain = { c, fx: bus(), voice: bus(), amb: bus() };
    }
    const ready = () => { if (!on()) return null; const c = ctx(); return c && c.state === "running" ? c : null; };
    const ramp = (param, c, v, s) => { param.cancelScheduledValues(c.currentTime); param.setTargetAtTime(v, c.currentTime, s / 3); };

    // A shuffled bag for each cue, so a line doesn't come round again until the others have been used.
    function draw(key, list) {
      let b = bags[key];
      if (!b || !b.left.length) {
        const left = list.slice();
        for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
        if (b && left.length > 1 && left[left.length - 1] === b.last) left.unshift(left.pop());
        b = bags[key] = { left, last: null };
      }
      return b.last = b.left.pop();
    }

    // Returns true if the recorded effect plays, so the caller knows whether it needs the synthesised one.
    function fx(name, o = {}) {
      const def = M && M.fx[name], c = def && ready();
      if (!c) return false;
      const file = draw("fx:" + name, def.files), got = decoded.get(file);
      if (!got || got.then) { buffer(c, file, true); return false; }
      const s = c.createBufferSource(), g = c.createGain(), wob = def.wobble || 0;
      s.buffer = got; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * wob);
      g.gain.value = (o.vol == null ? 1 : o.vol) * (def.vol == null ? 1 : def.vol);
      s.connect(g); g.connect(out(c).fx); s.start(c.currentTime + (o.delay || 0) / 1000);
      return true;
    }

    // Picks a line for a game that also shows the words on screen (characters marked "captions" in
    // tools/sounds): { n, text }. Pass n on to say() so the voice matches the words. Works with the sound off.
    function line(cue) {
      const list = M && M.text && M.text[pack] && M.text[pack][cue];
      if (!list || !list.length) return null;
      const n = draw("t:" + cue, list.map((_, i) => i));
      return { n, text: list[n] };
    }

    // p: 1 = chatter, 2 = part of the game, 3 = big moment. A line cuts off one of the same or lower p.
    // Chatter keeps quiet if anything was said in the last few seconds.
    async function say(cue, o = {}) {
      const p = o.p || 2;
      if (!voiceOn || !M || (o.chance != null && Math.random() > o.chance)) return;
      const lines = M.voice[pack] && M.voice[pack][cue];
      if (!lines || !lines.length) return;
      if (waiting && waiting.p > p) return;
      const mine = waiting = { p };
      const drop = () => { if (waiting === mine) waiting = null; };
      if (o.delay) await new Promise(r => setTimeout(r, o.delay));
      if (on()) await starting(ctx());
      let c = ready();
      if (waiting !== mine) return;
      if (!c || !voiceOn || (current && current.p > p) || (p === 1 && (current || Date.now() - lastSaid < 5000))) return drop();
      const b = await buffer(c, o.n != null && lines[o.n] || draw("v:" + cue, lines), false);
      c = ready();
      if (waiting !== mine) return;
      drop();
      if (!b || !c || !voiceOn || (current && current.p > p)) return;
      hush();
      const ch = out(c), s = c.createBufferSource(), g = c.createGain(), me = current = { s, g, p, c };
      s.buffer = b; g.gain.value = 1; s.connect(g); g.connect(ch.voice);
      ramp(ch.fx.gain, c, .55, .15); ramp(ch.amb.gain, c, .35, .15);
      s.onended = () => {
        lastSaid = Date.now();
        if (current !== me) return;
        current = null; ramp(ch.fx.gain, c, 1, .4); ramp(ch.amb.gain, c, 1, .6);
      };
      s.start();
      if (o.onStart) o.onStart(b.duration * 1000);
    }
    function hush() {
      if (!current) return;
      const { s, g, c } = current; current = null;
      ramp(g.gain, c, 0, .08); try { s.stop(c.currentTime + .1); } catch (_) {}
      const ch = out(c); ramp(ch.fx.gain, c, 1, .2); ramp(ch.amb.gain, c, 1, .3);
    }

    let wantAmb = null;
    async function ambience(name) {
      wantAmb = name;
      if (amb && (amb.name !== name || !on())) { const a = amb; amb = null; ramp(a.g.gain, a.c, 0, .8); try { a.s.stop(a.c.currentTime + 1); } catch (_) {} }
      const def = name && M && M.fx[name], c = def && ready();
      if (!c || amb) return;
      const b = await buffer(c, def.files[0], false);
      if (!b || amb || wantAmb !== name || !ready()) return;
      const s = c.createBufferSource(), g = c.createGain();
      s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out(c).amb); s.start();
      ramp(g.gain, c, def.vol == null ? .3 : def.vol, 1.5);
      amb = { name, s, g, c };
    }
    // Loops that run together at whatever loudness the game asks for, so a crowd can build up.
    const layers = {}, relayer = () => Object.keys(layers).forEach(n => layer(n, layers[n].want));
    async function layer(name, vol) {
      const L = layers[name] || (layers[name] = {}); L.want = vol;
      const def = M && M.fx[name], level = () => on() ? L.want * (def.vol == null ? 1 : def.vol) : 0;
      if (!def) return;
      if (L.g) return ramp(L.g.gain, L.c, level(), .8);
      const c = ready();
      if (!c || !vol || L.busy) return;
      L.busy = true; const b = await buffer(c, def.files[0], false); L.busy = false;
      if (!b) return;
      const s = c.createBufferSource(), g = c.createGain();
      s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out(c).amb); s.start();
      L.g = g; L.c = c; ramp(g.gain, c, level(), .8);
    }
    const refresh = () => { if (!on()) { waiting = null; hush(); } ambience(wantAmb); relayer(); };

    // One button steps through: everything, effects only, off. Without an announcer it is just on and off.
    function cycle(setOn) {
      const isOn = on();
      if (!voice) { setOn(!isOn); return refresh(); }
      if (isOn && voiceOn) voiceOn = false;
      else if (isOn) setOn(false);
      else { voiceOn = true; setOn(true); }
      try { localStorage.setItem(VKEY, voiceOn ? "on" : "off"); } catch (_) {}
      if (!voiceOn) { waiting = null; hush(); }
      refresh();
    }
    const label = () => !on() ? "Sound: off" : voiceOn || !voice ? "Sound: on" : "Sound: no announcer";

    // Swap the game's synthesised effects for the recorded ones, keeping the originals as the fallback.
    if (synth && map) Object.keys(map).forEach(k => {
      const old = synth[k], m = [].concat(map[k]);
      synth[k] = (...a) => { const ok = m.map(x => typeof x === "string" ? fx(x) : fx(x.fx, x)); if (!ok[0] && old) old(...a); };
    });

    const effects = () => packs.flatMap(p => (M.packs && M.packs[p]) || []).flatMap(n => M.fx[n] ? M.fx[n].files : []);
    // Another pack's effects as well, for a game that changes scene.
    function also(name) { if (packs.includes(name)) return; packs.push(name); if (M) Promise.all(effects().map(load)).then(warm); }
    manifest().then(async m => {
      if (!m) return;
      M = m;
      await Promise.all(effects().map(load));
      warm();
      // The announcer's lines come in after, a few at a time, so they don't slow the game down.
      const lines = Object.values((voice && m.voice[pack]) || {}).flat();
      const next = async () => { while (lines.length) await load(lines.shift()); };
      next(); next(); next();
    });
    // Effects are decoded as soon as the browser allows sound, so the first one is on time. Tunes and other long loops aren't: each is
    // several MB once decoded, which a TV stick can't spare for ones that aren't playing. ambience() and layer() decode those when wanted.
    const LONG = 150e3;
    function warm() {
      const c = ready(); if (!c || !M) return;
      effects().forEach(f => load(f).then(b => { if (b && b.byteLength < LONG) buffer(c, f, true); }));
      if (wantAmb && !amb) ambience(wantAmb);
      relayer();
    }
    players.add(warm);
    // On the tap itself, so the game's AudioContext is made (or restarted) while the browser allows it.
    GESTURES.forEach(e => addEventListener(e, () => { if (on()) ctx(); setTimeout(warm, 250); }, { passive: true }));

    return { fx, say, line, hush, ambience, layer, also, refresh, cycle, label };
  }
  window.PartyAudio = { create };
})();
