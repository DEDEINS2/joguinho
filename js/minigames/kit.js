/* kit.js (C) · base compartilhada dos minigames. Carregar ANTES dos arquivos js/minigames/*.js.
   N.MG.Base: Phaser.Scene com moldura, barra de progresso, entrada unificada (teclado + toque + N.Controls),
   celebração "Lembrança desbloqueada!" e o contrato:  N.events.emit('minigame-done', {id, score, place})
   seguido de this.scene.stop().  Também emite N.events 'minigame-start' {id, place} no create().
   Texturas: usa as de B (heart, star, sparkle, felipe, vittorya, lininho, skyswirl, moon) quando existem;
   senão desenha substitutos. Texturas próprias dos minigames usam prefixo 'mg_'. */
(function () {
  'use strict';
  var N = window.N || (window.N = {});
  N.scenes = N.scenes || [];
  var MG = N.MG = {};

  MG.FONT = '"Pixelify Sans", "Press Start 2P", monospace';
  MG.C = { night: 0x081634, deep: 0x050d22, blue: 0x1d4a8c, sky: 0x2b6cb0, chrome: 0xf4c430, cream: 0xfff4c9,
    ochre: 0xe8a33a, cypress: 0x123b34, pink: 0xff6f91, teal: 0x1fa3a8, mist: 0xcfe0ff };

  MG.reduced = function () {
    if (N.reducedMotion !== undefined) return !!N.reducedMotion;
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  MG.sfx = function (n, o) { try { if (N.Audio && N.Audio.sfx) N.Audio.sfx(n, o); } catch (e) {} };
  MG.music = function (n) { try { if (N.Audio && N.Audio.music) N.Audio.music(n); } catch (e) {} };
  MG.text = function (scene, x, y, str, size, color, opts) {
    var st = { fontFamily: MG.FONT, fontSize: (size || 12) + 'px', color: color || '#fff4c9' };
    if (opts) for (var k in opts) st[k] = opts[k];
    return scene.add.text(x, y, str, st);
  };

  /* ---------- crisp DOM labels over the canvas ----------
     MG.label(scene, x, y, text, opts) -> label   (x,y in game pixels N.W×270, like any Phaser object)
     opts: size (game px, default 9) · color (css) · bg (css background or true for a dark pill) ·
           font 'read' (Nunito, default) | 'pixel' (Pixelify) · weight · origin [ox,oy] (default [0.5,0.5]) ·
           maxWidth (game px, wraps) · align · shadow (bool, default true) · cls (extra class) · html (bool)
     label: setText(s) setPosition(x,y) setVisible(b) setAlpha(a) setColor(c) setOrigin(ox,oy) destroy()
            .el (the element)  · auto-removed when the scene shuts down.
     Readable at any screen size (the canvas itself is only N.W×270). */
  var LCSS = '#nmg{position:fixed;left:0;top:0;width:0;height:0;z-index:18;pointer-events:none;overflow:hidden;' +
    'font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0}' +
    '#nmg .mgl{position:absolute;left:0;top:0;white-space:nowrap;line-height:1.25;will-change:transform;' +
    'font-family:Nunito,system-ui,sans-serif;font-weight:800;color:#fff4c9;letter-spacing:.01em}' +
    '#nmg .mgl.px{font-family:"Pixelify Sans",system-ui,sans-serif;font-weight:600}' +
    '#nmg .mgl.wrap{white-space:normal}' +
    '#nmg .mgl.sh{text-shadow:0 1px 0 #050d22,0 0 3px #050d22,0 0 6px rgba(5,13,34,.8)}' +
    '#nmg .mgl.pill{border-radius:999px;padding:.12em .6em;box-shadow:0 1px 0 rgba(0,0,0,.35)}' +
    '#nmg .mgl.box{border-radius:.45em;padding:.35em .7em}' +
    '#nmg .mgl.mgbtn{pointer-events:auto;cursor:pointer;background:rgba(5,13,34,.84);color:#fff4c9;border-radius:999px;padding:.25em .8em;' +
    'box-shadow:0 0 0 .1em rgba(244,198,78,.75),0 .15em 0 rgba(0,0,0,.35);min-height:30px;display:flex;align-items:center;-webkit-tap-highlight-color:transparent}' +
    '#nmg .mgl.mgbtn.round{width:1.9em;height:1.9em;min-width:34px;min-height:34px;padding:0;justify-content:center;color:#ffe58a}' +
    '#nmg .mgl.mgbtn.ghost{color:#cfe0ff}' +
    '#nmg .mgl.howp{z-index:3;white-space:normal;max-width:80%;text-align:center;line-height:1.35}' +
    '#nmg .mgi{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;' +
    'background:radial-gradient(ellipse at 50% 45%,rgba(15,35,88,.55),rgba(4,10,30,.9));animation:mgiF .25s ease-out both}' +
    '#nmg .mgi.out{animation:mgiO .2s ease-in both}' +
    '#nmg .mgi-card{width:310em;max-width:92%;max-height:94%;overflow:hidden;text-align:center;color:#fff8e6;font-family:Nunito,system-ui,sans-serif;' +
    'background:radial-gradient(circle at 90% 0,rgba(47,99,196,.55),transparent 45%),linear-gradient(180deg,#163677,#0b1d4f);' +
    'border:2em solid #f4c64e;border-radius:3em;box-shadow:0 0 0 1.5em #081634,0 6em 0 rgba(0,0,0,.35);padding:12em 18em 11em;' +
    'display:flex;flex-direction:column;align-items:center;gap:5em;animation:mgiP .35s cubic-bezier(.2,.9,.3,1.15) both}' +
    '#nmg .mgi-card .k{font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#f4c64e;font-size:clamp(11px,7em,16px)}' +
    '#nmg .mgi-card h2{margin:0;font-family:"Pixelify Sans",system-ui,sans-serif;font-weight:700;color:#ffe58a;line-height:1.05;' +
    'font-size:clamp(24px,21em,46px);text-shadow:0 .08em 0 #050d22}' +
    '#nmg .mgi-card p{margin:0;font-weight:700;font-size:clamp(16px,10.5em,26px);line-height:1.4;max-width:30em;text-wrap:balance}' +
    '#nmg .mgi-card .ctl{display:flex;flex-wrap:wrap;justify-content:center;gap:5em}' +
    '#nmg .mgi-card .chip{display:inline-flex;align-items:center;gap:.45em;padding:.3em .8em;border-radius:999px;font-weight:700;' +
    'font-size:clamp(13px,7.6em,19px);color:#dce8ff;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(244,198,78,.45)}' +
    '#nmg .mgi-card svg{width:1.25em;height:1.25em;flex:none}' +
    '#nmg .mgi-card .go{margin-top:.2em;font:700 clamp(18px,12em,30px)/1 "Pixelify Sans",system-ui,sans-serif;color:#081634;background:#f4c64e;' +
    'border:0;border-radius:.25em;padding:.4em 1.3em;min-height:46px;display:inline-flex;align-items:center;gap:.4em;cursor:pointer;' +
    'box-shadow:0 .18em 0 #a8781c,0 0 0 .12em #081634;animation:mgiB 1.6s ease-in-out infinite}' +
    '#nmg .mgi-card .go svg{width:.8em;height:.8em}' +
    '#nmg .mgi-card .sub{font-weight:600;color:#9fb7ea;font-size:clamp(12px,6.6em,16px)}' +
    '#nmg .mgi.rm,#nmg .mgi.rm *{animation:none!important}' +
    '@keyframes mgiF{from{opacity:0}to{opacity:1}}@keyframes mgiO{to{opacity:0}}' +
    '@keyframes mgiP{from{opacity:0;transform:translateY(8em) scale(.96)}to{opacity:1;transform:none}}' +
    '@keyframes mgiB{50%{transform:translateY(-.08em) scale(1.04)}}' +
    '@media (prefers-reduced-motion:reduce){#nmg .mgi,#nmg .mgi *{animation:none!important}}';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ICO = {
    touch: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ffe58a" d="M4 1h2v5h1v-1h1v1h1v1h1v4h-1v1h-5v-1h-1v-1h-1v-2h-1v-1h1v1h1v-1h1z"/></svg>',
    keys: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ffe58a" d="M0 3h12v7h-12z"/><path fill="#163677" d="M1 4h2v1h-2zM4 4h2v1h-2zM7 4h2v1h-2zM10 4h1v1h-1zM1 6h1v1h-1zM3 6h2v1h-2zM6 6h2v1h-2zM9 6h2v1h-2zM3 8h6v1h-6z"/></svg>',
    play: '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 0h2v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-2z"/></svg>'
  };
  var Layer = MG.Layer = {
    root: null, game: null, u: 1,
    ensure: function (game) {
      if (!document.getElementById('nmg-css')) { var st = document.createElement('style'); st.id = 'nmg-css'; st.textContent = LCSS; document.head.appendChild(st); }
      if (!this.root) {
        this.root = document.createElement('div'); this.root.id = 'nmg'; document.body.appendChild(this.root);
        var self = this, fit = function () { self.fit(); };
        window.addEventListener('resize', fit); window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
        setInterval(fit, 700);
      }
      if (game) this.game = game;
      this.fit(); return this.root;
    },
    fit: function () {
      if (!this.root || !this.game || !this.game.canvas) return;
      var c = this.game.canvas.getBoundingClientRect(), s = this.root.style;
      s.left = c.left + 'px'; s.top = c.top + 'px'; s.width = c.width + 'px'; s.height = c.height + 'px';
      this.u = c.height / (N.H || 270);
      s.fontSize = this.u + 'px';
    }
  };
  MG.label = function (scene, x, y, text, opts) {
    opts = opts || {};
    var root = Layer.ensure(scene.game);
    var el = document.createElement('div');
    el.className = 'mgl' + (opts.font === 'pixel' ? ' px' : '') + (opts.maxWidth ? ' wrap' : '') + (opts.shadow === false ? '' : ' sh') +
      (opts.bg ? (opts.box ? ' box' : ' pill') : '') + (opts.cls ? ' ' + opts.cls : '');
    var size = opts.size || 9;
    el.style.fontSize = size + 'em';             // 1em = 1 game pixel (root font-size)
    if (opts.color) el.style.color = opts.color;
    if (opts.weight) el.style.fontWeight = opts.weight;
    if (opts.bg) el.style.background = opts.bg === true ? 'rgba(5,13,34,.82)' : opts.bg;
    if (opts.maxWidth) el.style.width = (opts.maxWidth / size) + 'em';
    if (opts.align) el.style.textAlign = opts.align;
    root.appendChild(el);
    var L = { el: el, x: x, y: y, ox: 0.5, oy: 0.5, alive: true, alpha: 1, visible: true };
    (scene._mgLabels || (scene._mgLabels = [])).push(L);
    if (opts.origin) { L.ox = opts.origin[0]; L.oy = opts.origin[1]; }
    var place = function () {
      if (!L.alive) return;
      el.style.transform = 'translate(' + (L.x * Layer.u) + 'px,' + (L.y * Layer.u) + 'px) translate(' + (-L.ox * 100) + '%,' + (-L.oy * 100) + '%)';
      el.style.opacity = L.alpha;                   // so tweens on {x,y,alpha} of the label just work
    };
    L.setText = function (s) { if (opts.html) el.innerHTML = s; else el.textContent = s; return L; };
    L.setPosition = function (nx, ny) { L.x = nx; L.y = ny; place(); return L; };
    L.setOrigin = function (a, b) { L.ox = a; L.oy = b === undefined ? a : b; place(); return L; };
    L.setVisible = function (v) { L.visible = !!v; el.style.display = v ? '' : 'none'; return L; };
    L.setAlpha = function (a) { L.alpha = a; el.style.opacity = a; return L; };
    L.setColor = function (c) { el.style.color = c; return L; };
    L.destroy = function () { if (!L.alive) return; L.alive = false; el.remove(); scene.events.off('shutdown', L.destroy); scene.events.off('postupdate', place); };
    L.setText(text == null ? '' : String(text));
    place();
    scene.events.on('postupdate', place);           // keeps up with tweens on L.x/L.y and canvas resizes
    scene.events.once('shutdown', L.destroy);
    scene.events.once('destroy', L.destroy);
    return L;
  };
  /* hide/show all labels of a paused/sleeping scene */
  MG.labelsVisible = function (v) { if (Layer.root) Layer.root.style.visibility = v ? '' : 'hidden'; };

  /* ---------- placeholder / own textures ---------- */
  function gen(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) return;
    var g = scene.make.graphics({ add: false }); draw(g); g.generateTexture(key, w, h); g.destroy();
  }
  // pixel string helper: rows of chars, palette map char->color
  function pix(scene, key, rows, pal) {
    if (scene.textures.exists(key)) return;
    var h = rows.length, w = rows[0].length;
    var c = scene.textures.createCanvas(key, w, h), x = c.getContext();
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
      var ch = rows[j][i]; if (ch === '.' || !pal[ch]) continue; x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1);
    }
    c.refresh();
  }
  MG.pix = pix;

  MG.ensure = function (scene) {
    gen(scene, 'heart', 11, 11, function (g) { g.fillStyle(0xff6f91, 1).fillCircle(3, 3, 3).fillCircle(8, 3, 3).fillTriangle(0, 4, 11, 4, 5.5, 10); });
    gen(scene, 'sparkle', 3, 3, function (g) { g.fillStyle(0xfff4c9, 1).fillRect(1, 0, 1, 3).fillRect(0, 1, 3, 1); });
    gen(scene, 'star', 8, 8, function (g) { g.fillStyle(0xf4c430, 1).fillCircle(4, 4, 4); });
    gen(scene, 'moon', 24, 24, function (g) { g.fillStyle(0xf4e9a0, 1).fillCircle(12, 12, 12); });
    // big pixel heart for celebrations
    pix(scene, 'mg_bigheart', [
      '..XXX...XXX..',
      '.XhhXX.XXXXX.',
      'XhhXXXXXXXXXX',
      'XhXXXXXXXXXXX',
      'XXXXXXXXXXXXX',
      '.XXXXXXXXXXX.',
      '..XXXXXXXXX..',
      '...XXXXXXX...',
      '....XXXXX....',
      '.....XXX.....',
      '......X......'
    ], { X: '#ff6f91', h: '#ffd3df' });
    // 5-point pixel star (memory star look)
    pix(scene, 'mg_star', [
      '....Y....',
      '....Y....',
      '...YYY...',
      'YYYYwYYYY',
      '.YYYYYYY.',
      '..YYYYY..',
      '..YY.YY..',
      '.YY...YY.',
      '.Y.....Y.'
    ], { Y: '#f4c430', w: '#fff4c9' });
    pix(scene, 'mg_glow', [
      '..ww..',
      '.wwww.',
      'wwwwww',
      'wwwwww',
      '.wwww.',
      '..ww..'
    ], { w: '#ffffff' });
  };

  /* ---------- Base scene ---------- */
  MG.Base = class extends Phaser.Scene {
    constructor(key) { super({ key: key }); this.mgKey = key; }

    init(data) {
      this.place = (data && data.place) || null;
      this.done = false; this.celebrating = false;
      this.score = 0; this.rm = MG.reduced();
      this.elapsed = 0;
    }

    /* call at the start of create().
       opts: bg, title, how, skipMs, progress(false), howMs,
             touch / keys  (texto curto dos controles no cartão de abertura), intro:false (sem cartão).
       CARTÃO DE ABERTURA: depois do create() a cena fica congelada (this.time pausado, tweens pausados,
       física pausada, update() da subclasse não roda, toques não chegam ao canvas) até a pessoa tocar
       em "Começar" ou apertar Espaço/Enter. Então: this.started = true, this.events.emit('mg-begin'),
       e this.onBegin() se existir. Música/sons iniciados no create continuam tocando (use onBegin se
       precisar sincronizar). Nada muda para quem só usa this.time / tweens / update. */
    setup(opts) {
      opts = opts || {};
      var s = this, W = N.W || 480, H = N.H || 270;
      this.W = W; this.H = H; this.mgOpts = opts;
      this.started = false;
      try { this.scene.bringToTop(); } catch (e) {}
      MG.ensure(this);
      try { N.events && N.events.emit('minigame-start', { id: this.mgKey, place: this.place && this.place.id }); } catch (e) {}
      this.cameras.main.setBackgroundColor(opts.bg || '#081634');
      if (!this.rm) this.cameras.main.fadeIn(250, 8, 22, 52);

      // keyboard
      var kb = this.input.keyboard;
      this.K = kb ? kb.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E,ENTER,H') : null;
      this._actQueued = false;
      if (kb) {
        ['SPACE', 'E', 'ENTER'].forEach(function (k) { s.K[k].on('down', function () { s._actQueued = true; }); });
        this.K.H.on('down', function () { if (s.started && !s.celebrating) s.showHow(); });
      }
      if (N.Controls) N.Controls.action = false;
      this.events.once('shutdown', function () { s._cleanup(); });

      // header: título (Pixelify) + instrução (Nunito) — DOM nítido
      var meta = (N.STORY && N.STORY.minigames && N.STORY.minigames[this.mgKey]) || {};
      this.mgTitle = opts.title || meta.title || '';
      this.mgHow = opts.how || meta.how || '';
      this.titleText = MG.label(this, 7, 6, this.mgTitle, { font: 'pixel', size: 12, color: '#ffe58a', origin: [0, 0], bg: 'rgba(5,13,34,.66)' });
      this.howText = MG.label(this, W / 2, H - 7, this.mgHow, { size: 10.5, color: '#fff8e6', bg: 'rgba(5,13,34,.88)', box: true, origin: [0.5, 1], cls: 'howp' });
      this.howText.setVisible(false);
      this.helpBtn = this._button(7, H - 7, '?', { origin: [0, 1], size: 12, cls: 'mgbtn round', font: 'pixel' }, function () { s.showHow(); });
      this.helpBtn.el.setAttribute('aria-label', 'como jogar');

      // progress bar (top-right; o botão de som do ui.js fica logo abaixo dela)
      if (opts.progress !== false) {
        this.pbBg = this.add.rectangle(W - 98, 9, 90, 8, 0x050d22, 0.85).setOrigin(0, 0).setStrokeStyle(1, 0xf4c430).setDepth(50);
        this.pb = this.add.rectangle(W - 97, 10, 0, 6, 0xf4c430, 1).setOrigin(0, 0).setDepth(51);
        this.pbIcon = this.add.image(W - 104, 13, 'heart').setDepth(51);
      }

      // "pular" — aparece depois de um tempo (contado a partir do "Começar"), pra ninguém ficar preso
      this.skipBtn = this._button(W - 7, H - 7, 'pular ›', { origin: [1, 1], size: 10, cls: 'mgbtn ghost' }, function () {
        if (s._skipReady && !s.celebrating) s.win(s.score, true);
      });
      this.skipBtn.setVisible(false);
      this.time.delayedCall(opts.skipMs || 30000, function () {
        if (s.celebrating) return;
        s._skipReady = true; s.skipBtn.setVisible(true).setAlpha(0);
        s.tweens.add({ targets: s.skipBtn, alpha: 1, duration: 400 });
      });

      // portão: o update da subclasse só roda depois do "Começar"
      var userUpdate = this.update;
      this.update = function (t, dt) {
        if (!s.started) { s._gateTick(dt); return; }
        if (userUpdate) userUpdate.call(s, t, dt);
      };
      this._gateT = 0;
      this.events.once('create', function () {
        s.sys.sceneUpdate = s.update;
        if (opts.intro === false) s.begin(); else s._gate();
      });
    }

    /* botão DOM (pointer-events próprios; o toque não vaza pro canvas) */
    _button(x, y, text, opts, fn) {
      var L = MG.label(this, x, y, text, opts);
      L.el.style.pointerEvents = 'auto'; L.el.setAttribute('role', 'button');
      L.el.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (L.visible !== false) fn(); });
      return L;
    }

    _gate() {
      var s = this;
      this.time.paused = true;
      try { this.tweens.pauseAll(); } catch (e) {}
      try { if (this.physics && this.physics.world) this.physics.world.pause(); } catch (e) {}
      this.action();
      var root = MG.Layer.ensure(this.game);
      var meta = this.mgOpts || {};
      var p = this.place, kick = p && p.name ? esc(p.name) + (p.date ? ' · ' + esc(p.date) : '') : 'minigame';
      var touchTxt = meta.touch || 'Toque na tela', keysTxt = meta.keys || 'Setas + Espaço';
      var ov = this._intro = document.createElement('div');
      ov.className = 'mgi' + (this.rm ? ' rm' : '');
      ov.innerHTML = '<div class="mgi-card" role="dialog" aria-label="' + esc(this.mgTitle) + '">' +
        '<div class="k">' + kick + '</div>' +
        '<h2>' + esc(this.mgTitle) + '</h2>' +
        '<p>' + esc(this.mgHow) + '</p>' +
        '<div class="ctl"><span class="chip">' + ICO.touch + esc(touchTxt) + '</span><span class="chip">' + ICO.keys + esc(keysTxt) + '</span></div>' +
        '<button class="go" type="button">Começar ' + ICO.play + '</button>' +
        '<div class="sub">' + (N.isTouch ? 'toque em começar' : 'ou aperte Espaço / Enter') + '</div></div>';
      root.appendChild(ov);
      var t0 = performance.now();
      ov.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (performance.now() - t0 > 350) s.begin(); });
      this.events.once('shutdown', function () { ov.remove(); });
      MG.sfx('open');
    }
    _gateTick(dt) {
      this._gateT += dt;
      var a = this.action();
      if (a && this._gateT > 350) this.begin();
    }
    /* começa de verdade (chamado pelo cartão; pode ser chamado à mão) */
    begin() {
      if (this.started) return;
      var s = this;
      this.started = true;
      if (this._intro) {
        var ov = this._intro; this._intro = null;
        if (this.rm) ov.remove(); else { ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 220); }
      }
      this.time.paused = false;
      try { this.tweens.resumeAll(); } catch (e) {}
      try { if (this.physics && this.physics.world) this.physics.world.resume(); } catch (e) {}
      this._actQueued = false; if (N.Controls) N.Controls.action = false;
      MG.sfx('click');
      this.showHow(7000);
      this.events.emit('mg-begin');
      if (typeof this.onBegin === 'function') { try { this.onBegin(); } catch (e) { console.error(e); } }
    }
    /* mostra a instrução no rodapé por um tempo (botão "?" ou tecla H) */
    showHow(ms) {
      var s = this, h = this.howText;
      if (!h || !this.mgHow || this.celebrating) return;
      this.tweens.killTweensOf(h);
      h.setVisible(true).setAlpha(1);
      if (this._howEv) this._howEv.remove(false);
      this._howEv = this.time.delayedCall(ms || 5000, function () {
        if (!h.alive) return;
        s.tweens.add({ targets: h, alpha: 0, duration: 500, onComplete: function () { h.setVisible(false); } });
      });
    }

    setProgress(f) {
      if (!this.pb) return;
      f = Phaser.Math.Clamp(f, 0, 1);
      if (this.rm) this.pb.width = 88 * f;
      else this.tweens.add({ targets: this.pb, width: 88 * f, duration: 200 });
    }

    /* unified input: returns -1..1 */
    axisX() {
      var k = this.K, v = 0;
      if (k) v = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
      if (!v && N.Controls && N.Controls.x) v = N.Controls.x;
      return v;
    }
    axisY() {
      var k = this.K, v = 0;
      if (k) v = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
      if (!v && N.Controls && N.Controls.y) v = N.Controls.y;
      return v;
    }
    /* edge-triggered action (Space/E/Enter or the touch action button) */
    action() {
      var a = this._actQueued; this._actQueued = false;
      if (N.Controls && N.Controls.action) { N.Controls.action = false; a = true; }
      return a;
    }

    burst(x, y, n, tex, opts) {
      opts = opts || {};
      if (this.rm) n = Math.min(3, Math.ceil(n / 4));
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, d = (opts.dist || 30) * (0.5 + Math.random());
        var im = this.add.image(x, y, tex || 'sparkle').setDepth(opts.depth || 80).setScale(opts.scale || 1);
        if (opts.tint) im.setTint(opts.tint);
        this.tweens.add({ targets: im, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - (opts.up || 0), alpha: 0,
          duration: (opts.dur || 600) + Math.random() * 300, ease: 'Cubic.easeOut', onComplete: function (t, o) { o[0].destroy(); } });
      }
    }

    floatText(x, y, str, color, size) {
      var t = MG.label(this, x, y, str, { size: size || 12, color: color || '#fff4c9' });
      this.tweens.add({ targets: t, y: y - (this.rm ? 6 : 18), alpha: 0, duration: 900, delay: 250, onComplete: function () { t.destroy(); } });
      return t;
    }

    /* ---- the end: "Lembrança desbloqueada!" ---- */
    win(score, skipped) {
      if (this.celebrating) return;
      this.celebrating = true; this.score = score === undefined ? this.score : score;
      if (!this.started) this.begin();
      var s = this, W = this.W, H = this.H;
      // os textos DOM ficam por cima do canvas: some com os do jogo pra celebração aparecer limpa
      (this._mgLabels || []).forEach(function (L) { if (L.alive) L.setVisible(false); });
      if (this._howEv) this._howEv.remove(false);
      this.setProgress(1);
      MG.sfx('win');
      var dim = this.add.rectangle(0, 0, W, H, 0x050d22, 0).setOrigin(0).setDepth(90);
      this.tweens.add({ targets: dim, fillAlpha: 0.78, duration: 400 });
      var star = this.add.image(W / 2, H / 2 - 34, 'mg_star').setDepth(92).setScale(this.rm ? 5 : 0.5);
      var glow = this.add.image(W / 2, H / 2 - 34, 'mg_glow').setDepth(91).setScale(9).setAlpha(0.18).setTint(0xf4c430);
      if (!this.rm) {
        this.tweens.add({ targets: star, scale: 5, duration: 600, ease: 'Back.easeOut' });
        this.tweens.add({ targets: glow, scale: 12, alpha: 0.08, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: star, angle: { from: -6, to: 6 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      var t1 = MG.label(this, W / 2, H / 2 + 18, 'Lembrança desbloqueada!', { font: 'pixel', size: 21, color: '#ffe58a' });
      var sub = (this.place && this.place.name) ? this.place.name + (this.place.date ? ' · ' + this.place.date : '') : '';
      var t2 = MG.label(this, W / 2, H / 2 + 42, sub, { size: 13, color: '#fff8e6' });
      var t3 = MG.label(this, W / 2, H - 20, N.isTouch ? 'toque para continuar' : 'toque ou aperte Espaço para continuar', { size: 10.5, color: '#cfe0ff', bg: 'rgba(5,13,34,.8)' }).setAlpha(0);
      if (!sub) t2.setVisible(false);
      [t1, t2].forEach(function (t, i) { t.setAlpha(0); s.tweens.add({ targets: t, alpha: 1, delay: 250 + i * 200, duration: 400 }); });
      if (!this.rm) {
        for (var i = 0; i < 3; i++) this.time.delayedCall(i * 260, function () {
          s.burst(W / 2 + Phaser.Math.Between(-60, 60), H / 2 - 34 + Phaser.Math.Between(-20, 20), 10, 'sparkle', { dist: 60, depth: 93, scale: 2 });
          s.burst(W / 2, H / 2 - 34, 4, 'heart', { dist: 70, depth: 93, up: 20, dur: 900 });
        });
      } else this.burst(W / 2, H / 2 - 34, 4, 'heart', { dist: 50, depth: 93 });
      var ready = false;
      this.time.delayedCall(900, function () { ready = true; s.tweens.add({ targets: t3, alpha: 1, duration: 300 }); });
      var finish = function () { if (!ready) return; ready = false; s.finish(); };
      this.input.on('pointerdown', finish);
      this.time.addEvent({ delay: 50, loop: true, callback: function () { if (s.action()) finish(); } });
      this.time.delayedCall(5200, function () { ready = true; finish(); });
    }

    finish() {
      if (this.done) return; this.done = true;
      var s = this, payload = { id: this.mgKey, score: Math.round(this.score || 0), place: this.place && this.place.id };
      var end = function () {
        try { s.scene.stop(); } catch (e) {}
        try { N.events && N.events.emit('minigame-done', payload); } catch (e) { console.error(e); }
      };
      if (this.rm) end(); else { this.cameras.main.fadeOut(220, 8, 22, 52); this.time.delayedCall(230, end); }
    }

    _cleanup() {
      if (this.K) for (var k in this.K) { try { this.K[k].removeAllListeners(); } catch (e) {} }
      try { this.input.keyboard && this.input.keyboard.removeAllKeys(true); } catch (e) {}
      if (N.Controls) N.Controls.action = false;
    }
  };

  /* small scenery helpers */
  MG.starfield = function (scene, n, depth) {
    var arr = [];
    for (var i = 0; i < n; i++) {
      var im = scene.add.image(Phaser.Math.Between(4, scene.W - 4), Phaser.Math.Between(20, scene.H * 0.6), 'sparkle').setDepth(depth || 0).setAlpha(0.5 + Math.random() * 0.5);
      if (!scene.rm) scene.tweens.add({ targets: im, alpha: 0.2, duration: 900 + Math.random() * 1500, yoyo: true, repeat: -1, delay: Math.random() * 1000 });
      arr.push(im);
    }
    return arr;
  };
  /* char sprite: uses B's spritesheet if present (frame 0 = facing down), scaled */
  MG.char = function (scene, key, x, y, scale, frame) {
    var spr = scene.add.sprite(x, y, key, frame || 0).setScale(scale || 2).setOrigin(0.5, 1);
    return spr;
  };
  MG.bob = function (scene, target, amp, dur) {
    if (scene.rm) return;
    scene.tweens.add({ targets: target, y: target.y - (amp || 2), duration: dur || 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  };
})();
