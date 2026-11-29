/* scenes.js (A) — cenas 'boot', 'title' e 'ending'.
 * Textos longos (título, carta) são DOM por cima do canvas (#nscn, alinhado como o #nui do ui.js),
 * para ficarem nítidos com acentos e emoji. O fundo (céu, estrelas, personagens) é Phaser.
 * Também registra N.UIScene (ui.js só expõe a classe) em N.scenes.
 */
(function () {
  'use strict';
  var N = window.N = window.N || {};
  N.scenes = N.scenes || [];
  if (N.UIScene && N.scenes.indexOf(N.UIScene) < 0) N.scenes.push(N.UIScene);

  function reduced() { return !!(N.reducedMotion || N.reduced); }
  function sfx(n, o) { try { if (N.Audio && N.Audio.sfx) N.Audio.sfx(n, o); } catch (e) {} }
  function music(n) { try { if (N.Audio && N.Audio.music) N.Audio.music(n); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------------- camada DOM das cenas ---------------- */
  var CSS = [
    '#nscn{position:fixed;left:0;top:0;width:0;height:0;z-index:15;pointer-events:none;overflow:hidden;',
    ' font-family:"Pixelify Sans",ui-rounded,system-ui,sans-serif;color:#fdf3d2;--gold:#f4c64e;--gold2:#ffe58a;--navy:#0f2358;--ink:#081634;--cream:#fdf3d2;-webkit-tap-highlight-color:transparent}',
    '#nscn *{box-sizing:border-box}',
    '#nscn button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent}',
    '#nscn button:focus{outline:none}',
    '#nscn .btn{background:var(--gold);color:var(--ink);font-weight:700;font-size:max(14px,calc(var(--u)*9));padding:calc(var(--u)*4) calc(var(--u)*12);',
    ' min-height:max(40px,calc(var(--u)*18));min-width:calc(var(--u)*112);text-align:center;',
    ' box-shadow:0 calc(var(--u)*-2) 0 var(--gold),0 calc(var(--u)*2) 0 var(--gold),calc(var(--u)*-2) 0 0 var(--gold),calc(var(--u)*2) 0 0 var(--gold),',
    '  0 0 0 calc(var(--u)*2) var(--ink),0 calc(var(--u)*-4) 0 var(--ink),0 calc(var(--u)*4) 0 var(--ink),calc(var(--u)*-4) 0 0 var(--ink),calc(var(--u)*4) 0 0 var(--ink),0 calc(var(--u)*7) 0 rgba(4,10,30,.4);',
    ' transition:transform .12s cubic-bezier(.2,.9,.3,1.3),filter .12s}',
    '#nscn .btn.ghost{background:#183a8c;color:var(--cream);--gold:#8fb0ee}',
    '#nscn .btn.sel,#nscn .btn:hover{filter:brightness(1.1);transform:translateX(calc(var(--u)*3))}',
    '#nscn .btn.sel::before{content:"";position:absolute;margin-left:calc(var(--u)*-22);margin-top:calc(var(--u)*3);border:calc(var(--u)*4) solid transparent;border-left:calc(var(--u)*6) solid var(--gold2)}',
    '#nscn .btn:active{transform:translateY(calc(var(--u)*1))}',
    /* título */
    '.ns-title{position:absolute;left:calc(var(--u)*30);top:calc(var(--u)*26);display:flex;flex-direction:column;gap:calc(var(--u)*5);animation:nsIn .8s cubic-bezier(.2,.9,.3,1) both}',
    '.ns-kick{font-size:max(12px,calc(var(--u)*8));color:#a9c2f2;letter-spacing:.04em}',
    '.ns-title h1{margin:0;font-weight:700;font-size:calc(var(--u)*30);line-height:.95;color:var(--gold2);letter-spacing:.01em;',
    ' text-shadow:0 calc(var(--u)*2) 0 #b5731f,0 calc(var(--u)*4) 0 var(--ink),0 0 calc(var(--u)*18) rgba(244,198,78,.35)}',
    '.ns-sub{font-size:max(12px,calc(var(--u)*8.5));color:var(--cream);opacity:.9;margin-bottom:calc(var(--u)*10)}',
    '.ns-menu{display:flex;flex-direction:column;align-items:flex-start;gap:calc(var(--u)*11);padding-left:calc(var(--u)*4)}',
    '.ns-foot{margin-top:calc(var(--u)*8);padding-left:calc(var(--u)*4);font-size:max(10px,calc(var(--u)*6));color:#a9c2f2;opacity:.8}',
    '.ns-title::before{content:"";position:absolute;left:calc(var(--u)*-40);top:calc(var(--u)*-30);width:calc(var(--u)*270);height:calc(var(--u)*230);z-index:-1;',
    ' background:radial-gradient(ellipse at 40% 45%,rgba(5,13,34,.62),rgba(5,13,34,.35) 50%,rgba(5,13,34,0) 72%)}',
    '.ns-title h1,.ns-sub,.ns-kick{text-shadow:0 calc(var(--u)*1) 0 #050d22,0 0 calc(var(--u)*6) rgba(5,13,34,.9)}',
    '.ns-title h1{text-shadow:0 calc(var(--u)*2) 0 #b5731f,0 calc(var(--u)*4) 0 var(--ink),0 0 calc(var(--u)*18) rgba(244,198,78,.35)}',
    '#nscn{font-variant-ligatures:none;font-feature-settings:"liga" 0,"clig" 0}',
    /* final */
    '.ns-cap{position:absolute;left:0;right:0;bottom:calc(var(--u)*46);text-align:center;font-size:max(13px,calc(var(--u)*9));color:var(--gold2);',
    ' text-shadow:0 calc(var(--u)*1) 0 var(--ink);transition:opacity .5s}',
    '.ns-cap small{display:block;color:#a9c2f2;font-size:.8em}',
    '.ns-open{position:absolute;left:50%;bottom:calc(var(--u)*50);transform:translateX(-50%);animation:nsIn .6s both}',
    '.ns-open .btn:hover{transform:none}',
    '.ns-ov{position:absolute;inset:0;pointer-events:auto;display:flex;align-items:center;justify-content:center;',
    ' background:radial-gradient(ellipse at 50% 40%,rgba(15,35,88,.45),rgba(4,10,30,.82));animation:nsFade .4s both}',
    '.ns-ov.out{animation:nsFadeOut .3s both}',
    '.ns-letter{position:relative;width:calc(var(--u)*380);height:calc(var(--u)*240);background:#fbf4e2;color:#3a2a1c;',
    ' padding:calc(var(--u)*14) calc(var(--u)*20) calc(var(--u)*30);display:flex;flex-direction:column;',
    ' box-shadow:0 0 0 calc(var(--u)*2) #e6d3a8,0 0 0 calc(var(--u)*4) var(--ink),0 calc(var(--u)*8) 0 rgba(4,10,30,.45);',
    ' background-image:repeating-linear-gradient(transparent 0,transparent calc(var(--u)*13.5),rgba(80,110,170,.13) calc(var(--u)*13.5),rgba(80,110,170,.13) calc(var(--u)*14));',
    ' animation:nsLetter .6s cubic-bezier(.2,.9,.3,1.1) both}',
    '.ns-letter::before{content:"";position:absolute;left:50%;top:calc(var(--u)*-7);width:calc(var(--u)*50);height:calc(var(--u)*12);transform:translateX(-50%) rotate(-2deg);background:rgba(244,198,78,.75)}',
    '.ns-letter h2{margin:0 0 calc(var(--u)*6);font-size:max(15px,calc(var(--u)*11));line-height:1.15;color:#a3431f;font-weight:700}',
    '.ns-body{flex:1 1 auto;min-height:0;overflow:auto;font-size:max(13px,calc(var(--u)*8.2));line-height:1.45;padding-right:calc(var(--u)*4);',
    ' scrollbar-width:thin;scrollbar-color:#d9a441 transparent;user-select:text;-webkit-user-select:text;cursor:pointer}',
    '.ns-body p{margin:0 0 calc(var(--u)*6)}',
    '.ns-body p.hl{color:#a3431f;font-weight:700;font-size:1.06em}',
    '.ns-body .sig{white-space:pre-line;margin-top:calc(var(--u)*8);text-align:right;font-weight:600;color:#7a3b22}',
    '.ns-body .ps{margin-top:calc(var(--u)*8);font-style:italic;color:#5a4330}',
    '.ns-body .dt{margin-top:calc(var(--u)*4);text-align:right;color:#8a7356;font-size:.9em}',
    '.ns-body .end{display:flex;gap:calc(var(--u)*14);justify-content:center;flex-wrap:wrap;margin:calc(var(--u)*14) 0 calc(var(--u)*6)}',
    '.ns-body .end .btn{min-width:calc(var(--u)*100);font-size:max(13px,calc(var(--u)*8))}',
    '.ns-body .end .btn:hover,.ns-body .end .btn.sel{transform:none}',
    '.ns-body .end .btn.sel::before{display:none}',
    '.ns-nav{position:absolute;left:0;right:0;bottom:calc(var(--u)*6);display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*14);font-size:max(12px,calc(var(--u)*7));color:#8a7356}',
    '.ns-nav button{width:max(36px,calc(var(--u)*18));height:max(30px,calc(var(--u)*15));color:#a3431f!important;font:max(11px,calc(var(--u)*8))/1 "Press Start 2P",monospace!important}',
    '.ns-nav button[disabled]{opacity:.25;cursor:default}',
    '.ns-hearts{position:absolute;right:calc(var(--u)*12);top:calc(var(--u)*12);color:#e5536f;font-size:max(12px,calc(var(--u)*9))}',
    '.ns-reopen{position:absolute;left:50%;bottom:calc(var(--u)*10);transform:translateX(-50%);font-size:max(12px,calc(var(--u)*7));color:var(--cream);',
    ' background:rgba(8,22,52,.7);padding:calc(var(--u)*3) calc(var(--u)*8);white-space:nowrap}',
    '@keyframes nsIn{from{opacity:0;transform:translateY(calc(var(--u)*8))}to{opacity:1;transform:none}}',
    '.ns-open{animation-name:nsInC}',
    '@keyframes nsInC{from{opacity:0;transform:translate(-50%,calc(var(--u)*8))}to{opacity:1;transform:translateX(-50%)}}',
    '@keyframes nsFade{from{opacity:0}to{opacity:1}}@keyframes nsFadeOut{to{opacity:0}}',
    '@keyframes nsLetter{from{opacity:0;transform:translateY(calc(var(--u)*30)) rotate(-2deg) scale(.9)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){#nscn *{animation-duration:.01s!important;transition:none!important}}'
  ].join('\n');

  var SD = N.SceneDom = {
    root: null,
    ensure: function (game) {
      if (!document.getElementById('nscn-css')) { var st = document.createElement('style'); st.id = 'nscn-css'; st.textContent = CSS; document.head.appendChild(st); }
      if (!this.root) {
        var r = this.root = document.createElement('div'); r.id = 'nscn'; document.body.appendChild(r);
        var self = this, fit = function () { self.fit(); };
        window.addEventListener('resize', fit); window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
        setInterval(fit, 700);
      }
      this.game = game; this.fit();
      return this.root;
    },
    fit: function () {
      if (!this.root || !this.game || !this.game.canvas) return;
      var c = this.game.canvas.getBoundingClientRect(), s = this.root.style;
      s.left = c.left + 'px'; s.top = c.top + 'px'; s.width = c.width + 'px'; s.height = c.height + 'px';
      s.setProperty('--u', (c.height / 270).toFixed(4) + 'px');
    },
    el: function (tag, cls, html, parent) {
      var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html;
      (parent || this.root).appendChild(e); return e;
    }
  };

  /* ---------------- céu compartilhado (título/final) ---------------- */
  function nightSky(scene, opts) {
    opts = opts || {};
    var rm = reduced(), rnd = N.util.rng(opts.seed || 3);
    var sky = scene.add.tileSprite(0, 0, N.W, N.H, 'skyswirl').setOrigin(0).setTileScale(2.2, 2.2).setDepth(-20);
    sky.layer2 = scene.add.tileSprite(0, 0, N.W, N.H, 'skyswirl').setOrigin(0).setTileScale(3.2, 3.2).setAlpha(0.2).setBlendMode(Phaser.BlendModes.ADD).setDepth(-19.5);
    if (scene.textures.exists('moon')) {
      var mx = opts.moonX || (N.W - 70), my = opts.moonY || 40;
      scene.add.image(mx, my, 'w_glowMoon').setAlpha(0.65).setScale(2.2).setBlendMode(Phaser.BlendModes.ADD).setDepth(-19);
      scene.add.image(mx, my, 'moon').setScale(1.3).setDepth(-18);
    }
    for (var i = 0; i < (opts.stars || 60); i++) {
      var big = rnd() < 0.15;
      var st = scene.add.image(rnd() * N.W, rnd() * N.H * 0.7, big ? 'star' : 'sparkle').setAlpha(0.3 + rnd() * 0.6).setDepth(-17);
      if (big) {
        st.setScale(0.6 + rnd() * 0.5);
        var halo = scene.add.image(st.x, st.y, 'w_glowCream').setAlpha(0.3).setScale(0.45).setBlendMode(Phaser.BlendModes.ADD).setDepth(-18);
        if (!rm) scene.tweens.add({ targets: halo, scale: 0.65, alpha: 0.12, duration: 1500 + rnd() * 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: rnd() * 1500 });
      }
      if (!rm) scene.tweens.add({ targets: st, alpha: 0.12, duration: 800 + rnd() * 1800, yoyo: true, repeat: -1, delay: rnd() * 2000, ease: 'Sine.easeInOut' });
    }
    if (scene.textures.exists('w_hills')) scene.add.tileSprite(0, N.H - 60 - (opts.hillLift || 0), N.W, 60, 'w_hills').setOrigin(0).setDepth(-15);
    return sky;
  }
  function ensureGlow(scene) {
    [['w_glowGold', '244,196,48'], ['w_glowWarm', '255,184,84'], ['w_glowMoon', '244,228,150'], ['w_glowBlue', '150,190,255'], ['w_glowCream', '255,244,200']].forEach(function (d) {
      if (scene.textures.exists(d[0])) return;
      var cc = scene.textures.createCanvas(d[0], 64, 64), gg = cc.getContext();
      var rg = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, 'rgba(' + d[1] + ',1)'); rg.addColorStop(0.35, 'rgba(' + d[1] + ',.42)'); rg.addColorStop(1, 'rgba(' + d[1] + ',0)');
      gg.fillStyle = rg; gg.fillRect(0, 0, 64, 64); cc.refresh();
    });
    if (!scene.textures.exists('w_vig')) {
      var vc = scene.textures.createCanvas('w_vig', Math.round(N.W / 2), 135), vg = vc.getContext();
      var vw = Math.round(N.W / 2), vr = vg.createRadialGradient(vw / 2, 70, 40, vw / 2, 70, 150 * vw / 240);
      vr.addColorStop(0, 'rgba(5,13,34,0)'); vr.addColorStop(0.6, 'rgba(5,13,34,.12)'); vr.addColorStop(1, 'rgba(5,13,34,.6)');
      vg.fillStyle = vr; vg.fillRect(0, 0, vw, 135); vc.refresh();
    }
    if (scene.textures.exists('w_glow')) return;
    var c = scene.textures.createCanvas('w_glow', 64, 64), g = c.getContext();
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); c.refresh();
  }
  function ensureHills(scene) {
    if (scene.textures.exists('w_hills')) return;
    var h = scene.textures.createCanvas('w_hills', 480, 60), k = h.getContext(), x;
    k.fillStyle = '#16306a'; k.beginPath(); k.moveTo(0, 60);
    for (x = 0; x <= 480; x += 4) k.lineTo(x, 26 + 10 * Math.sin(x * Math.PI * 2 * 10 / 480) + 6 * Math.sin(x * Math.PI * 2 * 25 / 480 + 2));
    k.lineTo(480, 60); k.closePath(); k.fill();
    k.fillStyle = '#0f2352'; k.beginPath(); k.moveTo(0, 60);
    for (x = 0; x <= 480; x += 4) k.lineTo(x, 40 + 7 * Math.sin(x * Math.PI * 2 * 15 / 480 + 1) + 4 * Math.sin(x * Math.PI * 2 * 37 / 480));
    k.lineTo(480, 60); k.closePath(); k.fill(); h.refresh();
  }
  function playIf(spr, key) { if (spr.scene.anims.exists(key)) spr.play(key); }
  function shadowUnder(scene, spr, w) {
    if (scene.textures.exists('shadow')) return scene.add.image(spr.x, spr.y - 1, 'shadow').setScale(w || 0.9, 1).setAlpha(0.8).setDepth(spr.depth - 0.5);
    return scene.add.ellipse(spr.x, spr.y - 1, 12, 4, 0x050d22, 0.35).setDepth(spr.depth - 0.5);
  }
  function fireflies(scene, n, y0, y1) {
    var rm = reduced(), rnd = N.util.rng(41), key = scene.textures.exists('firefly') ? 'firefly' : 'sparkle';
    for (var i = 0; i < n; i++) {
      var x = rnd() * N.W, y = y0 + rnd() * (y1 - y0);
      var f = scene.add.image(x, y, key).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.8).setDepth(8);
      if (!rm) {
        scene.tweens.add({ targets: f, alpha: 0.05, duration: 700 + rnd() * 1300, yoyo: true, repeat: -1, delay: rnd() * 1500 });
        scene.tweens.add({ targets: f, x: x + (rnd() - 0.5) * 50, y: y + (rnd() - 0.5) * 26, duration: 2600 + rnd() * 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
  }

  /* =============================== BOOT =============================== */
  class BootScene extends Phaser.Scene {
    constructor() { super('boot'); }
    create() {
      try { N.Sprites.make(this); } catch (e) { console.error('sprites', e); if (N.Stub && N.Sprites !== N.Stub.Sprites) { N.Sprites = N.Stub.Sprites; N.Sprites.make(this); } }
      ensureGlow(this); ensureHills(this);
      if (this.scene.manager.keys.ui) this.scene.launch('ui');
      this.scene.start('title');
    }
  }

  /* =============================== TITLE ============================== */
  class TitleScene extends Phaser.Scene {
    constructor() { super('title'); }
    create() {
      var s = this, rm = reduced();
      this.sky = nightSky(this, { seed: 11, stars: 70 });
      // vila em silhueta + personagens
      var T = N.Sprites && N.Sprites.T, tex = this.textures.get('tiles');
      if (T && tex) {
        var row = [T.cypress, -1, T.roof, T.roof, T.roof, -1, -1, T.tree, -1, T.roof, T.roof, -1, T.cypress, T.tree, -1, T.roof, T.roof, T.roof, -1, T.cypress];
        var row2 = [T.cypress, -1, T.wall, T.window, T.wall, -1, -1, T.tree, -1, T.window, T.wall, -1, T.cypress, T.tree, -1, T.wall, T.window, T.wall, -1, T.cypress];
        var y0 = N.H - 48;
        for (var i = 0, nt = Math.ceil(N.W / 16) + 1; i < nt; i++) {
          var x = i * 16, a = row[i % row.length], b = row2[i % row2.length];
          this.add.image(x, y0 + 32, 'tiles', i % 3 ? T.grass : T.grass2).setOrigin(0).setDepth(-10);
          var bk = b === T.cypress && this.textures.exists('cypressTall') ? -1 : b;
          this.add.image(x, y0 + 16, 'tiles', bk >= 0 && tex.has(bk) ? bk : T.grass).setOrigin(0).setDepth(-10);
          if (a >= 0 && a !== T.cypress && tex.has(a)) this.add.image(x, y0, 'tiles', a).setOrigin(0).setDepth(-10);
          if (b === T.cypress && this.textures.exists('cypressTall')) this.add.image(x + 8, y0 + 32, 'cypressTall').setOrigin(0.5, 1).setDepth(-9);
          else if (a === T.cypress && tex.has(a)) this.add.image(x, y0, 'tiles', a).setOrigin(0).setDepth(-10);
          if (b === T.window) {
            var wg = this.add.image(x + 8, y0 + 24, 'w_glowWarm').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55).setScale(0.7).setDepth(-8);
            if (!rm) this.tweens.add({ targets: wg, alpha: 0.3, duration: 1300 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          }
          if (this.textures.exists('sunflower') && (i % 4 === 1)) this.add.image(x + 8, y0 + 40, 'sunflower').setOrigin(0.5, 1).setDepth(-8);
        }
        this.add.rectangle(0, y0 + 30, N.W, 4, 0xc9a65a).setOrigin(0).setDepth(-9).setAlpha(0.9);
      }
      var gy = N.H - 18, px = Math.round(N.W * 0.75);
      this.f = this.add.sprite(px, gy, 'felipe').setOrigin(0.5, 1).setDepth(5);
      this.v = this.add.sprite(px + 18, gy, 'vittorya').setOrigin(0.5, 1).setDepth(5);
      this.c = this.add.sprite(px + 38, gy + 1, 'lininho').setOrigin(0.5, 1).setDepth(5);
      playIf(this.f, 'felipe-idle-right'); playIf(this.v, 'vittorya-idle-left'); playIf(this.c, 'lininho-sit');
      [this.f, this.v, this.c].forEach(function (c) { shadowUnder(s, c, c === s.c ? 0.75 : 0.9); });
      fireflies(this, 26, 120, N.H - 20);
      this.add.image(0, 0, 'w_vig').setOrigin(0).setDisplaySize(N.W, N.H).setDepth(20);
      var h = this.add.image(px + 9, gy - 30, this.textures.exists('heartBig') ? 'heartBig' : 'heart').setDepth(6);
      if (!rm) this.tweens.add({ targets: h, y: gy - 35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.cameras.main.fadeIn(rm ? 0 : 700, 8, 22, 52);
      music('vila');

      // DOM
      var root = SD.ensure(this.game);
      var box = this.box = SD.el('div', 'ns-title');
      SD.el('div', 'ns-kick', 'Felipe &amp; Vittorya · e o Lininho', box);
      SD.el('h1', null, 'A Noite<br>dos Neneins', box);
      SD.el('div', 'ns-sub', 'um passeio sob a noite estrelada', box);
      var menu = SD.el('div', 'ns-menu', null, box);
      this.items = [];
      var fin = (N.STORY && N.STORY.places || []).filter(function (p) { return p.final; })[0];
      if (N.hasSave()) this.items.push({ label: 'Continuar', fn: function () { s.go('world'); } });
      this.items.push({ label: 'Novo jogo', ghost: N.hasSave(), fn: function (btn) {
        if (N.hasSave() && !btn._sure) { btn._sure = true; btn.textContent = 'Apagar e recomeçar?'; sfx('click', { pitch: 0.8 }); return; }
        N.reset(); s.go('world');
      } });
      if (fin && N.state.done && N.state.done[fin.id]) this.items.push({ label: 'Nossa carta', ghost: true, fn: function () { s.go('ending'); } });
      this.items.forEach(function (it, i) {
        var b = it.btn = SD.el('button', 'btn' + (it.ghost ? ' ghost' : ''), esc(it.label), menu);
        b.addEventListener('click', function (e) { e.preventDefault(); s.sel = i; s.mark(); it.fn(b); });
        b.addEventListener('pointerenter', function () { s.sel = i; s.mark(); });
      });
      SD.el('div', 'ns-foot', N.isTouch ? 'toque para escolher' : 'setas · Enter · F tela cheia', box);
      this.sel = 0; this.mark();
      setTimeout(function () { try { s.items[0].btn.focus({ preventScroll: true }); } catch (e) {} }, 60);

      this.onKey = function (e) {
        if (s.leaving) return;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') { s.sel = (s.sel + 1) % s.items.length; s.mark(true); e.preventDefault(); }
        else if (e.code === 'ArrowUp' || e.code === 'KeyW') { s.sel = (s.sel + s.items.length - 1) % s.items.length; s.mark(true); e.preventDefault(); }
        else if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') && !(e.target && e.target.tagName === 'BUTTON')) {
          if (e.repeat) return; e.preventDefault(); var it = s.items[s.sel]; it.fn(it.btn);
        }
      };
      window.addEventListener('keydown', this.onKey);
      this.events.once('shutdown', function () { window.removeEventListener('keydown', s.onKey); if (s.box) s.box.remove(); s.box = null; });
      if (N.Controls) N.Controls.action = false;
      void root;
    }
    mark(focus) {
      var s = this;
      this.items.forEach(function (it, i) { it.btn.classList.toggle('sel', i === s.sel); });
      if (focus) { sfx('click', { pitch: 1.4 }); try { this.items[this.sel].btn.focus({ preventScroll: true }); } catch (e) {} }
    }
    go(key) {
      if (this.leaving) return; this.leaving = true;
      var s = this;
      if (N.enterFullscreen) N.enterFullscreen();   // tela cheia ao começar
      sfx('open');
      if (this.box) { this.box.style.transition = 'opacity .4s'; this.box.style.opacity = '0'; }
      var cam = this.cameras.main;
      cam.fadeOut(reduced() ? 100 : 600, 8, 22, 52);
      cam.once('camerafadeoutcomplete', function () { s.scene.start(key); });
    }
    update(time) {
      if (this.sky && !reduced()) { this.sky.tilePositionX = time * 0.004; this.sky.layer2.tilePositionX = -time * 0.003; this.sky.layer2.tilePositionY = Math.sin(time / 4000) * 6; }
      if (N.Controls) N.Controls.action = false;
    }
  }

  /* =============================== ENDING ============================= */
  class EndingScene extends Phaser.Scene {
    constructor() { super('ending'); }
    create() {
      var s = this, rm = reduced();
      this.leaving = false; this.letterOpen = false; this.page = 0;
      music('amor');
      this.sky = nightSky(this, { seed: 28, stars: 80, moonX: 60, moonY: 34, hillLift: 4 });
      // os três no morrinho olhando o céu
      var gy = N.H - 14;
      this.add.ellipse(N.W / 2, N.H + 10, 220, 54, 0x0b1a40).setDepth(-12);
      var f = this.add.sprite(N.W / 2 - 10, gy, 'felipe').setOrigin(0.5, 1);
      var v = this.add.sprite(N.W / 2 + 6, gy, 'vittorya').setOrigin(0.5, 1);
      var c = this.add.sprite(N.W / 2 + 24, gy + 1, 'lininho').setOrigin(0.5, 1);
      playIf(f, 'felipe-idle-up'); playIf(v, 'vittorya-idle-up'); playIf(c, 'lininho-sit');
      [f, v, c].forEach(function (k) { shadowUnder(s, k, k === c ? 0.75 : 0.9); });
      fireflies(this, 22, 150, N.H - 10);

      // constelação em coração: uma estrela por lugar
      var places = ((N.STORY && N.STORY.places) || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      var n = Math.max(places.length, 1), cx = N.W / 2, cy = 92;
      this.pts = [];
      for (var i = 0; i < n; i++) {
        var t = Math.PI + i * (Math.PI * 2 / n);
        var x = 16 * Math.pow(Math.sin(t), 3), y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        this.pts.push({ x: cx + x * 5, y: cy + y * 4 - 6 });
      }
      this.lines = this.add.graphics().setDepth(-8);
      this.cstars = this.pts.map(function (p) {
        var g = s.add.image(p.x, p.y, 'w_glowGold').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setScale(0.55).setDepth(-7);
        var st = s.add.image(p.x, p.y, 'memoryStar').setAlpha(0).setScale(0.2).setDepth(-6);
        return { g: g, st: st };
      });

      var root = SD.ensure(this.game);
      this.cap = SD.el('div', 'ns-cap', '');
      this.cap.style.opacity = '0';
      this.cameras.main.fadeIn(rm ? 0 : 1200, 8, 22, 52);

      var step = rm ? 120 : 520, k = 0;
      this.lit = 0;
      var lightOne = function () {
        if (s.leaving) return;
        if (k >= n) { s.allLit(); return; }
        var idx = k++, cs = s.cstars[idx], p = places[idx];
        s.lit = idx + 1;
        sfx('star', { pitch: 0.8 + idx * 0.05 });
        s.tweens.add({ targets: cs.st, alpha: 1, scale: 0.8, duration: rm ? 1 : 420, ease: 'Back.easeOut' });
        s.tweens.add({ targets: cs.g, alpha: 0.7, duration: rm ? 1 : 600 });
        if (!rm) s.tweens.add({ targets: cs.g, scale: 0.75, duration: 1400, yoyo: true, repeat: -1, delay: 600, ease: 'Sine.easeInOut' });
        s.drawLines();
        if (p) { s.cap.innerHTML = esc(p.name) + (p.date ? '<small>' + esc(p.date) + '</small>' : ''); s.cap.style.opacity = '1'; }
        s.time.delayedCall(step, lightOne);
      };
      this.time.delayedCall(rm ? 200 : 1400, lightOne);

      this.onKey = function (e) {
        if (s.leaving) return;
        var onBtn = e.target && e.target.tagName === 'BUTTON';
        var fwd = e.code === 'ArrowRight' || ((e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') && !onBtn);
        if (e.repeat) return;
        if (!s.letterOpen) {
          if (fwd && s.ready) { e.preventDefault(); s.openLetter(s.lastPage || 0); }
          return;
        }
        if (fwd) { e.preventDefault(); s.turn(1); }
        else if (e.code === 'ArrowLeft') { e.preventDefault(); s.turn(-1); }
        else if (e.code === 'Escape') { s.closeLetter(); }
      };
      window.addEventListener('keydown', this.onKey);
      this.input.on('pointerdown', function () { if (!s.letterOpen && s.ready && !s.leaving) s.openLetter(s.lastPage || 0); });
      this.events.once('shutdown', function () {
        window.removeEventListener('keydown', s.onKey);
        [s.cap, s.openBtn, s.ov, s.reopen].forEach(function (e) { if (e) e.remove(); });
        if (N.ui) N.ui.scrollingLetter = false;
      });
      void root;
    }

    drawLines() {
      var g = this.lines; g.clear();
      g.lineStyle(1, 0xffe58a, 0.45);
      for (var i = 1; i < this.lit; i++) g.lineBetween(this.pts[i - 1].x, this.pts[i - 1].y, this.pts[i].x, this.pts[i].y);
      if (this.lit === this.pts.length && this.lit > 2) g.lineBetween(this.pts[this.lit - 1].x, this.pts[this.lit - 1].y, this.pts[0].x, this.pts[0].y);
    }

    allLit() {
      var s = this;
      sfx('win');
      this.cap.innerHTML = 'Todas as nossas estrelas estão acesas.<small>e ainda tem muito céu pra gente</small>';
      if (!reduced()) {
        for (var i = 0; i < 24; i++) {
          var h = this.add.image(N.W / 2 - 70 + Math.random() * 140, N.H - 30, 'heart').setDepth(4).setAlpha(0).setScale(0.6 + Math.random() * 0.5);
          this.tweens.add({ targets: h, y: 40 + Math.random() * 100, alpha: { from: 0.9, to: 0 }, duration: 2600 + Math.random() * 1800, delay: i * 120, ease: 'Sine.easeOut' });
        }
      }
      this.time.delayedCall(reduced() ? 300 : 2200, function () {
        if (s.leaving) return;
        s.cap.style.opacity = '0';
        s.ready = true;
        s.openBtn = SD.el('div', 'ns-open');
        var b = SD.el('button', 'btn', 'Abrir a carta ✉', s.openBtn);
        b.addEventListener('click', function (e) { e.preventDefault(); s.openLetter(0); });
        setTimeout(function () { try { b.focus({ preventScroll: true }); } catch (e) {} }, 50);
      });
    }

    pages() {
      var E = (N.STORY && N.STORY.ending) || {}, L = E.letter || [], hl = E.highlight || [];
      var pages = [], cur = [], len = 0, LIM = 640;
      L.forEach(function (p, i) {
        var h = hl.indexOf(i) >= 0;
        if (cur.length && len + p.length > LIM) { pages.push(cur); cur = []; len = 0; }
        cur.push({ t: p, hl: h }); len += p.length;
      });
      if (cur.length) pages.push(cur);
      if (!pages.length) pages.push([]);
      return pages;
    }

    openLetter(page) {
      var s = this, E = (N.STORY && N.STORY.ending) || {};
      if (this.letterOpen) return;
      this.letterOpen = true;
      if (this.openBtn) { this.openBtn.remove(); this.openBtn = null; }
      if (this.reopen) { this.reopen.remove(); this.reopen = null; }
      if (N.ui) N.ui.scrollingLetter = true;
      sfx('open');
      this.P = this.pages();
      var ov = this.ov = SD.el('div', 'ns-ov');
      var L = SD.el('div', 'ns-letter', null, ov);
      SD.el('h2', null, esc(E.letterTitle || 'Para você'), L);
      SD.el('div', 'ns-hearts', '♥', L);
      this.bodyEl = SD.el('div', 'ns-body', null, L);
      var nav = SD.el('div', 'ns-nav', null, L);
      this.prevB = SD.el('button', null, '‹', nav); this.prevB.setAttribute('aria-label', 'página anterior');
      this.numEl = SD.el('span', null, '', nav);
      this.nextB = SD.el('button', null, '›', nav); this.nextB.setAttribute('aria-label', 'próxima página');
      this.prevB.addEventListener('click', function (e) { e.stopPropagation(); s.turn(-1); });
      this.nextB.addEventListener('click', function (e) { e.stopPropagation(); s.turn(1); });
      var sx = null;
      this.bodyEl.addEventListener('pointerdown', function (e) { sx = e.clientX; });
      this.bodyEl.addEventListener('pointerup', function (e) {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        if (sx == null) return;
        var dx = e.clientX - sx; sx = null;
        if (window.getSelection && String(window.getSelection()).length > 2) return;
        s.turn(dx > 40 ? -1 : 1);
      });
      this.showPage(Math.min(page || 0, this.P.length - 1), true);
    }

    showPage(i, silent) {
      var s = this, E = (N.STORY && N.STORY.ending) || {}, P = this.P;
      this.page = i; this.lastPage = i;
      var html = P[i].map(function (p) { return '<p' + (p.hl ? ' class="hl"' : '') + '>' + esc(p.t) + '</p>'; }).join('');
      var last = i === P.length - 1;
      if (last) {
        if (E.signature) html += '<div class="sig">' + esc(E.signature) + '</div>';
        if (E.ps) html += '<div class="ps">P.S.: ' + esc(E.ps) + '</div>';
        if (E.date) html += '<div class="dt">' + esc(E.date) + '</div>';
        html += '<div class="end"><button class="btn ghost" data-a="sky">Ver nosso céu</button><button class="btn" data-a="title">Voltar ao início</button></div>';
      }
      this.bodyEl.innerHTML = html;
      this.bodyEl.scrollTop = 0;
      this.numEl.textContent = (i + 1) + ' / ' + P.length;
      this.prevB.disabled = i === 0; this.nextB.disabled = last;
      if (last) {
        this.bodyEl.querySelectorAll('button[data-a]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            if (b.dataset.a === 'sky') s.closeLetter(); else s.toTitle();
          });
        });
      }
      if (!silent) sfx('page');
    }

    turn(d) {
      if (!this.letterOpen) return;
      var b = this.bodyEl;
      // se a página tem rolagem, rola antes de virar
      if (d > 0 && b.scrollHeight - b.clientHeight - b.scrollTop > 4) { b.scrollBy({ top: b.clientHeight * 0.8, behavior: reduced() ? 'auto' : 'smooth' }); return; }
      var n = this.page + d;
      if (n < 0 || n >= this.P.length) return;
      this.showPage(n);
    }

    closeLetter() {
      var s = this;
      if (!this.letterOpen) return;
      this.letterOpen = false;
      if (N.ui) N.ui.scrollingLetter = false;
      sfx('close');
      var ov = this.ov; this.ov = null;
      if (ov) { ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 300); }
      this.reopen = SD.el('div', 'ns-reopen', N.isTouch ? 'toque para reler a carta' : 'toque ou Enter para reler a carta');
      void s;
    }

    toTitle() {
      var s = this;
      if (this.leaving) return; this.leaving = true;
      if (this.ov) { this.ov.classList.add('out'); }
      sfx('click');
      music('vila');
      var cam = this.cameras.main;
      cam.fadeOut(reduced() ? 100 : 900, 8, 22, 52);
      cam.once('camerafadeoutcomplete', function () { s.scene.start('title'); });
    }

    update(time) {
      if (this.sky && !reduced()) { this.sky.tilePositionX = time * 0.003; this.sky.layer2.tilePositionX = -time * 0.0025; this.sky.layer2.tilePositionY = Math.sin(time / 4000) * 6; }
      if (N.Controls) N.Controls.action = false;
    }
  }

  N.scenes.push(BootScene, TitleScene, EndingScene);
})();
