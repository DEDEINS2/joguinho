/* =====================================================================
   js/audio.js  (D)  N.Audio: música + efeitos chiptune gerados por código
   ---------------------------------------------------------------------
   N.Audio.music('vila')   trilha de caixinha de música (WebAudio, original)
   N.Audio.music('amor')   "Amor e Fé" (mp3 do site principal)
   N.Audio.music(null)     silencia a música (com fade)
   N.Audio.sfx(name, opts) 'step'|'talk'|'open'|'star'|'purr'|'win'|'click'|'close'|'page'|'heart'
                           opts.pitch (multiplicador, ex. 1.2)
   N.Audio.mute(bool)      liga/desliga tudo (salvo em localStorage "neneins-som")
   N.Audio.isMuted()  N.Audio.toggle()  N.Audio.unlock()
   Tudo só começa depois do 1º gesto (toque/clique/tecla). Pausa com a aba escondida.
   ===================================================================== */
(function () {
  'use strict';
  window.N = window.N || {};
  if (window.N.Audio) return;

  const AMOR_URL = 'https://dedeins2.github.io/assets/music/Hungria%20-%20Amor%20e%20F%C3%A9.mp3';
  const KEY = 'neneins-som';
  let muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) {}

  let ctx = null, master = null, musicBus = null, sfxBus = null, verb = null, verbSend = null;
  let unlocked = false;
  let wanted = null;         // música pedida ('vila' | 'amor' | null)
  let current = null;        // música tocando
  let amorEl = null, amorFade = null;
  const AMOR_VOL = 0.75;

  /* ---------- contexto ---------- */
  function build() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
    // reverb suave (impulso gerado): dá o ar de "noite" à caixinha de música
    verb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir;
    verbSend = ctx.createGain(); verbSend.gain.value = 0.32;
    verbSend.connect(verb); verb.connect(master);
    return true;
  }

  function unlock() {
    if (!build()) return;
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    if (!unlocked) {
      unlocked = true;
      // iOS: toca um buffer vazio dentro do gesto
      try { const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) {}
      if (wanted) { const w = wanted; wanted = null; music(w); }
    }
  }
  ['pointerdown', 'touchend', 'keydown', 'mousedown'].forEach(ev =>
    window.addEventListener(ev, unlock, { capture: true, passive: true }));

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      ctx.suspend().catch(() => {});
      if (amorEl && !amorEl.paused) { amorEl.pause(); amorEl._wasPlaying = true; }
    } else if (unlocked) {
      ctx.resume().catch(() => {});
      if (amorEl && amorEl._wasPlaying && current === 'amor') { amorEl._wasPlaying = false; amorEl.play().catch(() => {}); }
    }
  });

  /* ---------- notas ---------- */
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function hz(n) { // 'A4', 'Bb3'
    const m = /^([A-G][b#]?)(\d)$/.exec(n); if (!m) return 440;
    return 440 * Math.pow(2, (NOTE[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12);
  }

  // caixinha de música: seno + parcial inarmônico com ataque rápido e decaimento longo
  function bell(t, f, dur, vol, dest) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
    o1.type = 'sine'; o1.frequency.value = f;
    o2.type = 'sine'; o2.frequency.value = f * 4.01;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g2.gain.setValueAtTime(vol * 0.28, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.25, dur));
    o1.connect(g); o2.connect(g2); g2.connect(g);
    g.connect(dest); g.connect(verbSend);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  // baixo macio (triângulo filtrado)
  function soft(t, f, dur, vol, dest, type) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = type || 'triangle'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /* ---------- trilha 'vila' (melodia original) ----------
     F maior, 76 bpm, 16 compassos 3/4 (valsinha de caixinha de música).
     Cada compasso: [acorde, melodia como [nota, início em colcheias, duração em colcheias]] */
  const BPM = 76, EIGHTH = 60 / BPM / 2, BAR = EIGHTH * 6;
  const CH = {
    F: ['F2', 'C3', 'A3', 'C4'], Dm: ['D2', 'A2', 'F3', 'A3'], Bb: ['Bb1', 'F2', 'D3', 'F3'], C: ['C2', 'G2', 'E3', 'G3'],
    Am: ['A1', 'E2', 'C3', 'E3'], Gm: ['G1', 'D2', 'Bb2', 'D3'], C7: ['C2', 'G2', 'Bb2', 'E3'], Fmaj: ['F2', 'C3', 'E3', 'A3']
  };
  const SONG = [
    ['F',   [['C5', 0, 2], ['A4', 2, 1], ['C5', 3, 1], ['F5', 4, 2]]],
    ['Dm',  [['E5', 0, 3], ['D5', 3, 1], ['A4', 4, 2]]],
    ['Bb',  [['D5', 0, 2], ['F5', 2, 1], ['E5', 3, 1], ['D5', 4, 2]]],
    ['C',   [['C5', 0, 4], ['G4', 4, 2]]],
    ['F',   [['A4', 0, 2], ['C5', 2, 2], ['F5', 4, 1], ['G5', 5, 1]]],
    ['Am',  [['A5', 0, 3], ['G5', 3, 1], ['E5', 4, 2]]],
    ['Gm',  [['F5', 0, 2], ['D5', 2, 1], ['Bb4', 3, 1], ['D5', 4, 2]]],
    ['C7',  [['C5', 0, 6]]],
    ['Bb',  [['D5', 0, 1], ['F5', 1, 1], ['Bb5', 2, 2], ['A5', 4, 2]]],
    ['F',   [['A5', 0, 2], ['G5', 2, 1], ['F5', 3, 1], ['C5', 4, 2]]],
    ['Gm',  [['Bb4', 0, 2], ['D5', 2, 2], ['G5', 4, 2]]],
    ['C',   [['E5', 0, 3], ['F5', 3, 1], ['G5', 4, 2]]],
    ['Dm',  [['F5', 0, 2], ['E5', 2, 1], ['D5', 3, 1], ['A4', 4, 2]]],
    ['Bb',  [['Bb4', 0, 2], ['D5', 2, 2], ['F5', 4, 2]]],
    ['C7',  [['E5', 0, 2], ['G5', 2, 2], ['Bb4', 4, 2]]],
    ['Fmaj',[['A4', 0, 2], ['C5', 2, 1], ['E5', 3, 1], ['F5', 4, 2]]]
  ];
  let seqTimer = null, seqBar = 0, seqNext = 0, seqOut = null, seqLoop = 0;

  function scheduleBar(i, t) {
    const [chName, mel] = SONG[i % SONG.length];
    const ch = CH[chName], out = seqOut;
    // baixo no tempo 1, arpejo de caixinha nas colcheias 2..6
    soft(t, hz(ch[0]), BAR * 0.95, 0.16, out);
    const arp = [ch[1], ch[2], ch[3], ch[2], ch[1]];
    for (let k = 0; k < 5; k++) bell(t + EIGHTH * (k + 1), hz(arp[k]) * 2, 1.2, 0.045, out);
    // melodia (na 2ª volta uma oitava abaixo em alguns compassos, pra variar)
    const low = seqLoop % 2 === 1 && (i % 4 === 1 || i % 4 === 2);
    for (const [n, st, d] of mel) {
      let f = hz(n); if (low) f /= 2;
      bell(t + st * EIGHTH, f, Math.max(1.4, d * EIGHTH * 2.2), 0.13, out);
    }
  }
  function startVila() {
    if (seqTimer) return;
    seqOut = ctx.createGain(); seqOut.gain.value = 1; seqOut.connect(musicBus);
    seqBar = 0; seqLoop = 0; seqNext = ctx.currentTime + 0.12;
    seqTimer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      while (seqNext < ctx.currentTime + 0.4) {
        scheduleBar(seqBar, seqNext);
        seqNext += BAR; seqBar++;
        if (seqBar % SONG.length === 0) { seqLoop++; seqNext += EIGHTH * 2; }
      }
    }, 50);
  }
  function stopVila() {
    if (seqTimer) { clearInterval(seqTimer); seqTimer = null; }
    if (seqOut) { const o = seqOut; seqOut = null; setTimeout(() => { try { o.disconnect(); } catch (e) {} }, 2600); }
  }

  /* ---------- 'amor' (mp3) ---------- */
  function fadeAmor(to, ms, then) {
    if (!amorEl) return;
    if (amorFade) clearInterval(amorFade);
    const from = amorEl.volume, t0 = performance.now();
    amorFade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      amorEl.volume = Math.max(0, Math.min(1, from + (to - from) * k)) * (muted ? 0 : 1);
      if (k >= 1) { clearInterval(amorFade); amorFade = null; if (then) then(); }
    }, 40);
  }
  function startAmor() {
    if (!amorEl) {
      amorEl = new Audio();
      amorEl.crossOrigin = 'anonymous';
      amorEl.preload = 'auto';
      amorEl.loop = true;
      amorEl.src = AMOR_URL;
      amorEl.addEventListener('error', () => { /* sem rede: segue em silêncio */ });
    }
    amorEl.volume = 0;
    const p = amorEl.play(); if (p && p.catch) p.catch(() => {});
    fadeAmor(AMOR_VOL, 2500);
  }

  /* ---------- música (crossfade) ---------- */
  function music(name) {
    if (name === undefined) return current;
    if (!unlocked || !ctx) { wanted = name; return; }
    if (name === current) return;
    const t = ctx.currentTime, prev = current;
    current = name;
    if (prev === 'vila') {
      musicBus.gain.cancelScheduledValues(t);
      musicBus.gain.setValueAtTime(musicBus.gain.value, t);
      musicBus.gain.linearRampToValueAtTime(0, t + 1.6);
      setTimeout(() => { if (current !== 'vila') stopVila(); }, 1700);
    }
    if (prev === 'amor') fadeAmor(0, 1500, () => { if (current !== 'amor' && amorEl) amorEl.pause(); });
    if (name === 'vila') {
      if (seqTimer && prev !== 'vila') { stopVila(); }
      setTimeout(() => {
        if (current !== 'vila') return;
        startVila();
        const n = ctx.currentTime;
        musicBus.gain.cancelScheduledValues(n);
        musicBus.gain.setValueAtTime(musicBus.gain.value, n);
        musicBus.gain.linearRampToValueAtTime(0.9, n + 2.2);
      }, prev === 'vila' ? 0 : (prev ? 900 : 0));
    } else if (name === 'amor') {
      startAmor();
    }
  }

  /* ---------- efeitos ---------- */
  let lastStep = 0, noiseBuf = null;
  function noise() {
    if (noiseBuf) return noiseBuf;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function blip(t, f, dur, vol, type, f2) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxBus);
    o.start(t); o.stop(t + dur + 0.03);
    return g;
  }
  const SFX = {
    click(t, p) { blip(t, 880 * p, 0.05, 0.12, 'square'); blip(t + 0.03, 1320 * p, 0.05, 0.07, 'square'); },
    close(t, p) { blip(t, 990 * p, 0.06, 0.08, 'triangle', 660 * p); },
    page(t, p) {
      const s = ctx.createBufferSource(), g = ctx.createGain(), bp = ctx.createBiquadFilter();
      s.buffer = noise(); bp.type = 'bandpass'; bp.frequency.value = 2600 * p; bp.Q.value = 0.8;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      s.connect(bp); bp.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + 0.2);
    },
    talk(t, p) { blip(t, (520 + Math.random() * 60) * p, 0.045, 0.05, 'square'); },
    step(t, p) {
      const now = performance.now(); if (now - lastStep < 90) return; lastStep = now;
      const s = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      s.buffer = noise(); lp.type = 'lowpass'; lp.frequency.value = 700 * p;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      s.connect(lp); lp.connect(g); g.connect(sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
    },
    open(t, p) { ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => bell(t + i * 0.07, hz(n) * p, 0.9, 0.12, sfxBus)); },
    star(t, p) {
      ['E6', 'B6', 'E7'].forEach((n, i) => bell(t + i * 0.05, hz(n) * p, 1.1, 0.09, sfxBus));
      blip(t, 1500 * p, 0.25, 0.03, 'triangle', 3000 * p);
    },
    heart(t, p) { bell(t, hz('A5') * p, 0.6, 0.1, sfxBus); bell(t + 0.08, hz('D6') * p, 0.8, 0.09, sfxBus); },
    purr(t, p) {
      // ronronar: ruído grave modulado ~24 Hz
      const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      s.buffer = noise(); s.loop = true; lp.type = 'lowpass'; lp.frequency.value = 220 * p;
      lfo.frequency.value = 24; lg.gain.value = 0.5; am.gain.value = 0.5;
      lfo.connect(lg); lg.connect(am.gain);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.15);
      g.gain.setValueAtTime(0.5, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      s.connect(lp); lp.connect(am); am.connect(g); g.connect(sfxBus);
      s.start(t); lfo.start(t); s.stop(t + 1.5); lfo.stop(t + 1.5);
      bell(t + 0.2, hz('A5') * p, 0.5, 0.05, sfxBus);
    },
    win(t, p) {
      const seq = [['C5', 0], ['E5', 0.1], ['G5', 0.2], ['C6', 0.32], ['G5', 0.46], ['C6', 0.56], ['E6', 0.66]];
      seq.forEach(([n, d]) => { blip(t + d, hz(n) * p, 0.16, 0.06, 'square'); bell(t + d, hz(n) * p, 0.8, 0.08, sfxBus); });
    }
  };
  function sfx(name, opts) {
    if (!ctx || !unlocked || muted || ctx.state !== 'running') return;
    const fn = SFX[name]; if (!fn) return;
    const p = (opts && opts.pitch) || 1;
    try { fn(ctx.currentTime + 0.005, p); } catch (e) {}
  }

  /* ---------- mudo ---------- */
  function mute(v) {
    if (v === undefined) return muted;
    muted = !!v;
    try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) {}
    if (ctx) { const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(muted ? 0 : 1, t + 0.15); }
    if (amorEl) amorEl.volume = muted ? 0 : (current === 'amor' ? AMOR_VOL : 0);
    if (window.N.events && window.N.events.emit) window.N.events.emit('mute', muted);
    return muted;
  }

  window.N.Audio = {
    music, sfx, mute, unlock,
    isMuted: () => muted,
    toggle: () => mute(!muted),
    isUnlocked: () => unlocked,
    current: () => current
  };
})();
