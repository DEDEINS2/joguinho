/* mg-praia · "Coração na areia" (D). Pontinhos formam um coração na areia, à noite, sob a lua.
   Tocar no próximo pontinho (ou Espaço/E/Enter/botão A) traça a linha até ele. As ondinhas vão e vêm,
   mas não apagam nada. Ao fechar o coração aparece "F + V" dentro. Sem punição. */
(function () {
  'use strict';
  var N = window.N, MG = N.MG;
  var NDOTS = 16;

  function softGlow(scene) {
    if (scene.textures.exists('mg_soft')) return;
    var c = scene.textures.createCanvas('mg_soft', 48, 48), x = c.getContext();
    var gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 48, 48); c.refresh();
  }
  function frameOr(scene, key, f) { var t = scene.textures.get(key); return (t && t.has && t.has(f)) ? f : 0; }

  class PraiaGame extends MG.Base {
    constructor() { super('mg-praia'); }

    create() {
      var s = this;
      this.setup({ bg: '#0b1d4f', skipMs: 35000, touch: 'Toque no pontinho que brilha', keys: 'Espaço desenha' });
      this.action();
      softGlow(this);
      this.makeTex();
      var W = this.W, H = this.H;
      this.seaY = 74; this.shoreY = 124; this.at = 0; this.busy = false; this.closed = false; this.waveT = 0;

      // céu
      [0x081634, 0x0b1d4f, 0x10276a].forEach(function (c, i) { s.add.rectangle(0, i * 26, W, 26, c).setOrigin(0); });
      var sw = this.add.graphics();
      var kx = W / 480, mx = Math.round(W * 0.775); // lua e enfeites acompanham a largura
      [[110, 34, 20], [250, 28, 14], [180, 52, 10]].forEach(function (a) {
        a = [a[0] * kx, a[1], a[2]];
        sw.lineStyle(2, 0xcfe0ff, 0.16); sw.beginPath(); sw.arc(a[0], a[1], a[2], 0.2, Math.PI * 1.7); sw.strokePath();
      });
      for (var i = 0; i < 18; i++) {
        var st = this.add.image(Phaser.Math.Between(6, W - 6), Phaser.Math.Between(22, this.seaY - 6), 'sparkle').setAlpha(0.4 + Math.random() * 0.6);
        if (!this.rm) this.tweens.add({ targets: st, alpha: 0.15, duration: 900 + Math.random() * 1400, yoyo: true, repeat: -1, delay: Math.random() * 900 });
      }
      this.add.image(mx, 36, 'mg_soft').setScale(1.4).setAlpha(0.35).setTint(0xf4e9a0);
      this.add.image(mx, 36, 'moon').setScale(0.9);

      // mar com reflexo da lua
      this.add.rectangle(0, this.seaY, W, this.shoreY - this.seaY + 30, 0x14336e).setOrigin(0);
      this.add.rectangle(0, this.seaY, W, 6, 0x1d4a8c).setOrigin(0);
      var refl = this.add.graphics();
      for (i = 0; i < 9; i++) {
        var ww = 18 - i * 1.5;
        refl.fillStyle(0xf4e9a0, 0.5 - i * 0.04).fillRect(mx - ww / 2 + (i % 2 ? 3 : -3), this.seaY + 4 + i * 5, ww, 1);
      }
      this.swells = [];
      for (i = 0; i < 7; i++) {
        var sl = this.add.rectangle(Phaser.Math.Between(10, W - 30), this.seaY + 10 + (i % 4) * 9, Phaser.Math.Between(14, 30), 1, 0xcfe0ff, 0.35).setOrigin(0);
        this.swells.push(sl);
      }

      // areia
      this.sandG = this.add.graphics().setDepth(1);
      this.sandG.fillStyle(0xb48e5a, 1).fillRect(0, this.shoreY, W, H - this.shoreY);
      var rnd = N.util && N.util.rng ? N.util.rng(901) : Math.random;
      for (i = 0; i < 160; i++) {
        this.sandG.fillStyle(rnd() < 0.5 ? 0x9e7a4a : 0xc9a46c, 1).fillRect(Math.floor(rnd() * W), this.shoreY + 6 + Math.floor(rnd() * (H - this.shoreY - 6)), 1, 1);
      }
      // a onda (desenhada todo frame)
      this.wave = this.add.graphics().setDepth(2);

      // guarda-sol e conchinhas
      var u = this.add.graphics().setDepth(3);
      var ux = W - 42; // guarda-sol preso à direita
      u.fillStyle(0x6e4826, 1).fillRect(ux - 1, 172, 2, 62);
      u.fillStyle(0xff6f91, 1).fillTriangle(ux - 34, 178, ux, 160, ux + 34, 178);
      u.fillStyle(0xfff4c9, 1).fillTriangle(ux - 12, 178, ux, 160, ux + 12, 178);
      u.fillStyle(0x8a6a45, 0.5).fillEllipse(ux + 2, 236, 40, 6);
      u.fillStyle(0xfff4c9, 1).fillRect(70 * kx, 160, 3, 2).fillRect(30, 220, 2, 2).fillRect(400 * kx, 252, 3, 2);
      u.fillStyle(0xff9fb4, 1).fillRect(70 * kx + 1, 159, 1, 1).fillRect(400 * kx + 1, 251, 1, 1);
      if (W > 540) { // tela comprida: uma toalhinha e um baldinho do lado esquerdo
        u.fillStyle(0x1fa3a8, 1).fillRect(26, 196, 34, 14); u.fillStyle(0xfff4c9, 1).fillRect(26, 200, 34, 2).fillRect(26, 205, 34, 2);
        u.fillStyle(0xff6f91, 1).fillRect(70, 204, 8, 7); u.fillStyle(0xe8a33a, 1).fillRect(69, 203, 10, 1);
      }

      // os neneins e o Lininho
      this.fel = this.add.sprite(W / 2 - 112, 236, 'felipe', frameOr(this, 'felipe', 8)).setOrigin(0.5, 1).setScale(2).setDepth(6);
      this.vit = this.add.sprite(W / 2 + 114, 236, 'vittorya', frameOr(this, 'vittorya', 4)).setOrigin(0.5, 1).setScale(2).setDepth(6);
      if (this.textures.exists('lininho')) this.cat = this.add.sprite(W / 2 + 148, 242, 'lininho', 0).setOrigin(0.5, 1).setScale(2).setDepth(6);
      MG.label(this, W / 2, 32, '01/09/2025', { size: 11, color: '#dce8ff', bg: 'rgba(5,13,34,.55)' });

      // pontinhos do coração (curva clássica do coração), começando no "vale" de cima
      this.cx = W / 2; this.cy = 183; var sc = 3.3;
      this.dots = [];
      for (i = 0; i < NDOTS; i++) {
        var t = (i / NDOTS) * Math.PI * 2;
        var hx = 16 * Math.pow(Math.sin(t), 3);
        var hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        var dx = this.cx + hx * sc, dy = this.cy - hy * sc;
        var hole = this.add.image(dx, dy, 'mg_dot').setScale(2).setDepth(8);
        this.dots.push({ x: dx, y: dy, im: hole });
      }
      this.trail = this.add.graphics().setDepth(7);
      this.cur = this.add.graphics().setDepth(7);
      // brilho no próximo pontinho
      this.ring = this.add.image(0, 0, 'mg_soft').setScale(0.45).setAlpha(0.85).setTint(0xfff4c9).setDepth(9);
      if (!this.rm) this.tweens.add({ targets: this.ring, scale: 0.6, alpha: 0.4, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // o "dedinho" que desenha
      this.pen = this.add.image(this.dots[0].x, this.dots[0].y, 'sparkle').setScale(2).setDepth(10);
      this.markDone(0);
      this.placeRing();

      this.setProgress(0);
      this.input.on('pointerdown', function (p) { s.tap(p.x, p.y); });
    }

    makeTex() {
      MG.pix(this, 'mg_dot', ['.dd.', 'dDDd', 'dDDd', '.dd.'], { d: '#8a6a45', D: '#5e4528' });
      MG.pix(this, 'mg_dot_on', ['.dd.', 'dwwd', 'dwwd', '.dd.'], { d: '#5e4528', w: '#fff4c9' });
    }

    markDone(i) { this.dots[i].im.setTexture('mg_dot_on'); }

    placeRing() {
      var n = (this.at + 1) % NDOTS;
      if (this.closed) { this.ring.setVisible(false); return; }
      this.ring.setPosition(this.dots[n].x, this.dots[n].y);
    }

    tap(x, y) {
      if (this.celebrating || this.closed) return;
      var n = this.dots[(this.at + 1) % NDOTS];
      var d = Phaser.Math.Distance.Between(x, y, n.x, n.y);
      if (d <= 40) this.step();
      else {
        // toque longe: só mostra onde é o próximo
        this.burst(n.x, n.y, 4, 'sparkle', { dist: 12, dur: 400 });
        if (!this.rm) { this.ring.setScale(0.7); }
      }
    }

    step() {
      if (this.closed) return;
      if (this.busy) { this._again = true; return; }
      var s = this, a = this.dots[this.at], ni = (this.at + 1) % NDOTS, b = this.dots[ni];
      this.busy = true;
      MG.sfx('step');
      var p = { t: 0 };
      var commit = function () {
        s.cur.clear();
        s.drawSeg(s.trail, a, b, 1);
        s.pen.setPosition(b.x, b.y);
        s.at = ni; s.busy = false;
        s.markDone(ni);
        s.setProgress((ni === 0 ? NDOTS : ni) / NDOTS);
        if (!s.rm) s.tweens.add({ targets: b.im, scale: 3, duration: 100, yoyo: true });
        MG.sfx('click');
        if (ni === 0) { s.closed = true; s.placeRing(); s.closeHeart(); return; }
        s.placeRing();
        if (s._again) { s._again = false; s.step(); }
      };
      if (this.rm) { commit(); return; }
      this.tweens.add({ targets: p, t: 1, duration: 200, ease: 'Sine.easeInOut',
        onUpdate: function () { s.cur.clear(); s.drawSeg(s.cur, a, b, p.t); s.pen.setPosition(a.x + (b.x - a.x) * p.t, a.y + (b.y - a.y) * p.t); },
        onComplete: commit });
    }

    drawSeg(g, a, b, t) {
      var x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      g.lineStyle(4, 0x7a5a32, 0.55).lineBetween(a.x, a.y + 1, x, y + 1);  // sulco na areia
      g.lineStyle(2, 0x5e4528, 1).lineBetween(a.x, a.y, x, y);
      g.lineStyle(1, 0xd9bf8a, 0.6).lineBetween(a.x, a.y - 1, x, y - 1);   // borda iluminada pela lua
    }

    closeHeart() {
      var s = this, cx = this.cx, cy = this.cy;
      this.pen.setVisible(false);
      MG.sfx('open');
      // recheio rosinha bem suave
      var fill = this.add.graphics().setDepth(6).setAlpha(this.rm ? 1 : 0);
      fill.fillStyle(0xff6f91, 0.22);
      fill.fillPoints(this.dots.map(function (d) { return new Phaser.Geom.Point(d.x, d.y); }), true);
      if (!this.rm) this.tweens.add({ targets: fill, alpha: 1, duration: 600 });
      var txt = MG.label(this, cx, cy - 10, '', { size: 30, color: '#5a2436', shadow: false });
      txt.el.style.fontFamily = 'Caveat, Nunito, cursive'; txt.el.style.fontWeight = '700';
      txt.el.style.textShadow = '0 .04em 0 rgba(255,236,200,.75)';
      var full = 'F + V', k = 0;
      var write = function () {
        k++; txt.setText(full.slice(0, k));
        if (full[k - 1] !== ' ') MG.sfx('step');
        if (k < full.length) s.time.delayedCall(s.rm ? 0 : 180, write);
        else {
          MG.sfx('heart');
          s.burst(cx, cy - 8, 12, 'sparkle', { dist: 40, dur: 800 });
          s.burst(cx, cy - 8, 5, 'heart', { dist: 44, up: 20, dur: 1000 });
          if (!s.rm) s.tweens.add({ targets: [s.fel, s.vit], y: '-=6', duration: 160, yoyo: true, repeat: 1 });
          s.floatText(s.vit.x, s.vit.y - 56, 'hihi ❤', '#ffd3df', 14);
          s.time.delayedCall(s.rm ? 900 : 1600, function () { s.win(3); });
        }
      };
      if (this.rm) { txt.setText(full); k = full.length - 1; write(); } else this.time.delayedCall(400, write);
    }

    drawWave(dt) {
      var g = this.wave, W = this.W;
      this.waveT += dt / 1000;
      // frente da onda vai e vem (em reduced motion: bem devagar e pouquinho)
      var amp = this.rm ? 4 : 30, per = this.rm ? 9 : 4.6;
      var reach = this.shoreY + 2 + amp * (0.5 - 0.5 * Math.cos(this.waveT * Math.PI * 2 / per));
      g.clear();
      var pts = [new Phaser.Geom.Point(0, this.shoreY - 2)], foam = [];
      for (var x = 0; x <= W; x += 16) {
        var y = reach + Math.sin(x * 0.045 + this.waveT * 1.3) * 4 + Math.sin(x * 0.11 - this.waveT) * 2;
        pts.push(new Phaser.Geom.Point(x, y)); foam.push([x, y]);
      }
      pts.push(new Phaser.Geom.Point(W, this.shoreY - 2));
      g.fillStyle(0x6f8fb8, 0.55).fillPoints(pts, true);  // areia molhada / água rasinha
      g.fillStyle(0x1d4a8c, 0.5).fillRect(0, this.shoreY - 2, W, 6);
      g.lineStyle(2, 0xe8f1ff, 0.75);
      g.beginPath(); g.moveTo(foam[0][0], foam[0][1]);
      for (var i = 1; i < foam.length; i++) g.lineTo(foam[i][0], foam[i][1]);
      g.strokePath();
      g.fillStyle(0xffffff, 0.8);
      for (i = 0; i < foam.length; i += 2) g.fillRect(foam[i][0] + 4, foam[i][1] - 3, 2, 1);
    }

    update(t, dt) {
      this.drawWave(dt);
      if (!this.rm) for (var i = 0; i < this.swells.length; i++) {
        var sl = this.swells[i]; sl.x += dt * 0.006 * (1 + (i % 3) * 0.4); if (sl.x > this.W) sl.x = -30;
      }
      if (this.celebrating || this.closed) return;
      if (this.action()) this.step();
    }
  }

  N.scenes.push(PraiaGame);
})();
