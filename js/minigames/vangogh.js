/* mg-vangogh · "Pinte o céu" (C). Arrastar o dedo/mouse (ou segurar as setas, que movem um pincel)
   deixa pinceladas em redemoinho azul e amarelo num RenderTexture. Passar perto de uma estrela apagada
   acende a estrela (com halo pintado à la Noite Estrelada). Vence ao acender as 8.
   O raio que acende vai crescendo devagar com o tempo, pra ninguém ficar preso. */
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

  var BLUES = [0x2b6cb0, 0x4f8fd6, 0x1d4a8c, 0x7fb0e8, 0x3a5fb8];
  var YELLOWS = [0xf4c430, 0xfff4c9, 0xe8a33a, 0xf7dc6f];
  var STARS = [[62, 66], [142, 46], [222, 94], [302, 54], [438, 96], [100, 140], [268, 152], [372, 132]];
  var SPEED = 150; // pincel no teclado (px/s)

  class VangoghGame extends MG.Base {
    constructor() { super('mg-vangogh'); }

    create() {
      var s = this;
      this.setup({ bg: '#0b1d4f', skipMs: 40000, howMs: 7000 });
      var W = this.W, H = this.H;
      this.makeTex();
      this.buildScene();

      // tela de pintura
      this.paint = this.add.renderTexture(0, 0, W, H).setOrigin(0).setDepth(5);

      // estrelas apagadas
      var kx = W / 480;
      this.stars = STARS.map(function (p, i) {
        p = [Math.round(p[0] * kx), p[1]];
        var glow = s.add.image(p[0], p[1], 'mg_glow').setScale(5).setTint(0xf4c430).setAlpha(0).setDepth(6);
        var st = s.add.image(p[0], p[1], 'mg_star').setScale(1.6).setTint(0x6d7ba8).setAlpha(0.55).setDepth(8);
        if (!s.rm) s.tweens.add({ targets: st, alpha: 0.3, duration: 900 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        return { x: p[0], y: p[1], img: st, glow: glow, lit: false };
      });
      this.litN = 0;
      this.setProgress(0);

      // pincel
      this.brush = this.add.image(W / 2, H / 2 + 20, 'mg_brush').setOrigin(0.1, 0.9).setScale(2).setDepth(30);
      this.bx = this.brush.x; this.by = this.brush.y;
      this.phase = 0; this.strokeN = 0; this.carry = 0;
      this.dragging = false;

      this.input.on('pointerdown', function (p) {
        if (s.celebrating) return;
        s.dragging = true; s.bx = p.x; s.by = p.y; s.lastX = p.x; s.lastY = p.y;
        s.dab(p.x, p.y, 0);
      });
      this.input.on('pointermove', function (p) {
        if (s.celebrating || !s.dragging || !p.isDown) return;
        s.strokeTo(p.x, p.y);
      });
      var up = function () { s.dragging = false; };
      this.input.on('pointerup', up);
      this.input.on('pointerupoutside', up);
    }

    buildScene() {
      var W = this.W, H = this.H, i, g, kx = W / 480;
      this.add.image(0, 0, 'mg_vsky').setOrigin(0).setDisplaySize(W, H).setDepth(0);
      // redemoinhos fraquinhos de fundo (o "esboço" do céu)
      g = this.add.graphics().setDepth(1);
      g.lineStyle(2, 0x2b6cb0, 0.25);
      for (i = 0; 40 + i * 70 < W + 20; i++) {
        var cx = 40 + i * 70, cy = 70 + (i % 2) * 40, r = 18 + (i % 3) * 8;
        g.beginPath(); g.arc(cx, cy, r, 0.2, 4.8); g.strokePath();
        g.beginPath(); g.arc(cx + 4, cy - 2, r * 0.55, 1.2, 5.6); g.strokePath();
      }
      // lua
      this.add.image(W - 82, 46, 'moon').setDepth(2).setScale(1.1);
      this.add.circle(W - 82, 46, 24, 0xf4e9a0, 0.1).setDepth(1);
      // morros e vila
      g = this.add.graphics().setDepth(10);
      g.fillStyle(0x16305e, 1);
      g.beginPath(); g.moveTo(0, 200); g.lineTo(80 * kx, 186); g.lineTo(170 * kx, 196); g.lineTo(260 * kx, 182); g.lineTo(360 * kx, 194); g.lineTo(W, 184); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillPath();
      g.fillStyle(0x0d1f44, 1).fillRect(0, 214, W, H - 214);
      var hx = [];
      for (var hxx = 150 * kx; hxx <= W - 80 * kx; hxx += 34 + (hx.length % 3) * 3) hx.push(Math.round(hxx));
      for (i = 0; i < hx.length; i++) {
        var hw = 20 + (i % 3) * 4, hh = 14 + (i % 2) * 6, by = 216;
        g.fillStyle(0x1a2a52, 1).fillRect(hx[i], by - hh, hw, hh);
        g.fillStyle(0x24366b, 1).fillTriangle(hx[i] - 2, by - hh, hx[i] + hw / 2, by - hh - 9, hx[i] + hw + 2, by - hh);
        g.fillStyle(0xf4c430, 0.9).fillRect(hx[i] + 5, by - hh + 5, 3, 3);
        if (i % 2) g.fillRect(hx[i] + hw - 8, by - hh + 5, 3, 3);
      }
      // igrejinha
      var chx = Math.round(W * 0.475);
      g.fillStyle(0x1a2a52, 1).fillRect(chx, 176, 8, 40);
      g.fillStyle(0x24366b, 1).fillTriangle(chx - 2, 176, chx + 4, 156, chx + 10, 176);
      // cipreste
      g.fillStyle(0x0b2a22, 1);
      g.beginPath(); g.moveTo(26, 240); g.lineTo(14, 200); g.lineTo(20, 150); g.lineTo(28, 96); g.lineTo(36, 150); g.lineTo(44, 204); g.lineTo(38, 240); g.closePath(); g.fillPath();
      g.fillStyle(0x123b34, 1);
      g.beginPath(); g.moveTo(28, 230); g.lineTo(22, 190); g.lineTo(28, 120); g.lineTo(32, 190); g.closePath(); g.fillPath();
      // cavalete com a Vittorya e o Felipe olhando
      this.add.image(W - 28, 236, 'mg_easel').setScale(2).setOrigin(0.5, 1).setDepth(11);
      MG.char(this, 'vittorya', W - 56, 244, 2, 0).setDepth(12);
      MG.char(this, 'felipe', 70, 244, 2, 0).setDepth(12);
      if (this.textures.exists('lininho')) MG.char(this, 'lininho', 98, 244, 1.5, 0).setDepth(12);
    }

    makeTex() {
      if (!this.textures.exists('mg_vsky')) {
        var c = this.textures.createCanvas('mg_vsky', 120, 68), x = c.getContext();
        var bands = ['#060f2a', '#081634', '#0b1d4f', '#0f255c', '#132d68', '#183674', '#1d3f80'];
        for (var i = 0; i < bands.length; i++) { x.fillStyle = bands[i]; x.fillRect(0, Math.floor(i * 68 / bands.length), 120, Math.ceil(68 / bands.length) + 1); }
        c.refresh();
      }
      // pinceladas já coloridas (tint não funciona no renderer Canvas)
      var s = this;
      BLUES.concat(YELLOWS, [0x7fb0e8, 0xf7dc6f]).forEach(function (c) {
        var hex = '#' + ('000000' + c.toString(16)).slice(-6);
        MG.pix(s, 'mg_dab_' + c, ['..wwwww..', '.wwwwwwww', 'wwwwwwww.', '..wwwww..'], { w: hex });
        MG.pix(s, 'mg_dot_' + c, ['.ww.', 'wwww', '.ww.'], { w: hex });
      });
      MG.pix(this, 'mg_brush', [
        '.........cc',
        '........ccc',
        '.......ccc.',
        '......wcc..',
        '.....wwc...',
        '....ggw....',
        '...ggg.....',
        '..bbg......',
        '.bbb.......',
        'bbb........',
        'bb.........'
      ], { c: '#8a5a2b', w: '#cfd3e6', g: '#5a6fb0', b: '#f4c430' });
      MG.pix(this, 'mg_easel', [
        '.....kk.....',
        '....k..k....',
        '.wwwwwwwwww.',
        '.wbbbbbbbyw.',
        '.wbbybbbbbw.',
        '.wbbbbbybbw.',
        '.wbybbbbbbw.',
        '.wgggggbbbw.',
        '.wwwwwwwwww.',
        '...k....k...',
        '...k....k...',
        '..k......k..',
        '..k......k..',
        '.k........k.',
        '.k........k.'
      ], { k: '#6b4a33', w: '#fff4c9', b: '#2b6cb0', y: '#f4c430', g: '#123b34' });
    }

    /* pinta um segmento até (x,y), com passos curtinhos */
    strokeTo(x, y) {
      var lx = this.lastX, ly = this.lastY;
      if (lx === undefined) { lx = x; ly = y; }
      var dx = x - lx, dy = y - ly, d = Math.sqrt(dx * dx + dy * dy);
      this.bx = x; this.by = y;
      if (d < 0.5) return;
      var step = 3, n = Math.min(40, Math.floor((d + this.carry) / step));
      var ang = Math.atan2(dy, dx);
      for (var i = 1; i <= n; i++) {
        var f = (i * step - this.carry) / d;
        this.dab(lx + dx * f, ly + dy * f, ang);
      }
      this.carry = (d + this.carry) - n * step;
      this.lastX = x; this.lastY = y;
    }

    dab(x, y, ang) {
      var rt = this.paint;
      this.phase += 0.45; this.strokeN++;
      // perto de estrela (ou de vez em quando) a tinta é amarela, senão azul
      var near = false;
      for (var i = 0; i < this.stars.length; i++) {
        var st = this.stars[i], ddx = st.x - x, ddy = st.y - y;
        if (ddx * ddx + ddy * ddy < 32 * 32) { near = true; break; }
      }
      var pal = (near || (this.strokeN % 9) === 0) ? YELLOWS : BLUES;
      var col = pal[(this.strokeN >> 2) % pal.length];
      var deg = ang * 180 / Math.PI;
      var px = -Math.sin(ang), py = Math.cos(ang), w = Math.sin(this.phase) * 3;
      // traço principal ondulado
      rt.stamp('mg_dab_' + col, null, x + px * w, y + py * w, { angle: deg + Math.sin(this.phase) * 25, alpha: 0.85 });
      // laço do redemoinho girando em volta
      var a = this.phase * 1.7, r = 6 + Math.sin(this.phase * 0.5) * 2;
      var col2 = pal === BLUES ? (this.strokeN % 3 ? 0x7fb0e8 : 0xf7dc6f) : 0xfff4c9;
      rt.stamp('mg_dot_' + col2, null, x + Math.cos(a) * r, y + Math.sin(a) * r, { angle: a * 57.3 + 90, alpha: 0.7 });
      this.checkStars(x, y);
    }

    checkStars(x, y) {
      var R = 18 + Math.min(16, this.elapsed / 2500);
      for (var i = 0; i < this.stars.length; i++) {
        var st = this.stars[i];
        if (st.lit) continue;
        var dx = st.x - x, dy = st.y - y;
        if (dx * dx + dy * dy < R * R) this.light(st);
      }
    }

    light(st) {
      var s = this;
      st.lit = true; this.litN++;
      this.tweens.killTweensOf(st.img);
      st.img.clearTint().setAlpha(1);
      sfx('star', { pitch: 1 + this.litN * 0.06 });
      // halo pintado em espiral, bem Van Gogh
      for (var k = 0; k < 28; k++) {
        var a = k * 0.45, r = 8 + k * 0.5;
        this.paint.stamp('mg_dab_' + (k % 3 ? 0xf4c430 : 0xfff4c9), null, st.x + Math.cos(a) * r, st.y + Math.sin(a) * r,
          { angle: a * 57.3 + 90, alpha: 0.8 });
      }
      if (this.rm) { st.img.setScale(2.2); st.glow.setAlpha(0.3); }
      else {
        st.img.setScale(1);
        this.tweens.add({ targets: st.img, scale: 2.2, duration: 380, ease: 'Back.easeOut' });
        this.tweens.add({ targets: st.glow, alpha: { from: 0.5, to: 0.25 }, scale: { from: 3, to: 6 }, duration: 600, onComplete: function () {
          s.tweens.add({ targets: st.glow, alpha: 0.12, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        } });
        this.tweens.add({ targets: st.img, angle: 360, duration: 6000, repeat: -1, delay: 400 });
      }
      this.burst(st.x, st.y, 10, 'sparkle', { dist: 26 });
      pop(this, st.x, st.y - 16, this.litN + '/' + this.stars.length, '#f4c430', 13);
      this.setProgress(this.litN / this.stars.length);
      if (this.litN >= this.stars.length) {
        pop(this, this.W / 2, 120, 'Que céu lindo!', '#fff4c9', 16);
        this.time.delayedCall(900, function () { s.win(Math.max(1, 3 - Math.floor(s.elapsed / 40000))); });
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
      var ax = this.axisX(), ay = this.axisY();
      if ((ax || ay) && !this.dragging) {
        if (this.lastX === undefined || this.keyMode !== true) { this.lastX = this.bx; this.lastY = this.by; this.keyMode = true; }
        var nx = Phaser.Math.Clamp(this.bx + ax * SPEED * dt / 1000, 6, this.W - 6);
        var ny = Phaser.Math.Clamp(this.by + ay * SPEED * dt / 1000, 30, this.H - 30);
        this.strokeTo(nx, ny);
      } else if (this.dragging) this.keyMode = false;
      this.brush.setPosition(Math.round(this.bx), Math.round(this.by));
      // dica: a estrela apagada mais próxima pisca um pouquinho mais forte depois de um tempo
      if (this.elapsed > 12000 && !this.rm) {
        var best = null, bd = 1e9;
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i]; if (st.lit) continue;
          st.glow.setAlpha(0);
          var d = (st.x - this.bx) * (st.x - this.bx) + (st.y - this.by) * (st.y - this.by);
          if (d < bd) { bd = d; best = st; }
        }
        if (best) best.glow.setAlpha(0.12 + 0.1 * Math.sin(this.elapsed / 180));
      }
    }
  }

  N.scenes.push(VangoghGame);
})();
