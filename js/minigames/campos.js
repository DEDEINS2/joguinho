/* mg-campos · "Cestinha de delícias" (C). Campos do Jordão à noite: a Vittorya segura a cestinha
   e pega o que cai do céu (fondue, morangos, bolinho rosa com lacinho e estrelas).
   Nada é punitivo: o que cai no chão só some. Meta: 15 delícias.
   Controles: ← → (ou A D / joystick N.Controls.x) ou arrastar/tocar onde a cesta deve ir. */
(function () {
  'use strict';
  var N = window.N, MG = N.MG;
  /* textos nítidos (DOM, Nunito) por cima do canvas: legíveis no celular */
  function lbl(s, x, y, str, o) { var L = MG.label(s, x, y, str, o); (s._lbls || (s._lbls = [])).push(L); return L; }
  function pop(s, x, y, str, color, size) {
    var L = lbl(s, x, y, str, { size: size || 12, color: color || '#fff4c9', weight: 800, bg: 'rgba(5,13,34,.72)' });
    s.tweens.add({ targets: L, y: y - (s.rm ? 5 : 16), duration: 900, delay: 100, ease: 'Cubic.easeOut' });
    s.tweens.add({ targets: L, alpha: 0, duration: 350, delay: s.rm ? 900 : 750, onComplete: function () { L.destroy(); } });
    return L;
  }
  function hideLabels(s) { (s._lbls || []).forEach(function (L) { L.setVisible(false); }); }
  function sfx(n, o) { try { if (N.Audio && N.Audio.sfx) N.Audio.sfx(n, o); } catch (e) {} }

  var GOAL = 15;
  var SPEED = 230;      // cesta no teclado (px/s)
  var BASKET_Y = 238;   // base da cesta
  var KINDS = [
    { key: 'mg_fondue', w: 3, label: 'fondue!', color: '#f4c430' },
    { key: 'mg_morango', w: 4, label: 'morango!', color: '#ff9fb4' },
    { key: 'mg_bolinho', w: 3, label: 'bolinho!', color: '#ffb3c7' },
    { key: 'mg_star', w: 1.4, label: 'estrela! ★', color: '#fff4c9', bonus: 1 }
  ];

  class CamposGame extends MG.Base {
    constructor() { super('mg-campos'); }

    create() {
      var s = this;
      this.setup({ bg: '#0b1d4f', skipMs: 35000 });
      var W = this.W;
      this.makeTex();
      this.buildScene();

      this.vitto = MG.char(this, 'vittorya', W / 2, BASKET_Y - 4, 2, 0).setDepth(20);
      this.basket = this.add.image(W / 2, BASKET_Y, 'mg_basket').setOrigin(0.5, 1).setScale(2).setDepth(22);
      this.pile = []; // delícias guardadinhas na cesta
      this.items = [];
      this.caught = 0; this.bonus = 0;
      this.spawnT = 900; this.targetX = null;
      this.setProgress(0);

      this.input.on('pointerdown', function (p) { if (!s.celebrating) s.targetX = p.x; });
      this.input.on('pointermove', function (p) { if (!s.celebrating && p.isDown) s.targetX = p.x; });
      var up = function () { s.targetX = null; };
      this.input.on('pointerup', up);
      this.input.on('pointerupoutside', up);
    }

    buildScene() {
      var W = this.W, H = this.H, i, g;
      this.add.image(0, 0, 'mg_csky').setOrigin(0).setDisplaySize(W, H).setDepth(0);
      MG.starfield(this, 22, 1);
      this.add.image(80, 50, 'moon').setDepth(1);
      // redemoinho no céu
      g = this.add.graphics().setDepth(1);
      g.lineStyle(2, 0x7fb0e8, 0.18);
      var kx = W / 480;
      for (i = 0; i < 4; i++) { g.beginPath(); g.arc((170 + i * 90) * kx, 58 + (i % 2) * 16, 16 + (i % 2) * 6, 0.4, 5.0); g.strokePath(); }
      // montanhas ao fundo (com neve na pontinha)
      g = this.add.graphics().setDepth(2);
      var sx = function (pts) { return pts.map(function (p) { return [Math.round(p[0] * kx), p[1]]; }); };
      var far = sx([[0, 170], [60, 120], [120, 150], [190, 96], [260, 140], [330, 108], [400, 146], [460, 118], [480, 140]]);
      g.fillStyle(0x1c3566, 1); this.poly(g, far, H);
      g.fillStyle(0xcfe0ff, 0.8);
      sx([[60, 120], [190, 96], [330, 108], [460, 118]]).forEach(function (p) { g.fillTriangle(p[0] - 9, p[1] + 10, p[0], p[1], p[0] + 9, p[1] + 10); });
      // morro do meio
      g.fillStyle(0x15284f, 1); this.poly(g, sx([[0, 196], [90, 168], [200, 186], [300, 162], [400, 182], [480, 170]]), H);
      // pinheiros (araucárias de Campos)
      for (i = 0; 8 + i * 31 < W + 8; i++) {
        var px = 8 + i * 31 + (i % 3) * 5, py = 190 - (i % 4) * 5;
        g.fillStyle(0x0b2a22, 1).fillRect(px - 1, py - 4, 2, 12);
        g.fillStyle(0x123b34, 1).fillTriangle(px - 8, py - 2, px, py - 10, px + 8, py - 2);
        g.fillStyle(0x0f3329, 1).fillTriangle(px - 6, py - 8, px, py - 15, px + 6, py - 8);
      }
      // chalés
      var cx = [54 * kx, 150 * kx, 330 * kx, 418 * kx].map(Math.round);
      for (i = 0; i < cx.length; i++) this.chalet(g, cx[i], 214 - (i % 2) * 6, i);
      // chão gramado com neblina
      g.fillStyle(0x163a3a, 1).fillRect(0, BASKET_Y - 8, W, H - BASKET_Y + 8);
      g.fillStyle(0x1d4a4a, 1).fillRect(0, BASKET_Y - 8, W, 2);
      for (i = 0; i < 40; i++) g.fillStyle(0x245757, 1).fillRect((i * 37) % W, BASKET_Y - 4 + (i % 3) * 6, 2, 1);
      var mist = this.add.rectangle(0, 200, W, 30, 0xcfe0ff, 0.06).setOrigin(0).setDepth(3);
      if (!this.rm) this.tweens.add({ targets: mist, alpha: 0.5, duration: 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // Felipe e Lininho torcendo do lado
      this.felipe = MG.char(this, 'felipe', 26, BASKET_Y - 2, 2, 0).setDepth(18);
      MG.bob(this, this.felipe, 1, 500);
      if (this.textures.exists('lininho')) MG.char(this, 'lininho', W - 24, BASKET_Y - 2, 1.5, 0).setDepth(18);
    }

    poly(g, pts, H) {
      g.beginPath(); g.moveTo(pts[0][0], H);
      for (var i = 0; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.lineTo(pts[pts.length - 1][0], H); g.closePath(); g.fillPath();
    }

    chalet(g, x, y, i) {
      var w = 34, h = 20, walls = [0x6b4a33, 0x7a5634, 0x5e4130, 0x8a5a2b];
      g.fillStyle(walls[i % 4], 1).fillRect(x - w / 2, y - h, w, h);
      for (var k = 0; k < 4; k++) g.fillStyle(0x4a3322, 1).fillRect(x - w / 2, y - h + 4 + k * 5, w, 1);
      // telhado bem inclinado, estilo enxaimel/alpino
      g.fillStyle(0x7a3b4b, 1).fillTriangle(x - w / 2 - 4, y - h + 1, x, y - h - 22, x + w / 2 + 4, y - h + 1);
      g.fillStyle(0xcfe0ff, 0.55).fillTriangle(x - 5, y - h - 15, x, y - h - 22, x + 5, y - h - 15);
      g.fillStyle(0x4a3322, 1).fillRect(x - 1, y - h - 18, 2, 18);
      // janelas acesas e porta
      g.fillStyle(0xf4c430, 1).fillRect(x - 12, y - h + 5, 6, 6).fillRect(x + 6, y - h + 5, 6, 6);
      g.fillStyle(0xfff4c9, 1).fillRect(x - 3, y - h - 10, 6, 5);
      g.fillStyle(0x3a2a1e, 1).fillRect(x - 3, y - 9, 6, 9);
      // chaminé
      g.fillStyle(0x4d5f86, 1).fillRect(x + 8, y - h - 16, 4, 8);
    }

    makeTex() {
      if (!this.textures.exists('mg_csky')) {
        var c = this.textures.createCanvas('mg_csky', 120, 68), x = c.getContext();
        var bands = ['#081634', '#0b1d4f', '#10275f', '#173170', '#203c7c', '#2c4686', '#3a4f8c'];
        for (var i = 0; i < bands.length; i++) { x.fillStyle = bands[i]; x.fillRect(0, Math.floor(i * 68 / bands.length), 120, Math.ceil(68 / bands.length) + 1); }
        c.refresh();
      }
      MG.pix(this, 'mg_fondue', [
        '......f.....',
        '.....f......',
        '....m.......',
        '.YYYYYYYYYY.',
        'KYYYYyYYYYYK',
        'KRRRRRRRRRRK',
        'KRRWRRRRWRRK',
        '.KRRRRRRRRK.',
        '..KKKKKKKK..',
        '...k....k...',
        '..kkk..kkk..'
      ], { f: '#cfd3e6', m: '#e8a33a', Y: '#f4c430', y: '#fff4c9', K: '#5a1e2a', R: '#c0392b', W: '#ff8a80', k: '#3a2a1e' });
      MG.pix(this, 'mg_morango', [
        '...ggg...',
        '..ggGgg..',
        '.rrrgrrr.',
        'rrwrrrrrr',
        'rrrrrwrrr',
        'rwrrrrrrr',
        '.rrrrwrr.',
        '..rrrrr..',
        '...rrr...',
        '....r....'
      ], { g: '#2e8b57', G: '#7ccf8a', r: '#e8344e', w: '#ffd3df' });
      // bolinho rosa com lacinho (genérico, sem personagem)
      MG.pix(this, 'mg_bolinho', [
        '..bb...bb..',
        '..bbbBbbb..',
        '...b...b...',
        '..ppppppp..',
        '.ppwppppwp.',
        'ppppppwpppp',
        '.ppppppppp.',
        '.CcCcCcCcC.',
        '..CcCcCcC..',
        '..CcCcCcC..',
        '...CCCCC...'
      ], { b: '#e8344e', B: '#ff8a9a', p: '#ffb3c7', w: '#ffffff', C: '#c98a3a', c: '#e8b06a' });
      MG.pix(this, 'mg_basket', [
        '.....hhhhhhhhhh.....',
        '....h..........h....',
        '...h............h...',
        '..h..............h..',
        'oooooooooooooooooooo',
        'OoOoOoOoOoOoOoOoOoOo',
        'oOoOoOoOoOoOoOoOoOoO',
        '.OoOoOoOoOoOoOoOoOo.',
        '.oOoOoOoOoOoOoOoOoO.',
        '..OoOoOoOoOoOoOoOo..',
        '..oOoOppppppOoOoOo..',
        '...OOOOOOOOOOOOOO...'
      ], { h: '#8a5a2b', o: '#c98a3a', O: '#a8702e', p: '#ff6f91' });
    }

    spawn() {
      var tot = 0, i;
      for (i = 0; i < KINDS.length; i++) tot += KINDS[i].w;
      var r = Math.random() * tot, kind = KINDS[0];
      for (i = 0; i < KINDS.length; i++) { r -= KINDS[i].w; if (r <= 0) { kind = KINDS[i]; break; } }
      // não cai longe demais da última (fica alcançável)
      var lx = this.lastSpawnX === undefined ? this.W / 2 : this.lastSpawnX;
      var x = Phaser.Math.Clamp(lx + Phaser.Math.Between(-170, 170), 40, this.W - 40);
      this.lastSpawnX = x;
      var img = this.add.image(x, 22, kind.key).setScale(2).setDepth(15);
      if (kind.key === 'mg_star' && !this.rm) this.tweens.add({ targets: img, angle: 360, duration: 2000, repeat: -1 });
      var speed = 52 + Math.min(30, this.caught * 2) + Math.random() * 14;
      this.items.push({ img: img, kind: kind, vy: speed, x0: x, ph: Math.random() * 6 });
    }

    catchItem(it) {
      var s = this, b = this.basket;
      this.caught++;
      if (it.kind.bonus) this.bonus += it.kind.bonus;
      sfx(it.kind.key === 'mg_star' ? 'star' : 'heart', { pitch: 1 + (this.caught % 5) * 0.05 });
      pop(this, it.img.x, b.y - 34, it.kind.label, it.kind.color, 12);
      this.burst(it.img.x, b.y - 22, it.kind.key === 'mg_star' ? 8 : 4, 'sparkle', { dist: 18 });
      if (this.caught % 5 === 0) this.burst(this.vitto.x, this.vitto.y - 50, 4, 'heart', { dist: 20, up: 14 });
      // guarda na cestinha (só as últimas 8 ficam aparecendo)
      it.img.setScale(1).setAngle(0).setDepth(21);
      this.tweens.killTweensOf(it.img);
      var slot = { img: it.img, dx: Phaser.Math.Between(-12, 12), dy: -16 - Math.random() * 4 };
      this.pile.push(slot);
      if (this.pile.length > 8) this.pile.shift().img.destroy();
      if (!this.rm) {
        b.setScale(2.2, 1.8);
        this.tweens.add({ targets: b, scaleX: 2, scaleY: 2, duration: 160, ease: 'Back.easeOut' });
      }
      this.setProgress(this.caught / GOAL);
      if (this.caught >= GOAL) {
        pop(this, this.W / 2, 110, 'Cesta cheia!', '#f4c430', 16);
        this.time.delayedCall(700, function () { s.win(s.caught + s.bonus); });
      }
    }

    win(score, skipped) {
      hideLabels(this);
      super.win(score, skipped);
    }

    update(t, dt) {
      if (this.celebrating) return;
      this.elapsed += dt;
      this.action();
      var W = this.W, sec = dt / 1000, b = this.basket, i;

      // cesta
      var ax = this.axisX();
      if (ax) { this.targetX = null; b.x += ax * SPEED * sec; }
      else if (this.targetX !== null) {
        var d = this.targetX - b.x, mv = 420 * sec;
        b.x += Math.abs(d) <= mv ? d : Math.sign(d) * mv;
      }
      b.x = Phaser.Math.Clamp(b.x, 26, W - 26);
      this.vitto.x = Math.round(b.x - 2);
      if (!this.rm) this.vitto.y = BASKET_Y - 4 - (Math.abs(ax) > 0 || this.targetX !== null ? Math.abs(Math.sin(this.elapsed / 90)) * 2 : 0);
      for (i = 0; i < this.pile.length; i++) this.pile[i].img.setPosition(Math.round(b.x + this.pile[i].dx), b.y + this.pile[i].dy);

      // gerar
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.caught < GOAL) {
        this.spawn();
        this.spawnT = Math.max(620, 950 - this.caught * 18) + Math.random() * 250;
      }

      // cair
      var top = b.y - 26, bot = b.y - 8;
      for (i = this.items.length - 1; i >= 0; i--) {
        var it = this.items[i], im = it.img;
        im.y += it.vy * sec;
        if (!this.rm) { it.ph += sec * 2.2; im.x = it.x0 + Math.sin(it.ph) * 6; }
        if (im.y >= top && im.y <= bot && Math.abs(im.x - b.x) < 24) {
          this.items.splice(i, 1); this.catchItem(it); continue;
        }
        if (im.y > this.H + 12) { this.items.splice(i, 1); im.destroy(); continue; }
        if (im.y > bot && !it.fading) {
          it.fading = true;
          this.tweens.add({ targets: im, alpha: 0, duration: 300 });
        }
      }
    }
  }

  N.scenes.push(CamposGame);
})();
