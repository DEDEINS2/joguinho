/* mg-beijo · "Coração acelerado" (D). Banquinho sob o poste, à noite. Coraçõezinhos sobem flutuando:
   tocar/clicar num deles (ou Espaço/E/Enter/botão A = pega o mais perto do centro) enche o coração grande.
   Cheio: os dois se aproximam e dão um beijinho (silhueta contra a luz do poste, estrelinhas). Sem punição. */
(function () {
  'use strict';
  var N = window.N, MG = N.MG;
  var NEED = 12;

  function softGlow(scene) {
    if (scene.textures.exists('mg_soft')) return;
    var c = scene.textures.createCanvas('mg_soft', 48, 48), x = c.getContext();
    var gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 48, 48); c.refresh();
  }
  function frameOr(scene, key, f) { var t = scene.textures.get(key); return (t && t.has && t.has(f)) ? f : 0; }

  class BeijoGame extends MG.Base {
    constructor() { super('mg-beijo'); }

    create() {
      var s = this;
      this.setup({ bg: '#0b1d4f', skipMs: 35000, touch: 'Toque nos coraçõezinhos', keys: 'Espaço pega um coração' });
      this.action();
      softGlow(this);
      var W = this.W, H = this.H;
      this.makeTex();
      this.fill = 0; this.kissing = false; this.hearts = []; this.spawnT = 300; this.pitch = 1;

      // céu em faixas (azul profundo → azul) + pinceladas em espiral
      var bands = [0x0b1d4f, 0x0f2560, 0x132d70, 0x17367e, 0x1b3f88];
      bands.forEach(function (c, i) { s.add.rectangle(0, i * 42, W, 42, c).setOrigin(0); });
      var sw = this.add.graphics();
      var kx = W / 480; // tudo que é cenário se espalha pela largura (480 em 16:9, até 640 em telas compridas)
      [[120, 60, 26], [205, 42, 18], [300, 74, 22], [70, 120, 14], [380, 112, 16]].forEach(function (a, i) {
        a = [a[0] * kx, a[1], a[2]];
        sw.lineStyle(2, i % 2 ? 0x9cc3ff : 0xcfe0ff, 0.22);
        sw.beginPath(); sw.arc(a[0], a[1], a[2], 0.3, Math.PI * 1.6); sw.strokePath();
        sw.beginPath(); sw.arc(a[0] + 3, a[1] + 2, a[2] * 0.55, 1.2, Math.PI * 2.1); sw.strokePath();
      });
      MG.starfield(this, 26, 1);
      this.add.image(W - 70, 46, 'mg_soft').setScale(1.4).setAlpha(0.35).setTint(0xf4e9a0);
      this.add.image(W - 70, 46, 'moon').setScale(0.9);

      // morrinho, cipreste e caminho
      var g = this.add.graphics().setDepth(2);
      g.fillStyle(0x0f2f2a, 1).fillEllipse(W / 2, H + 40, W * 1.5, 150);
      g.fillStyle(0x123b34, 1).fillRect(0, 214, W, H - 214);
      g.fillStyle(0x1a4a3e, 1);
      for (var x = 0; x < W; x += 9) g.fillRect(x, 214 + (x % 3), 4, 1);
      var cyx = W - 32;
      g.fillStyle(0x0a241f, 1).fillTriangle(cyx - 14, 214, cyx, 92, cyx + 14, 214).fillEllipse(cyx, 170, 30, 90);
      g.fillStyle(0x15453a, 1).fillTriangle(cyx - 4, 200, cyx + 1, 110, cyx + 6, 200);
      if (W > 540) { // tela comprida: um segundo cipreste menorzinho
        g.fillStyle(0x0a241f, 1).fillTriangle(cyx - 44, 214, cyx - 34, 130, cyx - 24, 214).fillEllipse(cyx - 34, 186, 20, 56);
      }
      g.fillStyle(0x3a3226, 1).fillRect(W / 2 - 50, 222, 100, 3);

      // poste com luz
      var lx = W / 2 + 46;
      this.add.rectangle(lx, 214, 3, 98, 0x262b40).setOrigin(0.5, 1).setDepth(3);
      this.add.rectangle(lx, 214, 9, 4, 0x262b40).setOrigin(0.5, 1).setDepth(3);
      this.add.rectangle(lx, 112, 11, 3, 0x262b40).setDepth(3);
      this.add.rectangle(lx, 118, 7, 8, 0xf4c430).setDepth(3);
      var cone = this.add.graphics().setDepth(2);
      cone.fillStyle(0xf4c430, 0.07).fillTriangle(lx - 4, 120, lx - 70, 220, lx + 50, 220);
      this.lampGlow = this.add.image(lx, 118, 'mg_soft').setScale(1.5).setAlpha(0.45).setTint(0xf4c430).setDepth(2);
      if (!this.rm) this.tweens.add({ targets: this.lampGlow, alpha: 0.6, scale: 1.7, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

      // banquinho (encosto atrás, assento na frente cobrindo as pernas)
      this.add.image(W / 2, 200, 'mg_bench_back').setOrigin(0.5, 1).setScale(2).setDepth(4);
      this.add.image(W / 2, 226, 'mg_bench_seat').setOrigin(0.5, 1).setScale(2).setDepth(6);
      this.fel = this.add.sprite(W / 2 - 17, 210, 'felipe', 0).setOrigin(0.5, 1).setScale(2).setDepth(5);
      this.vit = this.add.sprite(W / 2 + 17, 210, 'vittorya', 0).setOrigin(0.5, 1).setScale(2).setDepth(5);
      this.felX0 = this.fel.x; this.vitX0 = this.vit.x;
      // Lininho de costas, olhando pro outro lado "por educação"
      if (this.textures.exists('lininho')) {
        this.cat = this.add.sprite(W / 2 + 92, 216, 'lininho', frameOr(this, 'lininho', 12)).setOrigin(0.5, 1).setScale(2).setDepth(5);
      }

      // coração grande (medidor)
      this.mx = 62; this.my = 132;
      this.add.image(this.mx, this.my, 'mg_soft').setScale(1.6).setAlpha(0.3).setTint(0xff6f91).setDepth(7);
      this.meterBg = this.add.image(this.mx, this.my, 'mg_heartline').setScale(5).setDepth(8);
      this.meter = this.add.image(this.mx, this.my, 'mg_bigheart').setScale(5).setDepth(9);
      this.meter.setCrop(0, 11, 13, 0);
      this.meterTxt = MG.label(this, this.mx, this.my + 42, '0/' + NEED, { size: 13, color: '#ffd3df', bg: 'rgba(5,13,34,.6)' });
      MG.label(this, W / 2, 32, '08/04/2022', { size: 11, color: '#dce8ff', bg: 'rgba(5,13,34,.55)' });

      this.setProgress(0);
      this.input.on('pointerdown', function (p) { s.tap(p.x, p.y); });
    }

    makeTex() {
      MG.pix(this, 'mg_heartline', [
        '..XXX...XXX..',
        '.XdddX.XdddX.',
        'XdddddXdddddX',
        'XdddddddddddX',
        'XdddddddddddX',
        '.XdddddddddX.',
        '..XdddddddX..',
        '...XdddddX...',
        '....XdddX....',
        '.....XdX.....',
        '......X......'
      ], { X: '#ffd3df', d: '#2a1640' });
      MG.pix(this, 'mg_bench_back', [
        'oooooooooooooooooooooooooooooo',
        'OOOOOOOOOOOOOOOOOOOOOOOOOOOOOO',
        '..k......................k...',
        'oooooooooooooooooooooooooooooo',
        'OOOOOOOOOOOOOOOOOOOOOOOOOOOOOO',
        '..k......................k...'
      ].map(function (r) { return (r + '..............................').slice(0, 30); }), { o: '#9a6a3a', O: '#6e4826', k: '#262b40' });
      MG.pix(this, 'mg_bench_seat', [
        'kooooooooooooooooooooooooooook',
        'kOOOOOOOOOOOOOOOOOOOOOOOOOOOOk',
        'k............................k',
        '.k..........................k.',
        '.k..........................k.',
        '.k..........................k.',
        '.k..........................k.'
      ], { o: '#b07a45', O: '#7a5030', k: '#262b40' });
    }

    spawn() {
      var W = this.W, H = this.H, gold = Math.random() < 0.12;
      var x = Phaser.Math.Between(120, W - 30);
      var im = this.add.image(x, H + 8, 'heart').setScale(gold ? 2.4 : 2).setDepth(20);
      if (gold) im.setTint(0xffd36b);
      else if (Math.random() < 0.4) im.setTint(0xff9fb4);
      var h = { im: im, x0: x, vy: (this.rm ? 22 : 30) + Math.random() * 16, ph: Math.random() * 6.28, amp: this.rm ? 0 : 6 + Math.random() * 8, val: gold ? 2 : 1, alive: true };
      if (!this.rm) this.tweens.add({ targets: im, scale: im.scale * 1.12, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.hearts.push(h);
    }

    tap(x, y) {
      if (this.celebrating || this.kissing) return;
      var best = null, bd = 30;
      for (var i = 0; i < this.hearts.length; i++) {
        var h = this.hearts[i]; if (!h.alive) continue;
        var d = Phaser.Math.Distance.Between(x, y, h.im.x, h.im.y);
        if (d < bd) { bd = d; best = h; }
      }
      if (best) this.catchHeart(best);
      else this.burst(x, y, 3, 'sparkle', { dist: 10, dur: 300 });
    }

    actionPick() {
      // Espaço/botão A: pega o coraçãozinho mais perto do centro da tela
      var best = null, bd = 1e9, cx = this.W / 2 + 40, cy = this.H / 2;
      for (var i = 0; i < this.hearts.length; i++) {
        var h = this.hearts[i]; if (!h.alive || h.im.y > this.H - 4) continue;
        var d = Phaser.Math.Distance.Between(cx, cy, h.im.x, h.im.y);
        if (d < bd) { bd = d; best = h; }
      }
      if (best) this.catchHeart(best);
    }

    catchHeart(h) {
      var s = this;
      h.alive = false;
      this.tweens.killTweensOf(h.im);
      this.pitch = Math.min(1.6, this.pitch + 0.04);
      MG.sfx('heart', { pitch: this.pitch });
      this.burst(h.im.x, h.im.y, 6, 'sparkle', { dist: 16, dur: 400 });
      this.fill = Math.min(NEED, this.fill + h.val);
      var full = this.fill >= NEED;
      if (full) this.kissing = true; // trava novos toques já
      var done = function () {
        h.im.destroy();
        s.updateMeter();
        if (full) s.time.delayedCall(250, function () { s.kiss(); });
      };
      if (this.rm) done();
      else this.tweens.add({ targets: h.im, x: this.mx, y: this.my, scale: 1.2, duration: 380, ease: 'Cubic.easeIn', onComplete: done });
    }

    updateMeter() {
      var f = this.fill / NEED, rows = Math.round(11 * f);
      this.meter.setCrop(0, 11 - rows, 13, rows);
      this.meterTxt.setText(Math.min(this.fill, NEED) + '/' + NEED);
      this.setProgress(f);
      if (!this.rm) {
        this.tweens.killTweensOf([this.meter, this.meterBg]);
        this.meter.setScale(5); this.meterBg.setScale(5);
        this.tweens.add({ targets: [this.meter, this.meterBg], scale: 5.6, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
      }
      // os dois vão chegando mais pertinho
      var k = Math.min(1, f) * 7;
      this.fel.x = this.felX0 + k; this.vit.x = this.vitX0 - k;
      if (this.fill >= NEED / 2) { this.fel.setFrame(frameOr(this, 'felipe', 8)); this.vit.setFrame(frameOr(this, 'vittorya', 4)); }
    }

    kiss() {
      var s = this, W = this.W, cx = W / 2;
      // os coraçõezinhos restantes somem
      this.hearts.forEach(function (h) {
        if (!h.alive) return; h.alive = false; s.tweens.killTweensOf(h.im);
        if (s.rm) h.im.destroy(); else s.tweens.add({ targets: h.im, alpha: 0, duration: 300, onComplete: function () { h.im.destroy(); } });
      });
      var dim = this.add.rectangle(0, 0, W, this.H, 0x050d22, 0).setOrigin(0).setDepth(3);
      var halo = this.add.image(cx, 178, 'mg_soft').setScale(this.rm ? 1.5 : 0.3).setAlpha(this.rm ? 0.7 : 0).setTint(0xfff4c9).setDepth(4);
      this.fel.setFrame(frameOr(this, 'felipe', 8)); this.vit.setFrame(frameOr(this, 'vittorya', 4));
      [this.fel, this.vit].forEach(function (c) { if (c.setTintFill) c.setTintFill(0x101a3a); else c.setTint(0x101a3a); });
      if (this.cat && this.cat.setTintFill) this.cat.setTintFill(0x101a3a);
      var meet = function () {
        MG.sfx('heart');
        var hh = s.add.image(cx, 166, 'heart').setDepth(30).setScale(s.rm ? 2 : 0.2);
        s.floatText(cx, 146, 'smack ❤', '#ffd3df', 15);
        if (!s.rm) {
          s.tweens.add({ targets: hh, scale: 2, y: 156, duration: 450, ease: 'Back.easeOut' });
          s.tweens.add({ targets: hh, alpha: 0, y: 130, delay: 900, duration: 600 });
          s.tweens.add({ targets: s.cameras.main, zoom: 1.06, duration: 900, ease: 'Sine.easeInOut', yoyo: true });
        }
        s.burst(cx, 170, 14, 'sparkle', { dist: 46, up: 10, dur: 900, depth: 31 });
        s.burst(cx, 170, 6, 'mg_star', { dist: 60, up: 16, dur: 1100, depth: 31 });
        s.time.delayedCall(250, function () { MG.sfx('star'); });
        s.time.delayedCall(s.rm ? 900 : 1700, function () { s.win(3); });
      };
      if (this.rm) { dim.fillAlpha = 0.35; this.fel.x = cx - 6; this.vit.x = cx + 6; meet(); return; }
      this.tweens.add({ targets: dim, fillAlpha: 0.38, duration: 700 });
      this.tweens.add({ targets: halo, scale: 1.5, alpha: 0.7, duration: 900, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: this.fel, x: cx - 6, duration: 900, delay: 300, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: this.vit, x: cx + 6, duration: 900, delay: 300, ease: 'Sine.easeInOut', onComplete: meet });
    }

    update(t, dt) {
      if (this.celebrating) return;
      var sec = dt / 1000;
      if (!this.kissing) {
        if (this.action()) this.actionPick();
        var alive = 0;
        for (var i = 0; i < this.hearts.length; i++) if (this.hearts[i].alive) alive++;
        this.spawnT -= dt;
        if (this.spawnT <= 0 || alive < 2) { this.spawn(); this.spawnT = alive < 4 ? 520 : 900; }
      }
      for (var j = this.hearts.length - 1; j >= 0; j--) {
        var h = this.hearts[j];
        if (!h.alive) { if (!h.im.active) this.hearts.splice(j, 1); continue; }
        h.ph += sec * 2.2;
        h.im.y -= h.vy * sec;
        h.im.x = h.x0 + Math.sin(h.ph) * h.amp;
        if (h.im.y < 16) {
          h.alive = false; var im = h.im;
          if (this.rm) im.destroy(); else this.tweens.add({ targets: im, alpha: 0, duration: 250, onComplete: function (tw, o) { o[0].destroy(); } });
        }
      }
    }
  }

  N.scenes.push(BeijoGame);
})();
