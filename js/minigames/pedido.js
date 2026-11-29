/* mg-pedido · "As palavras certas" (D). As palavras da pergunta estão espalhadas em estrelas no céu.
   Tocar nas estrelas na ordem certa forma "Você quer namorar comigo?" com linhas de constelação.
   Errar só faz a estrela tremer (e depois de 2 erros seguidos a estrela certa pisca de dica).
   Teclado: setas escolhem a estrela, Espaço/E/Enter confirma. Toque: toque direto na estrela. */
(function () {
  'use strict';
  var N = window.N, MG = N.MG;
  var WORDS = ['Você', 'quer', 'namorar', 'comigo', '?'];
  // posições no céu (da esquerda pra direita); as palavras são sorteadas nelas
  var SPOTS = [[138, 74], [214, 136], [292, 60], [362, 142], [428, 84]];

  function softGlow(scene) {
    if (scene.textures.exists('mg_soft')) return;
    var c = scene.textures.createCanvas('mg_soft', 48, 48), x = c.getContext();
    var gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 48, 48); c.refresh();
  }
  function frameOr(scene, key, f) { var t = scene.textures.get(key); return (t && t.has && t.has(f)) ? f : 0; }

  class PedidoGame extends MG.Base {
    constructor() { super('mg-pedido'); }

    create() {
      var s = this;
      this.setup({ bg: '#081634', skipMs: 35000, touch: 'Toque nas estrelas', keys: 'Setas escolhem · Espaço confirma' });
      this.action();
      softGlow(this);
      var W = this.W, H = this.H;
      this.next = 0; this.errors = 0; this.streak = 0; this.busy = false; this.sel = 0; this.pax = 0; this.pay = 0;

      // céu
      [0x081634, 0x0b1d4f, 0x0f2560, 0x132d70].forEach(function (c, i) { s.add.rectangle(0, i * 50, W, 50, c).setOrigin(0); });
      this.add.rectangle(0, 200, W, H - 200, 0x132d70).setOrigin(0);
      var sw = this.add.graphics();
      [[90, 150, 30], [250, 96, 40], [400, 40, 22], [330, 190, 26]].forEach(function (a, i) {
        a = [a[0] * W / 480, a[1], a[2]];
        sw.lineStyle(2, i % 2 ? 0x6f9be0 : 0xcfe0ff, 0.14);
        for (var r = 0; r < 3; r++) { sw.beginPath(); sw.arc(a[0], a[1], a[2] - r * 8, r, Math.PI * 1.5 + r); sw.strokePath(); }
      });
      MG.starfield(this, 34, 1);
      this.add.image(44, 44, 'mg_soft').setScale(1.2).setAlpha(0.35).setTint(0xf4e9a0);
      this.add.image(44, 44, 'moon').setScale(0.8);

      // chão: morrinho com os dois e o poste
      var g = this.add.graphics().setDepth(2);
      g.fillStyle(0x0f2f2a, 1).fillEllipse(70, H + 22, 260, 110);
      g.fillStyle(0x0a241f, 1).fillEllipse(W - 40, H + 30, 240, 90);
      this.add.rectangle(104, H - 16, 3, 70, 0x262b40).setOrigin(0.5, 1).setDepth(3);
      this.add.rectangle(104, H - 88, 7, 7, 0xf4c430).setDepth(3);
      var lg = this.add.image(104, H - 88, 'mg_soft').setScale(1.1).setAlpha(0.45).setTint(0xf4c430).setDepth(2);
      if (!this.rm) this.tweens.add({ targets: lg, alpha: 0.6, duration: 1200, yoyo: true, repeat: -1 });
      this.fel = this.add.sprite(46, H - 14, 'felipe', frameOr(this, 'felipe', 8)).setOrigin(0.5, 1).setScale(2).setDepth(5);
      this.vit = this.add.sprite(74, H - 14, 'vittorya', frameOr(this, 'vittorya', 4)).setOrigin(0.5, 1).setScale(2).setDepth(5);
      MG.bob(this, this.fel, 1, 700);

      // estrelas com palavras (ordem embaralhada, nunca da esquerda pra direita)
      var perm = [0, 1, 2, 3, 4];
      do { Phaser.Utils.Array.Shuffle(perm); } while (this.monotonic(perm));
      this.lines = this.add.graphics().setDepth(10);
      this.lineCur = this.add.graphics().setDepth(10);
      this.stars = [];
      for (var i = 0; i < SPOTS.length; i++) {
        var wi = perm[i];
        // espalha as estrelas entre a esquerda (depois do casal) e a direita, para qualquer largura
        var sx = 138 + (SPOTS[i][0] - 138) * (W - 52 - 138) / (428 - 138);
        var x = sx + Phaser.Math.Between(-8, 8), y = SPOTS[i][1] + Phaser.Math.Between(-6, 6);
        var glow = this.add.image(x, y, 'mg_soft').setScale(0.6).setAlpha(0.4).setTint(0xf4c430).setDepth(11);
        var im = this.add.image(x, y, 'mg_star').setScale(2).setDepth(12);
        var lb = MG.label(this, x, y + 19, WORDS[wi], { size: 14, color: '#fff8e6', bg: 'rgba(5,13,34,.6)' });
        if (!this.rm) {
          this.tweens.add({ targets: glow, alpha: 0.6, scale: 0.7, duration: 900 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          this.tweens.add({ targets: [im, lb], y: '-=2', duration: 1100 + i * 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }
        this.stars.push({ x: x, y: y, im: im, lb: lb, glow: glow, word: wi, lit: false });
      }
      // cursor de teclado (começa na estrela mais à esquerda)
      this.cursor = this.add.graphics().setDepth(13);
      if (!this.rm) this.tweens.add({ targets: this.cursor, alpha: 0.45, duration: 500, yoyo: true, repeat: -1 });

      // frase sendo formada
      this.buildPhrase();
      MG.label(this, W / 2 + 10, 30, '09/05/2022', { size: 11, color: '#dce8ff', bg: 'rgba(5,13,34,.55)' });

      this.setProgress(0);
      this.drawCursor();
      this.input.on('pointerdown', function (p) { s.tap(p.x, p.y); });
    }

    monotonic(p) { for (var i = 1; i < p.length; i++) if (p[i] < p[i - 1]) return false; return true; }

    buildPhrase() {
      // a frase que vai se formando: uma linha DOM nítida; cada palavra é um <span> que acende
      var W = this.W, html = WORDS.map(function (w, i) {
        return (i > 0 && w !== '?' ? ' ' : '') + '<span data-i="' + i + '">' + w + '</span>';
      }).join('');
      this.phrase = MG.label(this, W / 2 + 34, 216, html, { html: true, size: 16, color: '#ffe58a', bg: 'rgba(5,13,34,.72)', box: true });
      this.phrase.el.style.boxShadow = '0 0 0 .08em rgba(244,198,78,.6)';
      var spans = this.phrase.el.querySelectorAll('span');
      this.slots = [];
      for (var i = 0; i < spans.length; i++) (function (sp, list) {
        sp.style.color = 'transparent'; sp.style.textShadow = 'none';
        sp.style.borderBottom = '.09em solid rgba(207,224,255,.55)';
        list.push({ sp: sp, on: function () { sp.style.color = ''; sp.style.textShadow = ''; sp.style.borderBottomColor = 'transparent'; } });
      })(spans[i], this.slots);
    }

    slotPos(slot) {
      var L = MG.Layer, r = slot.sp.getBoundingClientRect(), root = L.root.getBoundingClientRect();
      return { x: (r.left + r.width / 2 - root.left) / L.u, y: (r.top + r.height / 2 - root.top) / L.u };
    }

    drawCursor() {
      var c = this.cursor; c.clear();
      if (this.celebrating || this.next >= WORDS.length) return;
      var st = this.stars[this.sel];
      c.lineStyle(1, 0xfff4c9, 0.9).strokeCircle(st.x, st.y, 12);
      c.fillStyle(0xfff4c9, 0.9).fillTriangle(st.x - 3, st.y - 18, st.x + 3, st.y - 18, st.x, st.y - 14);
    }

    tap(x, y) {
      if (this.celebrating || this.next >= WORDS.length) return;
      var best = -1, bd = 34;
      for (var i = 0; i < this.stars.length; i++) {
        var st = this.stars[i];
        // aceita toque na estrela ou na palavra embaixo dela
        var d = Math.min(Phaser.Math.Distance.Between(x, y, st.x, st.y), Phaser.Math.Distance.Between(x, y, st.lb.x, st.lb.y));
        if (d < bd) { bd = d; best = i; }
      }
      if (best < 0) return;
      this.sel = best; this.drawCursor();
      this.pick(best);
    }

    nav(dx, dy) {
      // ←/→ percorrem as estrelas por ordem horizontal, ↑/↓ por ordem vertical (sempre alcança todas)
      var cur = this.sel, key = dx ? 'x' : 'y', dir = dx || dy;
      var order = this.stars.map(function (o, i) { return i; });
      var st = this.stars;
      order.sort(function (a, b) { return st[a][key] - st[b][key]; });
      var pos = order.indexOf(cur);
      var nxt = order[(pos + dir + order.length) % order.length];
      if (nxt !== this.sel) { this.sel = nxt; MG.sfx('click'); this.drawCursor(); }
    }

    pick(i) {
      if (this.busy) return;
      var st = this.stars[i], s = this;
      if (st.lit) return; // já faz parte da constelação
      if (st.word !== this.next) { this.wrong(st); return; }
      this.streak = 0;
      this.busy = true;
      st.lit = true;
      MG.sfx('star');
      var prev = this.next > 0 ? this.stars.filter(function (o) { return o.word === s.next - 1; })[0] : null;
      var slot = this.slots[this.next];
      this.next++;
      this.setProgress(this.next / WORDS.length);
      st.im.setTint(0xfff4c9); st.glow.setTint(0xfff4c9).setAlpha(0.7);
      st.lb.setColor('#f4c430');
      if (!this.rm) this.tweens.add({ targets: st.im, scale: 2.8, duration: 140, yoyo: true, ease: 'Quad.easeOut' });
      this.burst(st.x, st.y, 8, 'sparkle', { dist: 18, dur: 500 });
      // palavra voa até a frase
      var fly = MG.label(this, st.lb.x, st.lb.y, WORDS[st.word], { size: 15, color: '#ffe58a' });
      var to = this.slotPos(slot);
      var land = function () { fly.destroy(); slot.on(); };
      if (this.rm) land(); else this.tweens.add({ targets: fly, x: to.x, y: to.y, duration: 420, ease: 'Cubic.easeInOut', onComplete: land });
      // linha da constelação
      var after = function () {
        s.busy = false;
        if (s.next >= WORDS.length) { s.cursor.clear(); s.time.delayedCall(250, function () { s.complete(); }); }
        else s.autoSelect();
      };
      if (!prev) { after(); return; }
      var p = { t: 0 };
      var commit = function () { s.lineCur.clear(); s.drawLine(s.lines, prev, st, 1); after(); };
      if (this.rm) { commit(); return; }
      this.tweens.add({ targets: p, t: 1, duration: 320, ease: 'Sine.easeInOut',
        onUpdate: function () { s.lineCur.clear(); s.drawLine(s.lineCur, prev, st, p.t); }, onComplete: commit });
    }

    drawLine(g, a, b, t) {
      var x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      g.lineStyle(5, 0xf4c430, 0.18).lineBetween(a.x, a.y, x, y);
      g.lineStyle(2, 0xfff4c9, 0.9).lineBetween(a.x, a.y, x, y);
    }

    autoSelect() {
      // no teclado, o cursor fica onde está (a pessoa escolhe); só sai de estrela já acesa
      if (!this.stars[this.sel].lit) { this.drawCursor(); return; }
      var cur = this.stars[this.sel], best = -1, bd = 1e9;
      for (var i = 0; i < this.stars.length; i++) {
        if (this.stars[i].lit) continue;
        var d = Phaser.Math.Distance.Between(cur.x, cur.y, this.stars[i].x, this.stars[i].y);
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) this.sel = best;
      this.drawCursor();
    }

    wrong(st) {
      var s = this;
      this.errors++; this.streak++;
      MG.sfx('close');
      if (!this.rm) {
        var x0 = st.im.x;
        this.tweens.add({ targets: [st.im, st.lb], x: '+=3', duration: 45, yoyo: true, repeat: 3, onComplete: function () { st.im.x = x0; st.lb.x = x0; } });
      } else st.lb.setColor('#ffb3c4');
      if (this.rm) this.time.delayedCall(400, function () { if (!st.lit) st.lb.setColor('#fff4c9'); });
      if (this.streak === 1) this.floatText(st.x, st.y - 16, 'hmm...', '#cfe0ff');
      if (this.streak >= 2) this.hint();
    }

    hint() {
      var s = this, right = this.stars.filter(function (o) { return o.word === s.next; })[0];
      if (!right) return;
      this.floatText(right.x, right.y - 18, 'essa aqui!', '#ffd3df');
      this.burst(right.x, right.y, 6, 'sparkle', { dist: 20, dur: 600 });
      if (!this.rm) this.tweens.add({ targets: right.im, scale: 3, duration: 200, yoyo: true, repeat: 2 });
    }

    complete() {
      var s = this, W = this.W;
      MG.sfx('open');
      // a constelação inteira brilha
      this.stars.forEach(function (st, i) {
        s.burst(st.x, st.y, 6, 'sparkle', { dist: 24, dur: 700 });
        if (!s.rm) s.tweens.add({ targets: st.glow, scale: 0.95, alpha: 0.9, duration: 500, delay: i * 80, yoyo: true });
      });
      this.phrase.el.style.boxShadow = '0 0 0 .12em #ffe58a, 0 0 1.2em rgba(255,229,138,.45)';
      // a resposta dela
      this.time.delayedCall(this.rm ? 300 : 700, function () {
        var b = MG.label(s, s.vit.x + 10, s.vit.y - 56, 'Sim! ❤', { size: 15, color: '#081634', bg: '#fff4c9', shadow: false, origin: [0.5, 1] });
        s.vit.setFrame(0); s.fel.setFrame(0);
        MG.sfx('heart');
        s.burst(s.vit.x, s.vit.y - 40, 10, 'heart', { dist: 30, up: 20, dur: 900 });
        if (!s.rm) { b.setAlpha(0); b.y += 8; s.tweens.add({ targets: b, alpha: 1, y: b.y - 8, duration: 300, ease: 'Back.easeOut' }); s.tweens.add({ targets: [s.fel, s.vit], y: '-=6', duration: 160, yoyo: true, repeat: 1 }); }
        s.time.delayedCall(s.rm ? 900 : 1500, function () { s.win(Math.max(1, 3 - Math.floor(s.errors / 3))); });
      });
    }

    update() {
      if (this.celebrating || this.next >= WORDS.length) return;
      var ax = this.axisX(), ay = this.axisY();
      ax = ax > 0.5 ? 1 : ax < -0.5 ? -1 : 0; ay = ay > 0.5 ? 1 : ay < -0.5 ? -1 : 0;
      if (ax && ax !== this.pax) this.nav(ax, 0);
      else if (ay && ay !== this.pay) this.nav(0, ay);
      this.pax = ax; this.pay = ay;
      if (this.action()) this.pick(this.sel);
    }
  }

  N.scenes.push(PedidoGame);
})();
