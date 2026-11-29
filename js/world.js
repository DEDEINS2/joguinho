/* world.js (A) — cena 'world': a vila sob a Noite Estrelada.
 * Mapa gerado por código num RenderTexture (1 draw), céu em parallax atrás (aparece acima dos morros),
 * Felipe controlado por N.Controls, Vittorya e Lininho seguem uma trilha de posições.
 * Lugares de N.STORY.places ficam em ordem ao longo do caminho; só o próximo não concluído brilha.
 * Eventos emitidos: 'place-done'(place). Escuta: 'minigame-done' {id,score,place}.
 * Texturas próprias usam o prefixo 'w_'.
 */
(function () {
  'use strict';
  var N = window.N = window.N || {};
  N.scenes = N.scenes || [];

  var TS = 16, MW = 150, MH = 26, G = 7;          // G = 1ª linha de chão (acima: morros/céu)
  var SPEED = 72;
  var DIRS = ['down', 'left', 'right', 'up'];

  function reduced() { return !!(N.reducedMotion || N.reduced); }
  function sfx(n, o) { try { if (N.Audio && N.Audio.sfx) N.Audio.sfx(n, o); } catch (e) {} }
  function music(n) { try { if (N.Audio && N.Audio.music) N.Audio.music(n); } catch (e) {} }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rectDist(px, py, r) {
    var dx = Math.max(r.x - px, 0, px - (r.x + r.w)), dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.sqrt(dx * dx + dy * dy);
  }

  /* centro (linha) do caminho dourado na coluna x */
  function pathRow(x) {
    var v = 14 + 2.6 * Math.sin(x / 10.5) + 1.3 * Math.sin(x / 4.7 + 1.3);
    if (x >= 128) v = v + (12 - v) * clamp((x - 128) / 9, 0, 1);  // sobe pro mirante
    return clamp(Math.round(v), 11, 17);
  }

  class WorldScene extends Phaser.Scene {
    constructor() { super('world'); }

    create() {
      var s = this;
      this.dead = false; this.flow = false; this.lastHint = undefined;
      this.T = (N.Sprites && N.Sprites.T) || (N.Stub && N.Stub.Sprites.T);
      this.places = ((N.STORY && N.STORY.places) || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      N.state.done = N.state.done || {}; N.state.visited = N.state.visited || {};
      this.makeTextures();
      this.layout();
      this.buildMap();
      this.buildSky();
      this.buildPlaces();
      this.buildDecor();
      this.buildChars();

      var cam = this.cameras.main;
      cam.setBounds(0, 0, MW * TS, MH * TS);
      cam.setRoundPixels(true);
      cam.startFollow(this.felipe, true, 0.12, 0.12, 0, 28);
      cam.fadeIn(reduced() ? 0 : 600, 8, 22, 52);

      music('vila');
      this.saveT = 0; this.stepT = 0; this.moved = false;
      this.refreshPlaces();
      if (N.ui && N.ui.refreshHud) try { N.ui.refreshHud(); } catch (e) {}
      if (N.Controls) { N.Controls.action = false; if (N.Controls.reset) N.Controls.reset(); }

      this.events.once('shutdown', function () { s.dead = true; s.cleanup(); });
      this.events.on('resume', function () { if (N.Controls) N.Controls.action = false; music('vila'); });

      var first = !Object.keys(N.state.done).length && !N.state.pos;
      if (first) {
        this.flow = true;
        this.time.delayedCall(reduced() ? 100 : 700, function () {
          s.say((N.STORY && N.STORY.intro) || []).then(function () {
            if (s.dead) return;
            s.flow = false; s.storePos(); N.save();
          });
        });
      }
    }

    cleanup() {
      if (this.mgHandler) { N.events.off('minigame-done', this.mgHandler); this.mgHandler = null; }
      this.hint(null);
      this.storePos();
    }

    /* ---------- helpers de UI ---------- */
    ui() { return N.ui || (this.scene.get('ui') && this.scene.get('ui').say ? this.scene.get('ui') : null); }
    say(lines) { var u = this.ui(); return new Promise(function (r) { if (!u || !lines || !lines.length) return r(); try { u.say(lines, r); } catch (e) { console.error(e); r(); } }); }
    showMemory(m) { var u = this.ui(); return new Promise(function (r) { if (!u) return r(); try { u.memory(m, r); } catch (e) { console.error(e); r(); } }); }
    hint(t) { if (t === this.lastHint) return; this.lastHint = t; var u = this.ui(); if (u && u.hint) u.hint(t); }
    busy() { var u = this.ui(); return this.flow || (u && u.isBusy && u.isBusy()) || (N.Controls && N.Controls.pause); }
    actKey() { var u = this.ui(); return (u && u.isTouch) ? 'A' : 'Espaço'; }

    /* ---------- texturas próprias ---------- */
    makeTextures() {
      var tx = this.textures;
      if (!tx.exists('w_glow')) {
        var c = tx.createCanvas('w_glow', 64, 64), g = c.getContext();
        var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64); c.refresh();
      }
      // brilhos pré-coloridos (setTint não funciona no Canvas)
      [['w_glowGold', '244,196,48'], ['w_glowWarm', '255,184,84'], ['w_glowMoon', '244,228,150'], ['w_glowBlue', '150,190,255'], ['w_glowCream', '255,244,200']].forEach(function (d) {
        if (tx.exists(d[0])) return;
        var cc = tx.createCanvas(d[0], 64, 64), gg = cc.getContext();
        var rg = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
        rg.addColorStop(0, 'rgba(' + d[1] + ',1)'); rg.addColorStop(0.35, 'rgba(' + d[1] + ',.42)'); rg.addColorStop(1, 'rgba(' + d[1] + ',0)');
        gg.fillStyle = rg; gg.fillRect(0, 0, 64, 64); cc.refresh();
      });
      if (!tx.exists('w_vig')) {
        var vc = tx.createCanvas('w_vig', Math.round(N.W / 2), 135), vg = vc.getContext();
        var vw = Math.round(N.W / 2), vr = vg.createRadialGradient(vw / 2, 70, 40, vw / 2, 70, 150 * vw / 240);
        vr.addColorStop(0, 'rgba(5,13,34,0)'); vr.addColorStop(0.6, 'rgba(5,13,34,.12)'); vr.addColorStop(1, 'rgba(5,13,34,.6)');
        vg.fillStyle = vr; vg.fillRect(0, 0, vw, 135); vc.refresh();
      }
      if (!tx.exists('w_arrow')) {
        var a = this.make.graphics({ add: false });
        a.fillStyle(0x081634, 1).fillTriangle(0, 0, 11, 5.5, 0, 11);
        a.fillStyle(0xf4c430, 1).fillTriangle(1, 2, 8, 5.5, 1, 9);
        a.generateTexture('w_arrow', 11, 11); a.destroy();
      }
      if (!tx.exists('w_prop')) {
        var p = this.make.graphics({ add: false });
        p.fillStyle(0x4d5f86, 1).fillRect(0, 14, 32, 18); p.fillStyle(0x2c3f7a, 1).fillTriangle(0, 16, 16, 0, 32, 16);
        p.fillStyle(0xf2c14e, 1).fillRect(13, 20, 6, 6); p.generateTexture('w_prop', 32, 32); p.destroy();
      }
      if (!tx.exists('w_hills')) {
        var h = tx.createCanvas('w_hills', 480, 60), k = h.getContext();
        k.fillStyle = '#16306a';
        k.beginPath(); k.moveTo(0, 60);
        for (var x = 0; x <= 480; x += 4) k.lineTo(x, 26 + 10 * Math.sin(x * Math.PI * 2 * 10 / 480) + 6 * Math.sin(x * Math.PI * 2 * 25 / 480 + 2));
        k.lineTo(480, 60); k.closePath(); k.fill();
        k.fillStyle = '#0f2352';
        k.beginPath(); k.moveTo(0, 60);
        for (x = 0; x <= 480; x += 4) k.lineTo(x, 40 + 7 * Math.sin(x * Math.PI * 2 * 15 / 480 + 1) + 4 * Math.sin(x * Math.PI * 2 * 37 / 480));
        k.lineTo(480, 60); k.closePath(); k.fill();
        h.refresh();
      }
    }

    /* ---------- posições dos lugares ---------- */
    layout() {
      var n = this.places.length, s = this;
      this.PX = this.places.map(function (p, i) { return n > 1 ? Math.round(10 + i * (129 / (n - 1))) : 20; });
      this.riverX = 62; this.beachX = -999;
      this.places.forEach(function (p, i) {
        if (p.prop === 'bridgeBig' || p.id === 'ponte') s.riverX = s.PX[i];
        if (p.prop === 'beachUmbrella' || p.id === 'praia') s.beachX = s.PX[i];
      });
      this.rows = []; for (var x = 0; x < MW; x++) this.rows.push(pathRow(x));
      // o caminho cruza o rio reto
      var rr = this.rows[this.riverX]; for (x = this.riverX - 3; x <= this.riverX + 3; x++) if (this.rows[x] !== undefined) this.rows[x] = rr;
    }

    /* ---------- mapa ---------- */
    buildMap() {
      var T = this.T, rnd = N.util.rng(20220509), s = this;
      var map = this.map = [], solid = this.solid = [], prot = [];
      var SOLID = {}; [T.water, T.tree, T.cypress, T.wall, T.roof, T.window, T.hill, T.fence, T.bush].forEach(function (t) { SOLID[t] = 1; });
      this.SOLID = SOLID;
      for (var y = 0; y < MH; y++) { map.push(new Array(MW).fill(-1)); prot.push(new Array(MW).fill(0)); }
      var set = function (x, y, t) { if (x >= 0 && y >= 0 && x < MW && y < MH) map[y][x] = t; };
      var get = function (x, y) { return (x >= 0 && y >= 0 && x < MW && y < MH) ? map[y][x] : -2; };

      // chão base + morros
      for (var x = 0; x < MW; x++) {
        var ht = clamp(Math.round(4 + 1.2 * Math.sin(x * 0.19) + 0.8 * Math.sin(x * 0.071 + 1)), 3, 6);
        for (y = ht; y < G; y++) set(x, y, T.hill);
        for (y = G; y < MH; y++) set(x, y, rnd() < 0.32 ? T.grass2 : T.grass);
      }
      // margem de árvores
      for (x = 0; x < MW; x++) {
        for (y = G; y < G + 2; y++) if (rnd() < (y === G ? 0.85 : 0.45)) set(x, y, rnd() < 0.25 ? T.cypress : T.tree);
        for (y = MH - 2; y < MH; y++) set(x, y, rnd() < 0.3 ? T.cypress : T.tree);
      }
      for (y = G; y < MH; y++) { set(0, y, T.tree); set(1, y, rnd() < 0.6 ? T.tree : T.cypress); set(MW - 1, y, T.tree); set(MW - 2, y, rnd() < 0.6 ? T.tree : T.cypress); }

      // praia: areia + mar
      if (this.beachX > 0) {
        for (x = this.beachX - 10; x <= this.beachX + 10; x++) {
          var edge = (x === this.beachX - 10 || x === this.beachX + 10);
          for (y = this.rows[x] + 3; y < MH; y++) {
            var seaTop = 21 + Math.round(Math.sin(x * 0.6) * 0.8);
            if (y >= seaTop) set(x, y, T.water); else if (!edge || rnd() < 0.5) set(x, y, T.sand);
          }
        }
      }
      // rio
      for (y = G - 1; y < MH; y++) {
        var off = Math.abs(y - this.rows[this.riverX]) <= 3 ? 0 : Math.round(Math.sin(y * 0.45) * 1.3);
        var cx = this.riverX + off;
        for (x = cx - 1; x <= cx + 1; x++) set(x, y, T.water);
      }
      // caminho dourado (2 de largura, contínuo); sobre água vira ponte
      for (x = 2; x <= MW - 4; x++) {
        var a = this.rows[x], b = x > 2 ? this.rows[x - 1] : a;
        for (y = Math.min(a, b); y <= Math.max(a, b) + 1; y++) {
          set(x, y, get(x, y) === T.water ? T.bridge : T.path); prot[y][x] = 1;
        }
      }
      this.prot = prot;

      // praças dos lugares (limpas de obstáculos)
      this.places.forEach(function (p, i) {
        var px = s.PX[i], r = s.rows[px];
        if (p.prop === 'bridgeBig' || p.id === 'ponte') return;
        var down = (p.prop === 'beachUmbrella');
        var y0 = down ? r + 2 : r - 5, y1 = down ? r + 5 : r - 1;
        for (var yy = y0; yy <= y1; yy++) for (var xx = px - 3; xx <= px + 3; xx++) {
          var cur = get(xx, yy); if (cur < 0 || prot[yy][xx]) continue;
          var ring = (xx === px - 3 || xx === px + 3 || yy === y0);
          set(xx, yy, down ? T.sand : (ring && rnd() < 0.55 ? T.flowers : ((xx + yy) % 3 ? T.grass : T.grass2)));
          prot[yy][xx] = 2;
        }
      });

      // casinhas de tile (vila)
      var free = function (x0, y0, w, h) {
        for (var yy = y0 - 1; yy <= y0 + h; yy++) for (var xx = x0 - 1; xx <= x0 + w; xx++) {
          var t = get(xx, yy); if (t < 0 || t === T.water || t === T.bridge || prot[yy][xx] || yy < G + 1) return false;
        }
        return true;
      };
      var houseCols = [16, 29, 42, 55, 69, 81, 94, 107, 120, 133];
      houseCols.forEach(function (hx, k) {
        var r = s.rows[hx], up = (k % 2 === 0), y0 = up ? r - 4 : r + 4, w = 3 + (k % 3 === 0 ? 1 : 0);
        if (!free(hx, y0, w, 2)) { y0 = up ? r + 4 : r - 4; if (!free(hx, y0, w, 2)) return; }
        for (var i = 0; i < w; i++) { set(hx + i, y0, T.roof); set(hx + i, y0 + 1, (i === 1 || i === w - 2 && w > 3) ? T.window : T.wall); prot[y0][hx + i] = prot[y0 + 1][hx + i] = 3; }
        if (rnd() < 0.7) for (i = -1; i <= w; i++) if (get(hx + i, y0 + 2) === T.grass || get(hx + i, y0 + 2) === T.grass2) set(hx + i, y0 + 2, i === -1 || i === w ? T.fence : T.flowers);
      });

      // natureza espalhada
      for (y = G + 2; y < MH - 2; y++) for (x = 2; x < MW - 2; x++) {
        var t = map[y][x];
        if ((t !== T.grass && t !== T.grass2) || prot[y][x]) continue;
        var nearPath = false;
        for (var dy = -1; dy <= 1 && !nearPath; dy++) for (var dx = -1; dx <= 1; dx++) if (prot[y + dy] && prot[y + dy][x + dx] === 1) { nearPath = true; break; }
        var v = rnd();
        if (nearPath) { if (v < 0.12) set(x, y, T.flowers); continue; }
        if (v < 0.05) set(x, y, T.tree);
        else if (v < 0.075) set(x, y, T.cypress);
        else if (v < 0.1) set(x, y, T.bush);
        else if (v < 0.19) set(x, y, T.flowers);
      }
      // canteiros de flores (girassóis)
      for (var f = 0; f < 26; f++) {
        var fx = 3 + Math.floor(rnd() * (MW - 6)), fy = G + 2 + Math.floor(rnd() * (MH - G - 4));
        for (dy = 0; dy < 2; dy++) for (dx = 0; dx < 3; dx++) { var tt = get(fx + dx, fy + dy); if ((tt === T.grass || tt === T.grass2) && rnd() < 0.8) set(fx + dx, fy + dy, T.flowers); }
      }

      // solidez
      for (y = 0; y < MH; y++) { solid.push([]); for (x = 0; x < MW; x++) solid[y].push(map[y][x] < 0 || !!SOLID[map[y][x]]); }

      // ciprestes altos e janelas viram sprites (y-sort / luz)
      this.tallCyp = this.textures.exists('cypressTall');
      this.cypList = []; this.winList = []; this.flowerList = []; this.waterList = []; this.grassList = [];
      for (y = 0; y < MH; y++) for (x = 0; x < MW; x++) {
        t = map[y][x];
        if (t === T.cypress) this.cypList.push([x, y]);
        else if (t === T.window) this.winList.push([x, y]);
        else if (t === T.flowers) this.flowerList.push([x, y]);
        else if (t === T.water) this.waterList.push([x, y]);
        else if ((t === T.grass || t === T.grass2) && !prot[y][x] && y > G + 1) this.grassList.push([x, y]);
      }
      // desenha tudo num RenderTexture
      this.groundMap = map;
      this.groundRT = this.add.renderTexture(0, 0, MW * TS, MH * TS).setOrigin(0, 0).setDepth(-5);
      this.drawGround();
      // celular: se o WebGL perder o contexto e voltar, o RenderTexture volta vazio -> redesenha
      var s = this, onGL = function () { if (!s.dead) try { s.drawGround(); } catch (e) { console.error(e); } };
      N.events.on('gl-restored', onGL);
      this.events.once('shutdown', function () { N.events.off('gl-restored', onGL); });
    }

    drawGround() {
      var map = this.groundMap, rt = this.groundRT, T = this.T, x, y, t;
      if (!map || !rt) return;
      if (rt.clear) rt.clear();
      var tex = this.textures.get('tiles');
      var dt = rt.beginDraw ? rt : rt.texture;
      dt.beginDraw();
      for (y = 0; y < MH; y++) for (x = 0; x < MW; x++) {
        t = map[y][x]; if (t < 0) continue;
        var base = (t === T.tree || t === T.cypress || t === T.bush || t === T.flowers || t === T.fence) ? ((x * 7 + y * 3) % 3 ? T.grass : T.grass2) : -1;
        if (base >= 0 && tex.has(base)) dt.batchDrawFrame('tiles', base, x * TS, y * TS);
        if (t === T.cypress && this.tallCyp) continue;
        if (tex.has(t)) dt.batchDrawFrame('tiles', t, x * TS, y * TS);
      }
      dt.endDraw();
    }

    isSolidTile(tx, ty) { return ty < 0 || tx < 0 || tx >= MW || ty >= MH || this.solid[ty][tx]; }
    blocked(px, py) {   // caixa dos pés (10x6) centrada em px, base em py
      var x0 = px - 5, x1 = px + 5, y0 = py - 6, y1 = py - 1;
      var tx0 = Math.floor(x0 / TS), tx1 = Math.floor(x1 / TS), ty0 = Math.floor(y0 / TS), ty1 = Math.floor(y1 / TS);
      for (var ty = ty0; ty <= ty1; ty++) for (var tx = tx0; tx <= tx1; tx++) if (this.isSolidTile(tx, ty)) return true;
      for (var i = 0; i < this.colliders.length; i++) {
        var r = this.colliders[i];
        if (x1 > r.x && x0 < r.x + r.w && y1 > r.y && y0 < r.y + r.h) return true;
      }
      return false;
    }

    /* ---------- céu (parallax) ---------- */
    buildSky() {
      var rm = reduced(), s = this;
      this.sky = this.add.tileSprite(0, 0, N.W, N.H, 'skyswirl').setOrigin(0).setScrollFactor(0).setDepth(-20);
      this.sky.setTileScale(2, 2);
      this.sky2 = this.add.tileSprite(0, 0, N.W, N.H, 'skyswirl').setOrigin(0).setScrollFactor(0).setDepth(-19.5).setTileScale(3, 3).setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD);
      var moon = this.add.image(N.W - 70, 30, 'moon').setScrollFactor(0.06, 0).setDepth(-18);
      this.add.image(moon.x, moon.y, 'w_glowMoon').setScrollFactor(0.06, 0).setDepth(-19).setAlpha(0.6).setScale(1.8).setBlendMode(Phaser.BlendModes.ADD);
      this.hillsBg = this.add.tileSprite(0, 44, N.W, 60, 'w_hills').setOrigin(0).setScrollFactor(0, 0).setDepth(-16);
      // estrelas de fundo (ficam escondidas atrás do chão quando a câmera desce)
      var rnd = N.util.rng(9);
      this.bgStars = [];
      for (var i = 0; i < 46; i++) {
        var st = this.add.image(rnd() * (N.W + 0.25 * (MW * TS - N.W) + 20), 4 + rnd() * 52, rnd() < 0.7 ? 'sparkle' : 'star')
          .setScrollFactor(0.25, 0).setDepth(-17).setAlpha(0.35 + rnd() * 0.5);
        if (st.texture.key === 'star') {
          st.setScale(0.5 + rnd() * 0.4);
          var halo = this.add.image(st.x, st.y, 'w_glowCream').setScrollFactor(0.25, 0).setDepth(-17).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setScale(0.35);
          if (!rm) this.tweens.add({ targets: halo, scale: 0.55, alpha: 0.15, duration: 1600 + rnd() * 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: rnd() * 1500 });
        }
        if (!rm) this.tweens.add({ targets: st, alpha: 0.15, duration: 900 + rnd() * 1800, yoyo: true, repeat: -1, delay: rnd() * 2000, ease: 'Sine.easeInOut' });
      }
      // estrelas-lembrança: uma por lugar, acesas quando concluído
      this.skyStars = this.places.map(function (p, i) {
        var wx = s.PX[i] * TS + 8;
        var x = N.W / 2 + 0.25 * (wx - N.W / 2), y = 12 + (i % 3) * 11;
        var glow = s.add.image(x, y, 'w_glowGold').setScrollFactor(0.25, 0).setDepth(-17).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5).setAlpha(0);
        var star = s.add.image(x, y, 'memoryStar').setScrollFactor(0.25, 0).setDepth(-16).setAlpha(0.18).setScale(0.6).setTint(0x8fa6d8);
        return { star: star, glow: glow };
      });
    }

    /* ---------- lugares ---------- */
    buildPlaces() {
      var s = this, seen = {};
      this.colliders = [];
      this.spots = this.places.map(function (p, i) {
        var px = s.PX[i], r = s.rows[px], cx = px * TS + 8;
        var key = s.textures.exists(p.prop) ? p.prop : (s.textures.exists('house') ? 'house' : 'w_prop');
        var img, coll = null, kind = 'up';
        if (p.prop === 'bridgeBig' || p.id === 'ponte') kind = 'bridge';
        else if (p.prop === 'beachUmbrella') kind = 'down';
        if (kind === 'bridge') {
          img = s.add.image(cx, (r + 1) * TS, key).setOrigin(0.5, 0.5).setDepth(-4);
        } else if (kind === 'down') {
          img = s.add.image(cx, (r + 2) * TS + 4, key).setOrigin(0.5, 0);
          coll = { x: cx - 3, y: img.y + img.height - 5, w: 6, h: 5 };
        } else {
          img = s.add.image(cx, r * TS - 2, key).setOrigin(0.5, 1);
          var w = img.width, h = img.height;
          if (p.prop === 'lamp') coll = { x: cx - 3, y: img.y - 5, w: 6, h: 5 };
          else if (p.prop === 'bench') coll = { x: cx - w / 2 + 2, y: img.y - Math.min(9, h), w: w - 4, h: Math.min(9, h) };
          else { var ch = Math.min(Math.round(h * 0.45), 24); coll = { x: cx - w / 2 + 3, y: img.y - ch, w: w - 6, h: ch }; }
        }
        if (seen[key]) img.setFlipX(true);
        seen[key] = 1;
        if (kind !== 'bridge') img.setDepth(img.y + (kind === 'down' ? img.height : 0));
        if (coll) s.colliders.push(coll);
        var b = img.getBounds();
        var area = { x: b.x, y: b.y, w: b.width, h: b.height };
        var topY = kind === 'bridge' ? b.y - 6 : b.y;
        var glow = s.add.image(cx, kind === 'bridge' ? img.y : b.y + b.height - 6, 'w_glowGold').setBlendMode(Phaser.BlendModes.ADD)
          .setScale(Math.max(1.4, b.width / 30), 0.9).setAlpha(0).setDepth(-3);
        var mark = s.add.image(cx, topY - 10, 'memoryStar').setDepth(2000).setAlpha(0);
        return { p: p, i: i, img: img, area: area, glow: glow, mark: mark, x: cx, topY: topY };
      });

      // seta para o próximo lugar quando fora da tela
      this.arrow = this.add.image(0, 0, 'w_arrow').setScrollFactor(0).setDepth(3000).setVisible(false);
    }

    nextIndex() {
      for (var i = 0; i < this.places.length; i++) if (!N.state.done[this.places[i].id]) return i;
      return -1;
    }

    refreshPlaces() {
      var s = this, nx = this.nextIndex(), rm = reduced();
      this.next = nx;
      this.spots.forEach(function (sp, i) {
        var done = !!N.state.done[sp.p.id];
        s.tweens.killTweensOf([sp.glow, sp.mark]);
        sp.mark.setScale(1).setY(sp.topY - 10);
        if (i === nx) {
          sp.img.clearTint();
          sp.glow.setAlpha(0.55); sp.mark.setAlpha(1).setTint(0xffffff);
          if (!rm) {
            s.tweens.add({ targets: sp.glow, alpha: 0.25, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            s.tweens.add({ targets: sp.mark, y: sp.topY - 15, scale: 1.15, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          }
        } else if (done) {
          sp.img.clearTint(); sp.glow.setAlpha(0.12);
          sp.mark.setAlpha(0.55).setScale(0.55).setTint(0xfff4c9);
        } else {
          sp.img.setTint(0x7d8ab8); sp.glow.setAlpha(0); sp.mark.setAlpha(0);
        }
        var ss = s.skyStars[i];
        if (ss) {
          if (done) { ss.star.clearTint().setAlpha(1).setScale(0.75); ss.glow.setAlpha(0.6); }
          else { ss.star.setTint(0x8fa6d8).setAlpha(0.18).setScale(0.6); ss.glow.setAlpha(0); }
        }
      });
      N.state.chapter = this.places.filter(function (p) { return N.state.done[p.id]; }).length;
    }

    /* ---------- decoração viva ---------- */
    buildDecor() {
      var s = this, T = this.T, rm = reduced(), rnd = N.util.rng(77);
      // postes de luz ao longo do caminho
      if (this.textures.exists('lamp')) {
        for (var x = 6; x < MW - 6; x += 8) {
          var near = this.PX.some(function (px) { return Math.abs(px - x) < 4; }) || Math.abs(x - this.riverX) < 4;
          if (near) continue;
          var r = this.rows[x], top = Math.min(this.rows[x - 1], this.rows[x], this.rows[x + 1]);
          var ty = (x % 16 < 8) ? top - 1 : Math.max(this.rows[x - 1], this.rows[x], this.rows[x + 1]) + 2;
          if (ty < G || ty >= MH || this.isSolidTile(x, ty) || this.map[ty][x] === T.path || this.map[ty][x] === T.bridge) continue;
          var lx = x * TS + 8, ly = ty * TS + 14;
          var lamp = this.add.image(lx, ly, 'lamp').setOrigin(0.5, 1).setDepth(ly);
          var gl = this.add.image(lx, ly - lamp.height + 4, 'w_glowWarm').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6).setScale(0.9).setDepth(ly + 1);
          this.add.image(lx, ly, 'w_glowWarm').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.18).setScale(1.6, 0.8).setDepth(-3);
          this.colliders.push({ x: lx - 3, y: ly - 5, w: 6, h: 5 });
          if (!rm) this.tweens.add({ targets: gl, alpha: 0.42, duration: 300 + rnd() * 500, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [3], delay: rnd() * 800 });
        }
      }
      // vaga-lumes
      for (var i = 0; i < 70; i++) {
        var fx = 3 * TS + rnd() * (MW - 6) * TS, fy = (G + 2) * TS + rnd() * (MH - G - 4) * TS;
        var ff = this.add.image(fx, fy, this.textures.exists('firefly') ? 'firefly' : 'sparkle').setAlpha(0.8).setDepth(2500).setBlendMode(Phaser.BlendModes.ADD);
        if (!rm) {
          this.tweens.add({ targets: ff, alpha: 0.05, duration: 700 + rnd() * 1400, yoyo: true, repeat: -1, delay: rnd() * 1500 });
          this.tweens.add({ targets: ff, x: fx + (rnd() - 0.5) * 40, y: fy + (rnd() - 0.5) * 24, duration: 2500 + rnd() * 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }
      }
      var has = function (k) { return s.textures.exists(k); };
      var pick = function (list, n) { var out = []; if (!list.length) return out; for (var k = 0; k < n; k++) out.push(list[Math.floor(rnd() * list.length)]); return out; };
      // reflexo de estrelas no rio/mar
      pick(this.waterList, 70).forEach(function (w) {
        var key = has('starReflect') ? 'starReflect' : 'sparkle';
        var im = s.add.image(w[0] * TS + 3 + rnd() * 10, w[1] * TS + 3 + rnd() * 10, key).setAlpha(0.65).setDepth(-2).setBlendMode(Phaser.BlendModes.ADD);
        if (!rm) s.tweens.add({ targets: im, alpha: 0.1, scaleX: 1.4, duration: 700 + rnd() * 1100, yoyo: true, repeat: -1, delay: rnd() * 1400, ease: 'Sine.easeInOut' });
      });
      if (has('lilypad')) pick(this.waterList, 18).forEach(function (w) { s.add.image(w[0] * TS + 8, w[1] * TS + 8, 'lilypad').setDepth(-2.5); });
      // ciprestes altos (silhuetas da Noite Estrelada)
      if (this.tallCyp) this.cypList.forEach(function (c) {
        var bx = c[0] * TS + 8, by = c[1] * TS + 16;
        var im = s.add.image(bx, by, 'cypressTall').setOrigin(0.5, 1).setDepth(by - 2);
        if (rnd() < 0.5) im.setFlipX(true);
        if (!rm && rnd() < 0.5) s.tweens.add({ targets: im, angle: { from: -1.2, to: 1.2 }, duration: 2200 + rnd() * 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: rnd() * 2000 });
      });
      // girassóis nos canteiros
      if (has('sunflower')) pick(this.flowerList, 90).forEach(function (f, k) {
        var bx = f[0] * TS + 3 + rnd() * 10, by = f[1] * TS + 10 + rnd() * 6;
        var im = s.add.image(bx, by, 'sunflower').setOrigin(0.5, 1).setDepth(by - 4);
        if (!rm && k % 2) s.tweens.add({ targets: im, angle: { from: -4, to: 4 }, duration: 1600 + rnd() * 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
      // pedrinhas, capim, flores extras (se o B fizer)
      [['rock', 22], ['grass3', 60], ['flowers2', 50], ['reeds', 0]].forEach(function (d) {
        if (!has(d[0]) || !d[1]) return;
        pick(s.grassList, d[1]).forEach(function (g) { var by = g[1] * TS + 14; s.add.image(g[0] * TS + 8, by, d[0]).setOrigin(0.5, 1).setDepth(d[0] === 'rock' ? by - 6 : -4); });
      });
      if (has('reeds')) this.waterList.forEach(function (w) {
        if (rnd() > 0.25) return;
        [-1, 1].forEach(function (d) {
          var nx = w[0] + d, row = s.map[w[1]];
          if (row && (row[nx] === T.grass || row[nx] === T.grass2 || row[nx] === T.sand)) { var by = w[1] * TS + 15; s.add.image(nx * TS + 8 - d * 4, by, 'reeds').setOrigin(0.5, 1).setDepth(by - 6); }
        });
      });
      // luz quente nas janelas
      this.winList.forEach(function (w) {
        var gx = w[0] * TS + 8, gy = w[1] * TS + 8;
        var gl = s.add.image(gx, gy, 'w_glowWarm').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5).setScale(0.7).setDepth(-3);
        s.add.image(gx, gy + 14, 'w_glowWarm').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.16).setScale(1.2, 0.5).setDepth(-3);
        if (!rm) s.tweens.add({ targets: gl, alpha: 0.32, duration: 1200 + rnd() * 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: rnd() * 1000 });
      });
      // vinheta leve
      this.add.image(0, 0, 'w_vig').setOrigin(0).setScrollFactor(0).setDisplaySize(N.W, N.H).setDepth(2900);
    }

    /* ---------- personagens ---------- */
    buildChars() {
      var p = N.state.pos, sx = 5 * TS + 8, sy = (this.rows[5] + 1) * TS + 10;
      if (p && isFinite(p.x) && isFinite(p.y) && p.x > 0 && p.y > 0 && p.x < MW * TS && p.y < MH * TS) {
        // não nascer dentro de algo
        if (!this.blocked(p.x, p.y)) { sx = p.x; sy = p.y; }
      }
      this.felipe = this.add.sprite(sx, sy, 'felipe').setOrigin(0.5, 1);
      this.vitto = this.add.sprite(sx - 18, sy, 'vittorya').setOrigin(0.5, 1);
      this.cat = this.add.sprite(sx - 34, sy, 'lininho').setOrigin(0.5, 1);
      this.dir = 'down';
      this.trail = [];
      for (var i = 40; i >= 1; i--) this.trail.push({ x: sx - i * 2, y: sy });
      this.trail.push({ x: sx, y: sy });
      this.vitto.dir = 'right'; this.cat.dir = 'right';
      this.catIdle = 0; this.purring = 0;
      this.anim(this.felipe, 'felipe', false, 'down');
      this.anim(this.vitto, 'vittorya', false, 'right');
      this.anim(this.cat, 'lininho', false, 'right');
      // sombrinhas
      this.shadows = [this.felipe, this.vitto, this.cat].map(function (c) {
        if (this.textures.exists('shadow')) return this.add.image(c.x, c.y - 1, 'shadow').setScale(c === this.cat ? 0.75 : 0.9, 1).setAlpha(0.8);
        return this.add.ellipse(c.x, c.y - 1, c === this.cat ? 10 : 12, 4, 0x050d22, 0.35);
      }, this);
      this.buildNameTags();
    }

    /* nomes em cima da cabeça (texto DOM nítido via N.MG.label) */
    buildNameTags() {
      var s = this; this.tags = [];
      if (!N.MG || !N.MG.label) return;
      [[this.felipe, 'Felipe', '#cfe6ff', 26], [this.vitto, 'Vittorya', '#9ff0ea', 26], [this.cat, 'Lininho', '#ffd6e2', 17]].forEach(function (d) {
        var t = N.MG.label(s, d[0].x, d[0].y - d[3], d[1], { size: 6, color: d[2], bg: 'rgba(5,13,34,.62)', origin: [0.5, 1], cls: 'ntag' });
        t.spr = d[0]; t.dy = d[3]; s.tags.push(t);
      });
      var show = function (v) { s.tags.forEach(function (t) { t.setVisible(v); }); };
      this.events.on('pause', function () { show(false); });
      this.events.on('sleep', function () { show(false); });
      this.events.on('resume', function () { show(true); });
      this.events.on('wake', function () { show(true); });
    }

    updateNameTags() {
      if (!this.tags || !this.tags.length) return;
      var v = this.cameras.main.worldView, z = this.cameras.main.zoom || 1;
      var u = this.ui(), hide = !!(u && (u.card || u.journal));
      var U = (N.MG.Layer && N.MG.Layer.u) || 1, placed = [];
      var order = this.tags.slice().sort(function (a, b) { return b.spr.y - a.spr.y; }); // quem está na frente fica embaixo
      for (var i = 0; i < order.length; i++) {
        var t = order[i];
        t.x = (t.spr.x - v.x) * z; t.y = (t.spr.y - t.dy - v.y) * z;
        if (t.hidden !== hide) { t.hidden = hide; t.setVisible(!hide); }
        if (hide) continue;
        var w = (t.el.offsetWidth || 30 * U) / U, h = (t.el.offsetHeight || 9 * U) / U;
        // empurra pra cima enquanto encostar num rótulo já posicionado
        for (var k = 0; k < 4; k++) {
          var hit = false;
          for (var j = 0; j < placed.length; j++) {
            var o = placed[j];
            if (Math.abs(o.x - t.x) < (o.w + w) / 2 + 1 && Math.abs(o.y - t.y) < (o.h + h) / 2) { t.y = o.y - (o.h + h) / 2 - 1; hit = true; }
          }
          if (!hit) break;
        }
        placed.push({ x: t.x, y: t.y, w: w, h: h });
      }
    }

    anim(spr, key, moving, dir) {
      var k = key + '-' + (moving ? 'walk' : 'idle') + '-' + dir;
      if (spr.anims.currentAnim && spr.anims.currentAnim.key === k && (spr.anims.isPlaying || !moving)) return;
      if (this.anims.exists(k)) spr.play(k, true);
    }

    /* ---------- loop ---------- */
    update(time, delta) {
      var dt = Math.min(delta, 50) / 1000, C = N.Controls || { x: 0, y: 0 };
      var act = !!C.action; if (C.action) C.action = false;
      var busy = this.busy();
      var f = this.felipe, moving = false;

      // céu
      var cam = this.cameras.main;
      this.sky.tilePositionX = cam.scrollX * 0.03 + (reduced() ? 0 : time * 0.0015);
      this.hillsBg.tilePositionX = cam.scrollX * 0.15;
      if (!reduced()) { this.sky2.tilePositionX = cam.scrollX * 0.02 - time * 0.003; this.sky2.tilePositionY = Math.sin(time / 4000) * 6; }

      if (!busy) {
        var vx = C.x || 0, vy = C.y || 0, m = Math.sqrt(vx * vx + vy * vy);
        if (m > 1) { vx /= m; vy /= m; m = 1; }
        if (m > 0.05) {
          var nx = f.x + vx * SPEED * dt, ny = f.y + vy * SPEED * dt;
          if (!this.blocked(nx, f.y)) f.x = nx;
          if (!this.blocked(f.x, ny)) f.y = ny;
          f.x = clamp(f.x, 8, MW * TS - 8); f.y = clamp(f.y, 8, MH * TS);
          this.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
          moving = true;
        }
      }
      // trilha
      var last = this.trail[this.trail.length - 1];
      if (Phaser.Math.Distance.Between(last.x, last.y, f.x, f.y) >= 2) {
        this.trail.push({ x: f.x, y: f.y });
        if (this.trail.length > 80) this.trail.shift();
        this.stepT -= delta;
        if (this.stepT <= 0) { sfx('step', { pitch: 0.9 + Math.random() * 0.2 }); this.stepT = 300; }
        this.moved = true;
      }
      this.anim(f, 'felipe', moving, this.dir);
      this.follow(this.vitto, 'vittorya', 9, dt);
      if (this.purring > 0) { this.purring -= delta; }
      else this.follow(this.cat, 'lininho', 18, dt);

      [f, this.vitto, this.cat].forEach(function (c, i) { c.setDepth(c.y); this.shadows[i].setPosition(c.x, c.y - 1).setDepth(c.y - 0.5); }, this);

      // posição salva
      if (this.moved) { this.storePos(); this.saveT += delta; if (this.saveT > 4000) { this.saveT = 0; this.moved = false; N.save(); } }

      this.updateNameTags();
      this.updateArrow();
      if (busy) { if (this.flow) this.hint(null); return; }

      // interação
      var near = null, best = 1e9;
      for (var i = 0; i < this.spots.length; i++) {
        var d = rectDist(f.x, f.y - 4, this.spots[i].area);
        if (d < 24 && d < best) { best = d; near = this.spots[i]; }
      }
      var catNear = !near && this.purring <= 0 && Phaser.Math.Distance.Between(f.x, f.y, this.cat.x, this.cat.y) < 22;
      var K = this.actKey();
      if (near) {
        var done = !!N.state.done[near.p.id];
        if (near.i === this.next) this.hint(K + ' · ' + near.p.name);
        else if (done) this.hint(K + ' · rever: ' + near.p.name);
        else this.hint('✦ siga a estrela que brilha');
        if (act) this.interact(near);
      } else if (catNear) {
        this.hint(K + ' · carinho no Lininho');
        if (act) this.pet();
      } else this.hint(null);
    }

    follow(spr, key, gap, dt) {
      var tr = this.trail, tgt = tr[Math.max(0, tr.length - 1 - gap)];
      var dx = tgt.x - spr.x, dy = tgt.y - spr.y, d = Math.sqrt(dx * dx + dy * dy);
      var moving = d > 0.6;
      if (moving) {
        var step = Math.min(d, (d > 30 ? 140 : SPEED * 1.15) * dt);
        spr.x += dx / d * step; spr.y += dy / d * step;
        spr.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      }
      if (key === 'lininho') {
        if (moving) { this.catIdle = 0; this.anim(spr, key, true, spr.dir); }
        else {
          this.catIdle += dt;
          if (this.catIdle > 7 && this.anims.exists('lininho-loaf')) { if (!spr.anims.currentAnim || spr.anims.currentAnim.key !== 'lininho-loaf') spr.play('lininho-loaf'); }
          else if (this.catIdle > 2.5 && this.anims.exists('lininho-sit')) { if (!spr.anims.currentAnim || spr.anims.currentAnim.key !== 'lininho-sit') spr.play('lininho-sit'); }
          else this.anim(spr, key, false, spr.dir);
        }
      } else this.anim(spr, key, moving, spr.dir);
    }

    storePos() { if (this.felipe) N.state.pos = { x: Math.round(this.felipe.x), y: Math.round(this.felipe.y) }; }

    updateArrow() {
      var a = this.arrow, sp = this.spots[this.next];
      if (!sp || this.flow) { a.setVisible(false); return; }
      var v = this.cameras.main.worldView, tx = sp.x, ty = sp.area.y + sp.area.h / 2;
      if (tx > v.x + 6 && tx < v.right - 6 && ty > v.y + 6 && ty < v.bottom - 6) { a.setVisible(false); return; }
      var cx = N.W / 2, cy = N.H / 2, sx = tx - v.x, sy = ty - v.y;
      var ang = Math.atan2(sy - cy, sx - cx);
      var m = 14, kx = Math.cos(ang), ky = Math.sin(ang);
      var t = Math.min(kx ? ((kx > 0 ? N.W - m : m) - cx) / kx : 1e9, ky ? ((ky > 0 ? N.H - m - 22 : m + 22) - cy) / ky : 1e9);
      var pulse = reduced() ? 0 : Math.sin(this.time.now / 220) * 2;
      a.setVisible(true).setPosition(cx + kx * (t - pulse), cy + ky * (t - pulse)).setRotation(ang);
    }

    /* ---------- ações ---------- */
    pet() {
      var c = this.cat, s = this;
      this.purring = 1700; this.catIdle = 0;
      N.state.petCount = (N.state.petCount || 0) + 1;
      if (this.anims.exists('lininho-purr')) c.play('lininho-purr');
      sfx('purr');
      var n = reduced() ? 1 : 3;
      for (var i = 0; i < n; i++) {
        var h = this.add.image(c.x + (i - 1) * 5, c.y - 14, 'heart').setDepth(2600).setScale(0.7);
        this.tweens.add({ targets: h, y: h.y - 18 - i * 4, alpha: 0, duration: 900, delay: i * 160, ease: 'Sine.easeOut', onComplete: function (tw, t) { t[0].destroy(); } });
      }
      if (N.state.petCount % 10 === 0) { var u = this.ui(); if (u && u.toast) u.toast(N.state.petCount + ' carinhos no Lininho ♥'); }
      this.time.delayedCall(1700, function () { if (!s.dead && s.anims.exists('lininho-sit')) c.play('lininho-sit'); });
      N.save();
    }

    interact(sp) {
      var p = sp.p, s = this;
      N.state.visited[p.id] = true;
      if (sp.i === this.next) { this.runPlace(sp); return; }
      if (N.state.done[p.id]) {
        this.flow = true; this.hint(null); sfx('open');
        this.showMemory(this.memOf(p)).then(function () {
          if (s.dead) return;
          if (p.final) { s.toEnding(); return; }
          s.flow = false;
        });
        return;
      }
      this.flow = true; this.hint(null);
      this.say([{ who: 'narrador', text: 'Esse cantinho ainda está dormindo... siga a estrela que brilha.' }]).then(function () { if (!s.dead) s.flow = false; });
    }

    memOf(p) {
      var m = Object.assign({}, p.memory || {});
      if (!m.id) m.id = p.id;
      if (!m.date && p.date) m.date = p.date;
      return m;
    }

    runPlace(sp) {
      var s = this, p = sp.p;
      this.flow = true; this.hint(null);
      sfx('open');
      this.say(p.intro || []).then(function () {
        if (s.dead) return null;
        if (p.minigame && s.scene.manager.keys[p.minigame]) return s.playMinigame(p);
        return null;
      }).then(function () {
        if (s.dead) return null;
        return s.showMemory(s.memOf(p));
      }).then(function () {
        if (s.dead) return null;
        return s.say(p.after || []);
      }).then(function () {
        if (s.dead) return null;
        N.state.done[p.id] = true;
        s.refreshPlaces();
        try { N.events.emit('place-done', p); } catch (e) { console.error(e); }
        s.storePos(); N.save();
        return s.lightStar(sp);
      }).then(function () {
        if (s.dead) return;
        if (p.final) { s.toEnding(); return; }
        s.flow = false;
      }).catch(function (e) { console.error(e); s.flow = false; });
    }

    playMinigame(p) {
      var s = this, key = p.minigame;
      return new Promise(function (resolve) {
        var handler = function (d) {
          if (d && d.id && d.id !== key) return;
          N.events.off('minigame-done', handler); s.mgHandler = null;
          if (s.dead) return;
          if (N.Controls) { N.Controls.action = false; if (N.Controls.reset) N.Controls.reset(); }
          s.scene.resume();
          music('vila');
          s.time.delayedCall(60, function () { resolve(d); });
        };
        s.mgHandler = handler;
        N.events.on('minigame-done', handler);
        s.hint(null);
        try { s.scene.launch(key, { place: p }); s.scene.bringToTop(key); if (s.scene.isActive('ui')) s.scene.bringToTop('ui'); s.scene.pause(); }
        catch (e) { console.error(e); handler({ id: key }); }
      });
    }

    lightStar(sp) {
      var s = this, ss = this.skyStars[sp.i], cam = this.cameras.main, rm = reduced();
      sfx('star');
      // estrela sobe do lugar
      var fly = this.add.image(sp.x, sp.topY - 10, 'memoryStar').setDepth(3000);
      this.tweens.add({ targets: fly, y: fly.y - 80, alpha: 0, scale: 0.4, duration: rm ? 300 : 1100, ease: 'Cubic.easeIn', onComplete: function () { fly.destroy(); } });
      for (var i = 0; i < (rm ? 0 : 8); i++) {
        var sk = this.add.image(sp.x, sp.topY - 10, 'sparkle').setDepth(3000);
        var a = i / 8 * Math.PI * 2;
        this.tweens.add({ targets: sk, x: sp.x + Math.cos(a) * 26, y: sp.topY - 10 + Math.sin(a) * 18, alpha: 0, duration: 700, ease: 'Quad.easeOut', onComplete: function (tw, t) { t[0].destroy(); } });
      }
      if (!ss) return Promise.resolve();
      var pop = function () {
        ss.star.setScale(0.1);
        s.tweens.add({ targets: ss.star, scale: 0.75, duration: rm ? 1 : 500, ease: 'Back.easeOut' });
        s.tweens.add({ targets: ss.glow, alpha: { from: 1, to: 0.6 }, scale: { from: 1.2, to: 0.5 }, duration: rm ? 1 : 900 });
      };
      if (rm) { pop(); return Promise.resolve(); }
      return new Promise(function (resolve) {
        cam.stopFollow();
        var tx = cam.midX, back = function () {
          cam.pan(s.felipe.x, s.felipe.y - 28, 900, 'Sine.easeInOut', true, function (c, prog) {
            if (prog >= 1) { cam.startFollow(s.felipe, true, 0.12, 0.12, 0, 28); resolve(); }
          });
        };
        cam.pan(tx, N.H / 2, 1000, 'Sine.easeInOut', true, function (c, prog) {
          if (prog < 1 || s.dead) return;
          s.time.delayedCall(250, function () { pop(); sfx('heart'); s.time.delayedCall(1300, function () { if (!s.dead) back(); else resolve(); }); });
        });
      });
    }

    toEnding() {
      var s = this;
      this.flow = true; this.hint(null);
      this.storePos(); N.save();
      var cam = this.cameras.main;
      cam.fadeOut(reduced() ? 200 : 1400, 8, 22, 52);
      cam.once('camerafadeoutcomplete', function () { s.scene.start('ending'); });
    }
  }

  N.WorldScene = WorldScene;
  N.scenes.push(WorldScene);
})();
