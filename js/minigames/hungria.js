/* mg-hungria · "Amor e Fé" (C). Joguinho de ritmo: 3 pistas, as notas descem até a linha
   e a gente toca quando elas chegam. Felipe e Vittorya cantam no palco.
   As notas seguem um ritmo fixo (~100 bpm), sem depender do mp3 (que não tem sincronia garantida).
   Errar não tira nada: só não ganha. Termina ao atingir a meta ou quando as notas acabam.
   Controles: ← ↓ → (ou A S D, ↑ = meio) ou toque no terço da tela da pista. */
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

  var BEAT = 600;          // 100 bpm
  var FALL = 1500;         // ms que a nota leva do topo até a linha
  var FIRST = 2600;        // ms até a primeira nota chegar na linha
  var TOTAL = 28;          // notas
  var GOAL = 20;           // acertos para encher a barra
  var WIN_OK = 170, WIN_PERFECT = 75;
  var LANE_COL = [0xff6f91, 0xf4c430, 0x1fa3a8];
  var LANE_HEX = ['#ff9fb4', '#f4c430', '#7fe0e3'];
  var LANE_ANGLE = [0, -90, 180];
  function sfx(n, o) { try { if (N.Audio && N.Audio.sfx) N.Audio.sfx(n, o); } catch (e) {} }

  class HungriaGame extends MG.Base {
    constructor() { super('mg-hungria'); }

    create() {
      var s = this;
      this.setup({ bg: '#0b1d4f', skipMs: 30000, howMs: 5000 });
      var W = this.W, H = this.H;
      this.makeTex();
      MG.music('amor');

      this.lineY = 204; this.topY = 34;
      this.laneX = [W / 2 - 52, W / 2, W / 2 + 52];

      this.buildStage();

      // pistas
      var lanes = this.add.graphics().setDepth(10);
      for (var i = 0; i < 3; i++) {
        lanes.fillStyle(0x050d22, 0.55).fillRect(this.laneX[i] - 22, this.topY - 8, 44, this.lineY - this.topY + 26);
        lanes.lineStyle(1, LANE_COL[i], 0.35).strokeRect(this.laneX[i] - 22, this.topY - 8, 44, this.lineY - this.topY + 26);
      }
      lanes.fillStyle(0xfff4c9, 0.85).fillRect(this.laneX[0] - 22, this.lineY - 1, 148, 2);
      this.receptors = [];
      this.flashes = [];
      for (i = 0; i < 3; i++) {
        var r = this.add.image(this.laneX[i], this.lineY, 'mg_hnote' + i).setScale(2).setAngle(LANE_ANGLE[i]).setAlpha(0.35).setDepth(11);
        this.receptors.push(r);
        var f = this.add.image(this.laneX[i], this.lineY, 'mg_glow').setScale(6).setTint(LANE_COL[i]).setAlpha(0).setDepth(12);
        this.flashes.push(f);
      }

      this.comboText = lbl(this, W / 2, 22, '', { size: 11, color: '#fff4c9', bg: true, origin: [0.5, 0] }).setVisible(false);
      this.readyText = lbl(this, W / 2, 120, 'Prontos? ♪', { size: 18, color: '#f4c430', bg: true, weight: 900 });

      // partitura: ritmo fixo, com uns contratempos no meio pra ficar gostoso
      this.notes = this.makeChart();
      this.hits = 0; this.resolved = 0; this.combo = 0; this.beatN = -1;
      this.setProgress(0);

      this.input.on('pointerdown', function (p) {
        if (s.celebrating) return;
        var lane = p.x < W / 3 ? 0 : (p.x < W * 2 / 3 ? 1 : 2);
        s.press(lane);
      });
    }

    makeChart() {
      var rnd = N.util && N.util.rng ? N.util.rng(1406) : Math.random;
      var list = [], t = FIRST, lastLane = 1, n = 0;
      while (n < TOTAL) {
        var lane;
        // primeiras notas: bem previsíveis (esquerda, meio, direita, meio)
        if (n < 4) lane = [0, 1, 2, 1][n];
        else { lane = Math.floor(rnd() * 3); if (lane === lastLane && rnd() < 0.6) lane = (lane + 1 + Math.floor(rnd() * 2)) % 3; }
        list.push({ t: t, lane: lane, spr: null, done: false });
        lastLane = lane; n++;
        // espaçamento: quase sempre 1 batida; no meio, às vezes meia batida; de vez em quando pausa
        var step = BEAT;
        if (n > 8 && n < 22 && rnd() < 0.22) step = BEAT / 2;
        else if (n % 8 === 0) step = BEAT * 2;
        t += step;
      }
      this.endT = t + 400;
      return list;
    }

    buildStage() {
      var W = this.W, H = this.H, i;
      // céu
      this.add.image(0, 0, 'mg_hsky').setOrigin(0).setDisplaySize(W, H).setDepth(0);
      MG.starfield(this, 26, 1);
      this.add.image(70, 44, 'moon').setDepth(1).setAlpha(0.9);
      // treliça de luzes
      var g = this.add.graphics().setDepth(3);
      g.fillStyle(0x1a1f33, 1).fillRect(0, 26, W, 5);
      for (i = 0; i < W; i += 10) g.fillStyle(0x2c3350, 1).fillRect(i, 26, 1, 5);
      // holofotes
      this.spots = [];
      var kx = W / 480, spotX = [40 * kx, W / 2 - 90, W / 2 + 90, W - 40 * kx], spotC = [0xf4c430, 0xff6f91, 0x1fa3a8, 0xf4c430];
      for (i = 0; i < 4; i++) {
        var sp = this.add.graphics({ x: spotX[i], y: 30 }).setDepth(2);
        sp.fillStyle(spotC[i], 0.11).fillTriangle(0, 0, -34, 200, 34, 200);
        sp.fillStyle(spotC[i], 0.08).fillTriangle(0, 0, -18, 200, 18, 200);
        sp.angle = (i < 2 ? -1 : 1) * 14;
        this.spots.push(sp);
        this.add.image(spotX[i], 32, 'mg_lamp').setScale(2).setDepth(4);
        if (!this.rm) this.tweens.add({ targets: sp, angle: (i < 2 ? 1 : -1) * 14, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 300 });
      }
      // palco
      g = this.add.graphics().setDepth(5);
      g.fillStyle(0x3a2340, 1).fillRect(0, 222, W, 20);
      g.fillStyle(0x56345e, 1).fillRect(0, 222, W, 3);
      g.fillStyle(0x24152b, 1).fillRect(0, 242, W, 4);
      for (i = 6; i < W; i += 24) g.fillStyle(0x4a2c52, 1).fillRect(i, 228, 12, 1);
      // caixas de som
      g.fillStyle(0x15182a, 1).fillRect(118, 196, 22, 26).fillRect(W - 140, 196, 22, 26);
      g.fillStyle(0x2c3350, 1).fillCircle(129, 204, 5).fillCircle(129, 215, 4).fillCircle(W - 129, 204, 5).fillCircle(W - 129, 215, 4);
      // público (silhuetas)
      var c = this.add.graphics().setDepth(6);
      for (i = 0; i * 19 < W + 10; i++) {
        var x = 6 + i * 19 + (i % 2) * 5, y = 252 + (i % 3) * 3;
        c.fillStyle(i % 2 ? 0x0a1230 : 0x0d1838, 1).fillCircle(x, y, 7).fillRect(x - 9, y + 4, 18, 20);
      }
      this.crowd = c;
      // cantores
      var fy = 224;
      this.felipe = MG.char(this, 'felipe', 66, fy, 2, 0).setDepth(8);
      this.vitto = MG.char(this, 'vittorya', W - 66, fy, 2, 0).setDepth(8);
      this.add.image(84, fy - 30, 'mg_mic').setScale(2).setDepth(9);
      this.add.image(W - 84, fy - 30, 'mg_mic').setScale(2).setDepth(9).setFlipX(true);
      lbl(this, 66, fy + 3, 'Felipe', { size: 10, color: '#cfe0ff', bg: true, origin: [0.5, 0] });
      lbl(this, W - 66, fy + 3, 'Vittorya', { size: 10, color: '#ffd3df', bg: true, origin: [0.5, 0] });
      this.fBaseY = this.felipe.y; this.vBaseY = this.vitto.y;
    }

    makeTex() {
      if (!this.textures.exists('mg_hsky')) {
        var c = this.textures.createCanvas('mg_hsky', 120, 68), x = c.getContext();
        var bands = ['#081634', '#0b1d4f', '#10275f', '#163270', '#1d3d80', '#27458a', '#38407e'];
        for (var i = 0; i < bands.length; i++) { x.fillStyle = bands[i]; x.fillRect(0, Math.floor(i * 68 / bands.length), 120, Math.ceil(68 / bands.length) + 1); }
        x.strokeStyle = 'rgba(140,180,255,0.18)'; x.lineWidth = 1;
        for (i = 0; i < 5; i++) { x.beginPath(); x.arc(14 + i * 24, 16 + (i % 2) * 8, 5 + (i % 3) * 2, 0.3, 5.2); x.stroke(); }
        c.refresh();
      }
      // uma textura por pista, já colorida (tint não funciona no renderer Canvas)
      var NOTE = [
          '....XXXXX....',
          '..XXwwwwwXX..',
          '.XwwwwwwwwwX.',
          '.XwwwAwwwwwX.',
          'XwwwAAwwwwwwX',
          'XwwAAAAAAAwwX',
          'XwAAAAAAAAwwX',
          'XwwAAAAAAAwwX',
          'XwwwAAwwwwwwX',
          '.XwwwAwwwwwX.',
          '.XwwwwwwwwwX.',
          '..XXwwwwwXX..',
          '....XXXXX....'
      ];
      for (var L = 0; L < 3; L++) MG.pix(this, 'mg_hnote' + L, NOTE, { X: '#fff4c9', w: LANE_HEX[L], A: '#081634' });
      MG.pix(this, 'mg_mnote', [
        '..XXXX',
        '..X..X',
        '..X..X',
        '..X..X',
        'XXX.XX',
        'XXX.XX',
        '.X....'
      ], { X: '#fff4c9' });
      MG.pix(this, 'mg_lamp', [
        '.kkk.',
        'kkkkk',
        'kyyyk',
        '.yyy.'
      ], { k: '#2c3350', y: '#fff4c9' });
      MG.pix(this, 'mg_mic', [
        '.gg..',
        'gGGg.',
        '.gg..',
        '..k..',
        '..k..',
        '..k..',
        '..k..',
        '..k..',
        '..k..',
        '..k..',
        '..k..',
        '..k..',
        '..k..',
        '.kkk.'
      ], { g: '#8b8fa8', G: '#cfd3e6', k: '#1a1f33' });
    }

    press(lane) {
      if (this.celebrating) return;
      var now = this.elapsed, best = null, bd = 1e9;
      for (var i = 0; i < this.notes.length; i++) {
        var n = this.notes[i];
        if (n.done || n.lane !== lane) continue;
        var d = Math.abs(n.t - now);
        if (d < bd) { bd = d; best = n; }
        if (n.t - now > WIN_OK) break;
      }
      var rc = this.receptors[lane];
      rc.setAlpha(0.8);
      if (!this.rm) { rc.setScale(2.3); this.tweens.add({ targets: rc, scale: 2, alpha: 0.35, duration: 140 }); }
      else this.time.delayedCall(120, function () { rc.setAlpha(0.35); });
      if (best && bd <= WIN_OK) this.hit(best, bd <= WIN_PERFECT);
    }

    hit(n, perfect) {
      var s = this, x = this.laneX[n.lane];
      n.done = true; this.resolved++; this.hits++; this.combo++;
      if (n.spr) { n.spr.destroy(); n.spr = null; }
      sfx('heart', { pitch: [0.9, 1.06, 1.2][n.lane] * (perfect ? 1.05 : 1) });
      var f = this.flashes[n.lane];
      f.setAlpha(0.55);
      this.tweens.add({ targets: f, alpha: 0, duration: this.rm ? 160 : 320 });
      this.burst(x, this.lineY, perfect ? 8 : 5, 'sparkle', { dist: 22, tint: LANE_COL[n.lane] });
      pop(this, x, this.lineY - 22, perfect ? 'perfeito!' : 'boa!', LANE_HEX[n.lane], perfect ? 13 : 12);
      this.comboText.setText(this.combo + ' em sequência ♪').setVisible(this.combo > 2);
      this.sing(n.lane);
      this.setProgress(this.hits / GOAL);
      if (this.hits >= GOAL) this.time.delayedCall(500, function () { s.end(); });
    }

    sing(lane) {
      // notinhas saindo de quem "cantou" (esquerda: Dede, direita: Nene, meio: os dois)
      var who = lane === 0 ? [this.felipe] : lane === 2 ? [this.vitto] : [this.felipe, this.vitto];
      var s = this;
      who.forEach(function (c) {
        var m = s.add.image(c.x + Phaser.Math.Between(-6, 10), c.y - 50, Math.random() < 0.3 ? 'heart' : 'mg_mnote').setDepth(20).setScale(2);
        if (m.texture.key === 'mg_mnote') m.setTint(LANE_COL[lane]);
        s.tweens.add({ targets: m, y: m.y - (s.rm ? 8 : 30), x: m.x + (s.rm ? 0 : Phaser.Math.Between(-10, 10)), alpha: 0, duration: 900, onComplete: function () { m.destroy(); } });
      });
    }

    miss(n) {
      n.done = true; this.resolved++; this.combo = 0; this.comboText.setVisible(false);
      if (n.spr) {
        var sp = n.spr; n.spr = null;
        this.tweens.add({ targets: sp, alpha: 0, y: sp.y + 12, duration: 220, onComplete: function () { sp.destroy(); } });
      }
      if (Math.random() < 0.5) pop(this, this.laneX[n.lane], this.lineY + 14, 'quase!', '#cfe0ff', 11);
    }

    end() {
      if (this.celebrating) return;
      var msg = this.hits >= GOAL ? 'Que dueto lindo!' : 'Cantamos juntinhos ♪';
      pop(this, this.W / 2, 110, msg, '#f4c430', 16);
      this.win(this.hits);
    }

    win(score, skipped) {
      hideLabels(this);
      MG.music('vila');
      super.win(score, skipped);
    }

    update(t, dt) {
      if (this.celebrating) return;
      this.elapsed += dt;
      var now = this.elapsed, i, n;
      var K = this.K, JD = Phaser.Input.Keyboard.JustDown;
      if (K) {
        if (JD(K.LEFT) || JD(K.A)) this.press(0);
        if (JD(K.DOWN) || JD(K.S) || JD(K.UP) || JD(K.W)) this.press(1);
        if (JD(K.RIGHT) || JD(K.D)) this.press(2);
      }
      this.action(); // espaço não faz nada aqui; só limpa a borda

      if (this.readyText && now > FIRST - 900) {
        var rt = this.readyText; this.readyText = null;
        this.tweens.add({ targets: rt, alpha: 0, duration: 300, onComplete: function () { rt.destroy(); } });
      }

      // notas
      var span = this.lineY - this.topY;
      for (i = 0; i < this.notes.length; i++) {
        n = this.notes[i];
        if (n.done) continue;
        var dtn = n.t - now;
        if (dtn > FALL) break;
        if (!n.spr) n.spr = this.add.image(this.laneX[n.lane], this.topY, 'mg_hnote' + n.lane).setScale(2).setAngle(LANE_ANGLE[n.lane]).setDepth(15);
        n.spr.y = Math.round(this.lineY - (dtn / FALL) * span);
        if (dtn < -WIN_OK - 40) this.miss(n);
      }
      if (this.resolved >= this.notes.length && now > this.endT) this.end();

      // batida: cantores e público balançam
      var b = Math.floor(now / BEAT);
      if (b !== this.beatN) {
        this.beatN = b;
        if (!this.rm) {
          var bob = (b % 2) ? 2 : 0;
          this.felipe.y = this.fBaseY - bob; this.vitto.y = this.vBaseY - (2 - bob);
          this.crowd.y = (b % 2) ? -1 : 0;
        }
      }
    }
  }

  N.scenes.push(HungriaGame);
})();
