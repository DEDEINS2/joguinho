/* core.js (A) — namespace, state, save/load, game boot.
 * Everything registers into window.N. Scene classes are pushed into N.scenes (any order);
 * N.boot() instantiates them, puts 'boot' first and fills any missing core scene with a small stub
 * so the game always runs while other parts are being built.
 */
(function () {
  'use strict';
  var KEY = 'neneins-jogo';

  function freshState() {
    return { visited: {}, done: {}, mem: {}, petCount: 0, chapter: 0, pos: null, journal: [], t: 0 };
  }

  var N = window.N = window.N || {};
  /* Altura fixa 270; a LARGURA acompanha o formato da tela (sempre deitada), pra preencher celulares
     compridos (20:9 -> ~600) sem faixas. 16:9 continua 480. Mínimo 480 (telas mais quadradas ganham
     faixa em cima/embaixo), máximo 640. Calculado uma vez no início (usa a tela física, não a janela,
     pra já valer quando entrar em tela cheia). Todo código deve usar N.W, nunca 480 fixo. */
  N.H = 270; N.TILE = 16;
  N.calcWidth = function () {
    var w = window.innerWidth, h = window.innerHeight;
    if (N.isTouch && window.screen && screen.width && screen.height) { w = screen.width; h = screen.height; }
    var ar = Math.max(w, h) / Math.max(1, Math.min(w, h));
    var W = Math.round(N.H * ar / 2) * 2;
    return Math.max(480, Math.min(640, W));
  };
  N.W = 480;
  N.VERSION = 1;
  N.state = freshState();
  N.events = new Phaser.Events.EventEmitter();
  N.scenes = N.scenes || [];
  N.reducedMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  N.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

  N.save = function () {
    try { N.state.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(N.state)); return true; } catch (e) { return false; }
  };
  N.load = function () {
    try {
      var raw = localStorage.getItem(KEY); if (!raw) return false;
      var s = JSON.parse(raw); var f = freshState();
      for (var k in f) if (s[k] !== undefined) f[k] = s[k];
      N.state = f; return true;
    } catch (e) { return false; }
  };
  N.hasSave = function () {
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return !!(s && (Object.keys(s.done || {}).length || s.pos)); } catch (e) { return false; }
  };
  N.reset = function () { N.state = freshState(); try { localStorage.removeItem(KEY); } catch (e) {} };
  N.load();

  /* Controls contract (D replaces/fills it; this default keeps keyboard-free code from crashing). */
  N.Controls = N.Controls || { x: 0, y: 0, action: false, pause: false };

  /* Tela cheia: entra ao começar o jogo (precisa de clique/tecla), tecla F alterna. */
  N.isFullscreen = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
  var fsPending = false;
  N.enterFullscreen = function () {
    if (N.isFullscreen()) return;
    var el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!rq || fsPending) return;                      // iPhone: sem suporte, segue normal
    try {
      var r = rq.call(el, { navigationUI: 'hide' });
      if (r && r.then) { fsPending = true; setTimeout(function () { fsPending = false; }, 400); }
      if (r && r.then) r.then(function () { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} }, function () {});
    } catch (e) {}
  };
  N.exitFullscreen = function () { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex && N.isFullscreen()) try { ex.call(document); } catch (e) {} };
  N.toggleFullscreen = function () { if (N.isFullscreen()) N.exitFullscreen(); else N.enterFullscreen(); };
  /* Celular: o 1º toque em qualquer lugar (título, "gire o celular"...) já entra em tela cheia,
     e se sair sem querer (gesto de voltar), o próximo toque volta. No computador, o 1º clique entra;
     se a pessoa sair de propósito (Esc/F), respeita. Navegador exige gesto: touchend/pointerup/click. */
  var fsDesktopDone = false;
  N.isStandalone = function () {
    return !!((window.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches)) || navigator.standalone);
  };
  function fsGesture() {
    if (N.isFullscreen() || N.isStandalone()) return;
    if (N.isTouch) { N.enterFullscreen(); return; }
    if (!fsDesktopDone) { fsDesktopDone = true; N.enterFullscreen(); }
  }
  ['touchend', 'pointerup', 'click'].forEach(function (ev) { document.addEventListener(ev, fsGesture, true); });
  document.addEventListener('keydown', function (e) { if (e.code !== 'KeyF' && e.code !== 'Escape') fsGesture(); }, true);

  window.addEventListener('keydown', function (e) {
    if (e.code === 'KeyF' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) N.toggleFullscreen();
  });

  /* Is the portrait "gire o celular" overlay showing? */
  N.isPortraitBlocked = function () {
    var el = document.getElementById('rotate');
    return !!(el && getComputedStyle(el).display !== 'none');
  };

  window.addEventListener('blur', function () {
    N.Controls.x = 0; N.Controls.y = 0; N.Controls.action = false;
    N.events.emit('blur'); N.save();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { N.Controls.x = 0; N.Controls.y = 0; N.events.emit('blur'); N.save(); }
  });

  /* ---------------- boot ---------------- */
  N.boot = function () {
    if (N.game) return;
    try { N.W = N.calcWidth(); } catch (e) { N.W = 480; }
    var stub = N.Stub;
    if (!N.Sprites) N.Sprites = stub.Sprites;
    if (!N.STORY) N.STORY = stub.STORY;
    if (!N.Audio) N.Audio = stub.Audio;

    var list = [], keys = {};
    N.scenes.forEach(function (S) {
      try {
        var inst = (typeof S === 'function') ? new S() : S;
        var k = inst.sys && inst.sys.settings && inst.sys.settings.key;
        if (!k || keys[k]) return;
        keys[k] = 1; list.push(inst);
      } catch (e) { console.warn('scene failed', e); }
    });
    ['boot', 'title', 'world', 'ui', 'ending'].forEach(function (k) {
      if (!keys[k] && stub.scenes[k]) { list.push(new stub.scenes[k]()); keys[k] = 1; }
    });
    list.sort(function (a, b) { return (a.sys.settings.key === 'boot' ? -1 : 0) - (b.sys.settings.key === 'boot' ? -1 : 0); });

    N.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      width: N.W, height: N.H,
      backgroundColor: '#081634',
      pixelArt: true, roundPixels: true,
      render: { antialias: false, powerPreference: 'high-performance', batchSize: 4096 },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      input: { activePointers: 3 },
      fps: { target: 60, smoothStep: true },
      disableContextMenu: true,
      scene: list
    });
    N.game.events.once('ready', function () {
      watchGL();
      var b = document.getElementById('boot');
      if (b) { b.classList.add('gone'); setTimeout(function () { b.remove(); }, 600); }
    });
  };

  /* Celular: o WebGL pode perder o contexto (trocar de app, print, tela cheia, pouca memória) e a tela
     fica azul vazia. Quando o contexto volta, avisa as cenas ('gl-restored') para redesenharem o que
     estava em RenderTexture. Se não voltar em ~3s com a página visível, salva e recarrega. */
  function watchGL() {
    var r = N.game && N.game.renderer, cv = N.game && N.game.canvas;
    if (!r || !r.gl || !cv) return;
    N.glLostAt = 0;
    cv.addEventListener('webglcontextlost', function () { N.glLostAt = Date.now(); N.save(); }, false);
    cv.addEventListener('webglcontextrestored', function () {
      N.glLostAt = 0;
      setTimeout(function () { try { N.events.emit('gl-restored'); } catch (e) { console.error(e); } }, 60);
    }, false);
    setInterval(function () {
      if (!N.glLostAt || document.hidden) { if (N.glLostAt && document.hidden) N.glLostAt = Date.now(); return; }
      var lost = false; try { lost = r.gl.isContextLost(); } catch (e) { lost = true; }
      if (!lost) { N.glLostAt = 0; return; }
      if (Date.now() - N.glLostAt > 3000) { N.glLostAt = 0; N.save(); location.reload(); }
    }, 1000);
  }

  /* ---------------- small helpers ---------------- */
  N.util = {
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    dist: function (ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); },
    rng: function (seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  };

  /* =====================================================================
   * STUBS — used only when another agent's file is missing.
   * ===================================================================== */
  var Stub = N.Stub = { scenes: {} };

  Stub.Sprites = {
    T: { grass: 0, grass2: 1, flowers: 2, path: 3, water: 4, bridge: 5, wall: 6, roof: 7, tree: 8, cypress: 9, sand: 10, stone: 11, hill: 12, fence: 13, bush: 14, window: 15 },
    make: function (scene) {
      var tx = scene.textures; if (tx.exists('tiles')) return;
      var cols = ['#1f4f5a', '#23586a', '#2b5e5a', '#c9a65a', '#1d3f8c', '#8a5a2b', '#4d5f86', '#2c3f7a', '#123b34', '#0b2a22', '#d8c48a', '#6e7895', '#244a4a', '#7a5634', '#1a463c', '#f2c14e'];
      var c = tx.createCanvas('tiles', 16 * cols.length, 16), g = c.getContext();
      cols.forEach(function (col, i) { g.fillStyle = col; g.fillRect(i * 16, 0, 16, 16); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(i * 16 + 3, 4, 2, 2); g.fillRect(i * 16 + 10, 11, 2, 2); c.add(i, 0, i * 16, 0, 16, 16); });
      c.refresh();
      function sheet(key, w, h, body, hair) {
        var s = tx.createCanvas(key, w * 4, h * 4), x = s.getContext();
        for (var r = 0; r < 4; r++) for (var f = 0; f < 4; f++) {
          var ox = f * w, oy = r * h, bob = (f % 2) ? 1 : 0;
          x.fillStyle = body; x.fillRect(ox + 4, oy + h * 0.45 + bob, w - 8, h * 0.45);
          x.fillStyle = '#f0c8a0'; x.fillRect(ox + 4, oy + 3 + bob, w - 8, h * 0.38);
          x.fillStyle = hair; x.fillRect(ox + 3, oy + 2 + bob, w - 6, 4);
          if (r === 0) { x.fillStyle = '#222'; x.fillRect(ox + 6, oy + 8 + bob, 1, 2); x.fillRect(ox + w - 7, oy + 8 + bob, 1, 2); }
          s.add(r * 4 + f, 0, ox, oy, w, h);
        }
        s.refresh();
        ['down', 'left', 'right', 'up'].forEach(function (d, r) {
          scene.anims.create({ key: key + '-walk-' + d, frames: scene.anims.generateFrameNumbers(key, { frames: [r * 4, r * 4 + 1, r * 4 + 2, r * 4 + 3] }), frameRate: 8, repeat: -1 });
          scene.anims.create({ key: key + '-idle-' + d, frames: [{ key: key, frame: r * 4 }], frameRate: 1 });
        });
      }
      sheet('felipe', 16, 24, '#c9c9cf', '#111');
      sheet('vittorya', 16, 24, '#6b4a33', '#1fa3a8');
      sheet('lininho', 16, 16, '#8a8f99', '#e9ecef');
      scene.anims.create({ key: 'lininho-sit', frames: [{ key: 'lininho', frame: 0 }], frameRate: 1 });
      scene.anims.create({ key: 'lininho-purr', frames: [{ key: 'lininho', frame: 0 }, { key: 'lininho', frame: 1 }], frameRate: 4, repeat: 3 });
      function rect(key, w, h, col, top) {
        var gr = scene.make.graphics({ add: false });
        gr.fillStyle(col, 1).fillRect(0, h * 0.35, w, h * 0.65);
        gr.fillStyle(top || 0x2c3f7a, 1).fillTriangle(0, h * 0.4, w / 2, 0, w, h * 0.4);
        gr.fillStyle(0xf2c14e, 1).fillRect(w * 0.25, h * 0.55, 5, 5).fillRect(w * 0.65, h * 0.55, 5, 5);
        gr.generateTexture(key, w, h); gr.destroy();
      }
      [['house', 48, 48], ['school', 64, 56], ['stage', 64, 48], ['easel', 24, 32], ['museum', 64, 56], ['bench', 32, 16], ['lamp', 8, 32], ['mountainCabin', 48, 48], ['beachUmbrella', 32, 32], ['bridgeBig', 48, 32], ['lookout', 48, 40]].forEach(function (p, i) { rect(p[0], p[1], p[2], [0x4d5f86, 0x6a5a8a, 0x7a3b4b, 0x8a5a2b][i % 4]); });
      var g2 = scene.make.graphics({ add: false });
      g2.fillStyle(0xff6f91, 1).fillCircle(3, 3, 3).fillCircle(8, 3, 3).fillTriangle(0, 4, 11, 4, 5.5, 10); g2.generateTexture('heart', 11, 11); g2.clear();
      g2.fillStyle(0xfff4c9, 1).fillRect(1, 0, 1, 3).fillRect(0, 1, 3, 1); g2.generateTexture('sparkle', 3, 3); g2.clear();
      g2.fillStyle(0xf4c430, 1).fillCircle(4, 4, 4); g2.generateTexture('star', 8, 8); g2.clear();
      g2.fillStyle(0xf4c430, 1).fillTriangle(8, 0, 11, 6, 5, 6).fillTriangle(8, 16, 11, 10, 5, 10).fillRect(2, 6, 12, 4); g2.generateTexture('memoryStar', 16, 16); g2.clear();
      g2.fillStyle(0xf4e9a0, 1).fillCircle(12, 12, 12); g2.generateTexture('moon', 24, 24); g2.clear();
      g2.destroy();
      var sk = tx.createCanvas('skyswirl', 256, 128), k = sk.getContext();
      var grd = k.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, '#0b1d4f'); grd.addColorStop(1, '#1d4a8c'); k.fillStyle = grd; k.fillRect(0, 0, 256, 128);
      k.strokeStyle = 'rgba(160,200,255,.35)'; k.lineWidth = 3;
      for (var i = 0; i < 6; i++) { k.beginPath(); k.arc(40 + i * 40, 50 + (i % 2) * 20, 14 + i % 3 * 6, 0, 5); k.stroke(); }
      sk.refresh();
    }
  };

  Stub.STORY = {
    intro: [{ who: 'narrador', text: 'Uma noite estrelada na vila. (história de teste)' }],
    places: ['escola', 'beijo', 'casa', 'pedido', 'pais', 'show', 'vangogh', 'praia', 'monteverde', 'mirante'].map(function (id, i) {
      var props = ['school', 'bench', 'house', 'lamp', 'house', 'stage', 'museum', 'beachUmbrella', 'mountainCabin', 'lookout'];
      return { id: id, name: id[0].toUpperCase() + id.slice(1), date: '2022', prop: props[i], order: i + 1,
        intro: [{ who: 'felipe', text: 'Lugar ' + (i + 1) + ': ' + id }], memory: { title: id, text: 'Lembrança de teste.', photos: [] }, minigame: null,
        after: [{ who: 'vittorya', text: 'hihi' }] };
    }),
    ending: { letterTitle: 'Para minha Bubu', letter: ['...'], signature: 'Dede', ps: '' }
  };

  Stub.Audio = { music: function () {}, sfx: function () {}, mute: function () {}, isMuted: function () { return false; } };

  Stub.scenes.boot = class extends Phaser.Scene {
    constructor() { super('boot'); }
    create() { N.Sprites.make(this); this.scene.start('world'); this.scene.launch('ui'); }
  };
  Stub.scenes.title = class extends Phaser.Scene {
    constructor() { super('title'); }
    create() { this.scene.start('world'); }
  };
  Stub.scenes.ending = class extends Phaser.Scene {
    constructor() { super('ending'); }
    create() { this.add.text(N.W / 2, N.H / 2, 'Fim (stub)', { fontFamily: 'Pixelify Sans', fontSize: '20px', color: '#fff4c9' }).setOrigin(0.5); }
  };
  Stub.scenes.ui = class extends Phaser.Scene {
    constructor() { super({ key: 'ui', active: false }); }
    create() {
      var s = this; this.queue = null; this.busy = false;
      this.box = this.add.rectangle(N.W / 2, N.H - 34, N.W - 20, 56, 0x0b1d4f, 0.92).setStrokeStyle(2, 0xf4c430).setVisible(false);
      this.txt = this.add.text(22, N.H - 58, '', { fontFamily: 'Pixelify Sans', fontSize: '12px', color: '#fff4c9', wordWrap: { width: N.W - 44 } }).setVisible(false);
      this.hintT = this.add.text(N.W / 2, N.H - 14, '', { fontFamily: 'Pixelify Sans', fontSize: '10px', color: '#fff4c9', backgroundColor: '#0b1d4fcc', padding: { x: 4, y: 2 } }).setOrigin(0.5).setVisible(false);
      this.toastT = this.add.text(N.W / 2, 12, '', { fontFamily: 'Pixelify Sans', fontSize: '10px', color: '#081634', backgroundColor: '#f4c430', padding: { x: 4, y: 2 } }).setOrigin(0.5, 0).setVisible(false);
      var K = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E,ENTER,ESC');
      this.K = K;
      ['SPACE', 'E', 'ENTER'].forEach(function (k) { K[k].on('down', function () { if (s.busy) s._adv(); else N.Controls.action = true; }); });
      this.input.on('pointerdown', function () { if (s.busy) s._adv(); else N.Controls.action = true; });
    }
    update() {
      var K = this.K; if (!K) return;
      var x = (K.RIGHT.isDown || K.D.isDown ? 1 : 0) - (K.LEFT.isDown || K.A.isDown ? 1 : 0);
      var y = (K.DOWN.isDown || K.S.isDown ? 1 : 0) - (K.UP.isDown || K.W.isDown ? 1 : 0);
      if (!N.__qaDrive) { N.Controls.x = x; N.Controls.y = y; }
    }
    _show(t) { this.box.setVisible(true); this.txt.setVisible(true).setText(t); }
    _adv() {
      if (!this.queue) return;
      var it = this.queue.shift();
      if (it) { this._show(it); return; }
      var cb = this.queueDone; this.queue = null; this.busy = false; this.box.setVisible(false); this.txt.setVisible(false);
      if (cb) this.time.delayedCall(30, cb);
    }
    say(lines, onDone) {
      lines = (lines || []).map(function (l) { return (l.who ? l.who + ': ' : '') + l.text; });
      if (!lines.length) { if (onDone) onDone(); return; }
      this.queue = lines; this.queueDone = onDone; this.busy = true; this._adv();
    }
    memory(m, onDone) { this.say([{ who: '', text: '★ ' + (m && m.title || '') + ' — ' + (m && m.text || '') }], onDone); }
    toast(t) { var s = this; this.toastT.setText(t).setVisible(true); this.time.delayedCall(1600, function () { s.toastT.setVisible(false); }); }
    hint(t) { this.hintT.setVisible(!!t && !this.busy).setText(t || ''); }
    isBusy() { return this.busy; }
  };
})();
