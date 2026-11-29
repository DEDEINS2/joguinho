/* mg-escola · "O bilhetinho" (C). Passe o bilhete de carteira em carteira até a Vittorya
   enquanto a professora escreve na lousa. Se ela virar e pegar, o bilhete só volta uma carteira (não dá pra perder).
   Controles: Espaço/E/Enter ou toque em qualquer lugar = passar o bilhete. */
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

  class EscolaGame extends MG.Base {
    constructor() { super('mg-escola'); }

    create() {
      var s = this;
      this.setup({ bg: '#2a3f6e', skipMs: 35000 });
      var W = this.W, H = this.H;
      this.makeTex();

      // room
      this.add.rectangle(0, 0, W, 92, 0x34497a).setOrigin(0);            // wall
      this.add.rectangle(0, 92, W, H - 92, 0x6b5136).setOrigin(0);       // wooden floor
      for (var y = 100; y < H; y += 12) this.add.rectangle(0, y, W, 1, 0x5a4330).setOrigin(0);
      // window with the starry sky (it's the Noite Estrelada game after all)
      this.add.rectangle(30, 22, 60, 46, 0x0b1d4f).setOrigin(0).setStrokeStyle(3, 0x8a6a45);
      this.add.image(48, 36, 'moon').setScale(0.6);
      for (var i = 0; i < 6; i++) this.add.image(36 + i * 9, 30 + (i % 3) * 10, 'sparkle');
      this.add.rectangle(W - 90, 22, 60, 46, 0x0b1d4f).setOrigin(0).setStrokeStyle(3, 0x8a6a45);
      for (i = 0; i < 6; i++) this.add.image(W - 84 + i * 9, 32 + (i % 2) * 14, 'sparkle');
      // blackboard
      this.add.rectangle(W / 2, 46, 200, 56, 0x1f3b2e).setStrokeStyle(4, 0x8a6a45);
      this.chalk = this.add.graphics().setDepth(2);
      this.chalkX = W / 2 - 86;
      lbl(this, W / 2, 26, '15/03/2022', { size: 10, color: '#e9f1e6', weight: 700, shadow: false, origin: [0.5, 0] });

      // teacher
      this.teacher = this.add.image(W / 2 + 40, 92, 'mg_teacher_back').setOrigin(0.5, 1).setScale(2).setDepth(5);
      this.bubble = lbl(this, 0, 0, '', { size: 14, color: '#081634', bg: '#fff4c9', box: true, shadow: false, weight: 900, origin: [0.5, 1] }).setVisible(false);
      this.state = 'board'; this.stateT = 1800;

      // desks
      this.desks = [];
      var n = 6, x0 = 50, dx = (W - 100) / (n - 1), dy = 176;
      for (i = 0; i < n; i++) {
        var x = x0 + dx * i, yy = dy + (i % 2 ? 8 : 0);
        var who;
        if (i === 0) who = this.add.sprite(x, yy - 2, 'felipe', 12).setOrigin(0.5, 1).setScale(2);
        else if (i === n - 1) who = this.add.sprite(x, yy - 2, 'vittorya', 12).setOrigin(0.5, 1).setScale(2);
        else who = this.add.image(x, yy - 2, 'mg_kid' + (i % 3)).setOrigin(0.5, 1).setScale(2);
        who.setDepth(8);
        this.add.image(x, yy + 10, 'mg_desk').setScale(2).setDepth(9);
        this.desks.push({ x: x, y: yy - 6, who: who });
      }
      lbl(this, this.desks[0].x, this.desks[0].y + 36, 'Felipe', { size: 10, color: '#cfe0ff', bg: true, origin: [0.5, 0] });
      lbl(this, this.desks[n - 1].x, this.desks[n - 1].y + 36, 'Vittorya', { size: 10, color: '#ffd3df', bg: true, origin: [0.5, 0] });

      this.at = 0; this.hopping = false; this.caught = 0;
      this.note = this.add.image(this.desks[0].x, this.desks[0].y, 'mg_note').setScale(2).setDepth(30);
      this.setProgress(0);

      this.input.on('pointerdown', function () { s.tryHop(); });
    }

    makeTex() {
      var P = { k: '#2b1d14', s: '#f0c8a0', h: '#3a2a1e', b: '#7a3b4b', g: '#8b8fa8', w: '#fff4c9', e: '#1a1a1a', r: '#c0392b', y: '#e8a33a' };
      MG.pix(this, 'mg_teacher_back', [
        '....hhhhh....', '...hhhhhhh...', '...hhhhhhh...', '...hhhhhhh...', '....hhhhh....', '.....sss.....',
        '...bbbbbbb...', '..bbbbbbbbb..', '..bbbbbbbbb..', '..bbbbbbbbbs.', '..bbbbbbbbbs.', '..bbbbbbbbb..',
        '...ggggggg...', '...ggggggg...', '...ggg.ggg...', '...ggg.ggg...', '...kk...kk...'
      ], P);
      MG.pix(this, 'mg_teacher_front', [
        '....hhhhh....', '...hhhhhhh...', '...hsssssh...', '...sesssess..', '...sssssss...', '....srrrs....',
        '...bbbwbbb...', '..bbbbwbbbb..', '..bbbbbbbbb..', '.sbbbbbbbbbs.', '.sbbbbbbbbbs.', '..bbbbbbbbb..',
        '...ggggggg...', '...ggggggg...', '...ggg.ggg...', '...ggg.ggg...', '...kk...kk...'
      ], P);
      var hairs = ['#3a2a1e', '#c98a3a', '#1a1a1a'], shirts = ['#4d8a5a', '#d9a441', '#5a6fb0'];
      for (var i = 0; i < 3; i++) {
        var pal = { h: hairs[i], c: shirts[i], s: '#f0c8a0' };
        MG.pix(this, 'mg_kid' + i, [
          '...hhhhhh...', '..hhhhhhhh..', '..hhhhhhhh..', '..hhhhhhhh..', '...hhhhhh...', '....ssss....',
          '..cccccccc..', '.cccccccccc.', '.cccccccccc.', '.cccccccccc.'
        ], pal);
      }
      MG.pix(this, 'mg_desk', [
        'oooooooooooooooooo', 'OOOOOOOOOOOOOOOOOO', 'OOOOOOOOOOOOOOOOOO', '.d..............d.', '.d..............d.', '.d..............d.'
      ], { o: '#b07a45', O: '#8a5a2b', d: '#5a3a1e' });
      MG.pix(this, 'mg_note', [
        '.wwwwww.', 'wwwwwwww', 'wpwwwwpw', 'wwppppww', 'wwwppwww', 'wwwwwwww', '.wwwwww.'
      ], { w: '#fff4c9', p: '#ff6f91' });
    }

    setTeacher(st) {
      this.state = st;
      var t = this.teacher;
      if (st === 'board') { t.setTexture('mg_teacher_back'); this.bubble.setVisible(false); this.stateT = Phaser.Math.Between(1500, 2600); }
      else if (st === 'warn') { this.showBubble('?'); this.stateT = 750; if (!this.rm) this.tweens.add({ targets: t, x: t.x + 2, duration: 60, yoyo: true, repeat: 2 }); }
      else if (st === 'look') { t.setTexture('mg_teacher_front'); this.showBubble('!'); this.stateT = 1300; MG.sfx('click'); }
    }
    showBubble(c) { this.bubble.setText(c).setPosition(this.teacher.x + 16, this.teacher.y - 34).setVisible(true); }

    tryHop() {
      if (this.celebrating || this.hopping || this.at >= this.desks.length - 1) return;
      var s = this;
      if (this.state === 'look') {
        // caught! the note slides back one desk (never more)
        this.caught++;
        MG.sfx('click');
        pop(this, this.note.x, this.note.y - 14, 'psiu!', '#ff9fb4', 13);
        this.bubble.setText('hmm...');
        if (this.at > 0) {
          this.hopping = true; this.at--;
          var d = this.desks[this.at];
          this.tweens.add({ targets: this.note, x: d.x, y: d.y, duration: 260, ease: 'Quad.easeOut', onComplete: function () { s.hopping = false; } });
        } else if (!this.rm) this.tweens.add({ targets: this.note, angle: { from: -15, to: 15 }, duration: 70, yoyo: true, repeat: 2, onComplete: function () { s.note.angle = 0; } });
        this.setProgress(this.at / (this.desks.length - 1));
        return;
      }
      this.hopping = true; this.at++;
      MG.sfx('step');
      var to = this.desks[this.at], from = { x: this.note.x, y: this.note.y };
      var p = { t: 0 };
      this.tweens.add({ targets: p, t: 1, duration: this.rm ? 180 : 320, ease: 'Sine.easeInOut',
        onUpdate: function () {
          s.note.x = from.x + (to.x - from.x) * p.t;
          s.note.y = from.y + (to.y - from.y) * p.t - Math.sin(p.t * Math.PI) * 22;
          if (!s.rm) s.note.angle = p.t * 360;
        },
        onComplete: function () {
          s.note.angle = 0; s.hopping = false;
          s.setProgress(s.at / (s.desks.length - 1));
          if (s.at > 0 && s.at < s.desks.length - 1 && !s.rm) s.tweens.add({ targets: to.who, y: to.who.y - 3, duration: 90, yoyo: true });
          if (s.at === s.desks.length - 1) s.arrived();
        } });
    }

    arrived() {
      var s = this, v = this.desks[this.desks.length - 1];
      this.teacherLocked = true;
      this.note.setVisible(false);
      v.who.setFrame(0);
      MG.sfx('open');
      this.burst(v.x, v.y - 30, 12, 'heart', { dist: 34, up: 20, dur: 900 });
      pop(this, v.x, v.y - 50, 'hihi ❤', '#ff9fb4', 14);
      this.time.delayedCall(900, function () { s.win(Math.max(1, 3 - s.caught)); });
    }

    win(score, skipped) {
      hideLabels(this);
      super.win(score, skipped);
    }

    update(t, dt) {
      if (this.celebrating) return;
      this.elapsed += dt;
      if (this.action()) this.tryHop();
      // teacher cycle (after 40s she just keeps writing: impossible to get stuck)
      if (!this.teacherLocked) {
        this.stateT -= dt;
        if (this.stateT <= 0) {
          if (this.elapsed > 40000) { if (this.state !== 'board') this.setTeacher('board'); this.stateT = 99999; }
          else if (this.state === 'board') this.setTeacher('warn');
          else if (this.state === 'warn') this.setTeacher('look');
          else this.setTeacher('board');
        }
      }
      // chalk writing while she faces the board
      if (this.state === 'board' && !this.rm && Math.random() < 0.25) {
        var cx = this.chalkX, cy = 44 + Math.sin(cx * 0.4) * 5 + (Math.floor((cx - (this.W / 2 - 86)) / 172) * 0);
        this.chalk.fillStyle(0xe9f1e6, 0.9).fillRect(cx, cy, 1, 1);
        this.chalkX += 0.6; if (this.chalkX > this.W / 2 + 86) { this.chalkX = this.W / 2 - 86; this.chalk.clear(); }
        this.teacher.x = Phaser.Math.Clamp(this.chalkX, this.W / 2 - 80, this.W / 2 + 80);
      }
    }
  }

  N.scenes.push(EscolaGame);
})();
