/* sprites.js (B) · todas as texturas do jogo, geradas por código (canvas). Nada de imagens externas.
 *
 * window.N.Sprites = { T, make(scene) }   — contrato idêntico a N.Stub.Sprites (core.js).
 *
 *  T            índices dos tiles: grass 0, grass2 1, flowers 2, path 3, water 4, bridge 5, wall 6, roof 7,
 *               tree 8, cypress 9, sand 10, stone 11, hill 12, fence 13, bush 14, window 15
 *  'tiles'      tira horizontal 256x16, frames 0..15 (16x16) — serve de tileset (addTilesetImage('tiles')).
 *               tree/cypress/bush/fence têm grama por baixo (opacos), dá pra usar numa camada só.
 *  'felipe', 'vittorya'  16x24, 'lininho' 16x16 — linhas: 0 down, 1 left, 2 right, 3 up; 4 frames cada
 *               (frame = linha*4 + passo). Anims: '<key>-walk-<dir>' (8fps, loop), '<key>-idle-<dir>'.
 *               'lininho' tem uma 5ª linha extra: 16 sentado, 17-18 ronronando (olhos fechados), 19 deitado.
 *               Anims 'lininho-sit' (frame 16), 'lininho-purr' (17,18 · 4fps · repeat 3), extra 'lininho-loaf'.
 *  Props:       house 48x48, school 64x56, stage 64x48, easel 24x32, museum 64x56, bench 32x16, lamp 8x32,
 *               mountainCabin 48x48, beachUmbrella 32x32, bridgeBig 48x32, lookout 48x40
 *               (fundo transparente, "chão" na última linha — use origin (0.5, 1)).
 *  Pequenos:    heart 11x11, sparkle 3x3, star 8x8, memoryStar 16x16, moon 24x24 (crescente com halo)
 *  'skyswirl'   256x128 céu em redemoinho, emenda perfeita na horizontal (TileSprite).
 *
 *  EXTRAS:      'cypressTall' 16x48  cipreste alto em chama (prop, origin 0.5,1)
 *               'glow'        32x32  brilho radial branco suave (use setTint / blendMode ADD)
 *               'shadow'      16x6   sombra elíptica sob personagens (alpha embutido)
 *               'heartBig'    15x13  coração maior p/ celebrações
 *               'sunflower'   12x20  girassol decorativo
 *               'firefly'     5x5    vagalume (brilho amarelo)
 *               Tiles extras (16x16, também numa tira 'tilesExtra' 96x16, frames 0..5 nesta ordem):
 *               'grass3'      grama escura com redemoinho (opaco)
 *               'flowers2'    grama clara com flores rosa/azul/branca (opaco)
 *               'starReflect' água com reflexo dourado de estrelas (opaco)
 *               'reeds'       juncos/taboas p/ beira d'água (transparente, sobrepor)
 *               'rock'        pedra com sombra (transparente, sobrepor)
 *               'lilypad'     vitórias-régias com florzinha (transparente, sobrepor à água)
 */
(function () {
  'use strict';
  var N = window.N = window.N || {};

  var T = { grass: 0, grass2: 1, flowers: 2, path: 3, water: 4, bridge: 5, wall: 6, roof: 7, tree: 8, cypress: 9, sand: 10, stone: 11, hill: 12, fence: 13, bush: 14, window: 15 };

  /* ---------------- paleta ---------------- */
  var C = {
    o: '#120c1e',                                       // contorno
    n0: '#050d22', n1: '#081634', n2: '#0f2552', n3: '#1d4a8c', n4: '#2f6db5', n5: '#6fa0d8', n6: '#bcd6f0',
    y0: '#b8741f', y1: '#e8a33a', y2: '#f4c430', y3: '#ffe27a', y4: '#fff4c9',
    g0: '#0b2a22', g1: '#123b34', g2: '#1d5244', g3: '#2e6b52', g4: '#4f8a5c', g5: '#7fb06a',
    q0: '#163c40', q1: '#1e4a4e', q2: '#275e5a', q3: '#346f62', q4: '#4d8768',
    b0: '#2a170c', b1: '#3b2414', b2: '#5a3820', b3: '#8a5a2b', b4: '#b07a3e', b5: '#d4a060',
    w0: '#26345e', w1: '#33456f', w2: '#4d5f86', w3: '#6a7ca3', w4: '#93a4c6',
    r0: '#18214a', r1: '#22305f', r2: '#2c3f7a', r3: '#3e5596',
    k0: '#4a3a52', k1: '#6e7895', k2: '#9aa3bd', k3: '#c8cfe0',
    sd0: '#b89a5c', sd1: '#d8c48a', sd2: '#eadcae',
    p0: '#c23b62', p1: '#ff6f91', p2: '#ffd3df',
    rd0: '#5a1530', rd1: '#8a2442', rd2: '#b8385a', rd3: '#e0667e',
    white: '#ffffff'
  };

  /* ---------------- raster helpers ---------------- */
  var rgbaCache = {};
  function rgba(c) {
    var v = rgbaCache[c]; if (v) return v;
    var h = c.charAt(0) === '#' ? c.slice(1) : c;
    v = [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16), h.length >= 8 ? parseInt(h.substr(6, 2), 16) : 255];
    rgbaCache[c] = v; return v;
  }
  function Grid(w, h, wrap) { this.w = w; this.h = h; this.d = new Array(w * h); this.wrap = !!wrap; }
  Grid.prototype.px = function (x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (this.wrap) { x = ((x % this.w) + this.w) % this.w; y = ((y % this.h) + this.h) % this.h; }
    else if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    this.d[y * this.w + x] = c; return this;
  };
  Grid.prototype.get = function (x, y) {
    if (this.wrap) { x = ((x % this.w) + this.w) % this.w; y = ((y % this.h) + this.h) % this.h; }
    else if (x < 0 || y < 0 || x >= this.w || y >= this.h) return undefined;
    return this.d[y * this.w + x];
  };
  Grid.prototype.rect = function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.px(x + i, y + j, c); return this; };
  Grid.prototype.hline = function (x, y, w, c) { return this.rect(x, y, w, 1, c); };
  Grid.prototype.vline = function (x, y, h, c) { return this.rect(x, y, 1, h, c); };
  Grid.prototype.fill = function (c) { for (var i = 0; i < this.d.length; i++) this.d[i] = c; return this; };
  // ellipse; c may be a function(x,y,nx,ny) -> color
  Grid.prototype.ell = function (cx, cy, rx, ry, c) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1) this.px(x, y, typeof c === 'function' ? c(x, y, nx, ny) : c);
    }
    return this;
  };
  Grid.prototype.rows = function (ox, oy, rows, pal) {
    for (var j = 0; j < rows.length; j++) { var r = rows[j]; for (var i = 0; i < r.length; i++) { var ch = r.charAt(i); if (ch === '.' || ch === ' ') continue; var col = pal[ch]; if (col) this.px(ox + i, oy + j, col); } }
    return this;
  };
  // add outline to empty pixels touching a pixel that isn't already the outline colour
  Grid.prototype.outline = function (oc, diag) {
    var w = this.w, h = this.h, d = this.d, add = [];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (d[y * w + x] !== undefined) continue;
      var hit = false;
      for (var k = 0; k < (diag ? 8 : 4) && !hit; k++) {
        var dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k];
        var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        var v = d[yy * w + xx]; if (v !== undefined && v !== oc && rgba(v)[3] > 200) hit = true;
      }
      if (hit) add.push(y * w + x);
    }
    for (var i = 0; i < add.length; i++) d[add[i]] = oc;
    return this;
  };
  Grid.prototype.blit = function (ctx, ox, oy, flip) {
    var img = ctx.createImageData(this.w, this.h), a = img.data;
    for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) {
      var c = this.d[y * this.w + (flip ? this.w - 1 - x : x)]; if (c === undefined) continue;
      var v = rgba(c), p = (y * this.w + x) * 4; a[p] = v[0]; a[p + 1] = v[1]; a[p + 2] = v[2]; a[p + 3] = v[3];
    }
    ctx.putImageData(img, ox, oy);
  };

  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; }
  // brush dab: short stroke of length len along (dx,dy) with slight curl
  function dab(g, x, y, len, ang, col, curl) {
    for (var i = 0; i < len; i++) { g.px(Math.round(x), Math.round(y), col); x += Math.cos(ang); y += Math.sin(ang); ang += curl || 0; }
  }
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  function canvasTex(tx, key, w, h) { if (tx.exists(key)) return null; return tx.createCanvas(key, w, h); }
  function single(tx, key, g) { var c = canvasTex(tx, key, g.w, g.h); if (!c) return; g.blit(c.getContext(), 0, 0); c.refresh(); }

  /* =====================================================================
   * TILES
   * ===================================================================== */
  function grassBase(g, seed, pal) {
    var r = rng(seed); pal = pal || [C.q1, C.q2, C.q0, C.q3, C.q4];
    g.fill(pal[0]);
    for (var i = 0; i < 22; i++) dab(g, r() * 16, r() * 16, 2 + Math.floor(r() * 3), -0.6 + r() * 0.5, pick(r, [pal[1], pal[1], pal[2], pal[3]]), 0.15);
    for (var k = 0; k < 4; k++) g.px(r() * 16, r() * 16, pal[4]);
  }
  var TILE_DRAW = [];
  TILE_DRAW[T.grass] = function (g) { grassBase(g, 11); };
  TILE_DRAW[T.grass2] = function (g) {
    grassBase(g, 29, [C.q2, C.q3, C.q1, C.q4, C.g5]);
    // little swirl
    for (var a = 0; a < 9; a++) { var rr = 1 + a * 0.45; g.px(8 + Math.cos(a * 0.8) * rr, 8 + Math.sin(a * 0.8) * rr, C.q4); }
  };
  TILE_DRAW[T.flowers] = function (g) {
    grassBase(g, 47);
    var f = [[3, 3, C.y2], [11, 2, C.y4], [7, 8, C.y2], [13, 11, C.n5], [2, 12, C.y4], [9, 13, C.y2]];
    f.forEach(function (p) {
      var x = p[0], y = p[1];
      g.px(x - 1, y, p[2]).px(x + 1, y, p[2]).px(x, y - 1, p[2]).px(x, y + 1, p[2]).px(x, y, p[2] === C.y2 ? C.b3 : C.y2);
      g.px(x, y + 2, C.g3);
    });
  };
  TILE_DRAW[T.path] = function (g) {
    var r = rng(83); g.fill(C.y1);
    for (var i = 0; i < 26; i++) dab(g, r() * 16, r() * 16, 2 + Math.floor(r() * 3), (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.5, pick(r, [C.y2, C.y2, C.y0, C.y3]), 0.1);
    for (var k = 0; k < 5; k++) { var x = r() * 16, y = r() * 16; g.px(x, y, C.b4).px(x + 1, y, C.b3); }
  };
  TILE_DRAW[T.water] = function (g) {
    g.fill(C.n3);
    for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) {
      var v = Math.sin((x / 16) * Math.PI * 2 + y * 0.9) + Math.sin(((x + y * 2) / 16) * Math.PI * 2) * 0.6;
      if (v > 1.1) g.px(x, y, C.n4); else if (v < -1.1) g.px(x, y, C.n2);
    }
    var r = rng(5);
    for (var i = 0; i < 5; i++) { var x0 = r() * 16, y0 = r() * 16; dab(g, x0, y0, 3, 0, C.n5, 0); }
    g.px(4, 4, C.n6).px(12, 11, C.n6).px(13, 11, C.n5);
  };
  TILE_DRAW[T.bridge] = function (g) {
    g.fill(C.b3);
    for (var y = 0; y < 16; y++) {
      if (y % 4 === 3) g.hline(0, y, 16, C.b1);
      else if (y % 4 === 0) g.hline(0, y, 16, C.b4);
    }
    var r = rng(9);
    for (var i = 0; i < 6; i++) dab(g, r() * 16, (Math.floor(r() * 4) * 4) + 1 + Math.floor(r() * 2), 3, 0, C.b2, 0);
    [2, 13].forEach(function (x) { for (var y = 1; y < 16; y += 4) g.px(x, y, C.b0); });
    g.vline(0, 0, 16, C.b2); g.vline(15, 0, 16, C.b1);
  };
  TILE_DRAW[T.wall] = function (g) {
    g.fill(C.w2);
    for (var y = 0; y < 16; y++) {
      if (y % 5 === 4) g.hline(0, y, 16, C.w1);
      else { var off = (Math.floor(y / 5) % 2) * 4; for (var x = off; x < 16; x += 8) g.px(x, y, C.w1); }
    }
    var r = rng(21);
    for (var i = 0; i < 8; i++) dab(g, r() * 16, r() * 16, 2, 0, pick(r, [C.w3, C.w3, C.w1]), 0);
  };
  TILE_DRAW[T.roof] = function (g) {
    g.fill(C.r2);
    for (var y = 0; y < 16; y++) {
      var row = Math.floor(y / 4), ry = y % 4, off = (row % 2) * 2;
      for (var x = 0; x < 16; x++) {
        var sx = (x + off) % 4;
        if (ry === 3) g.px(x, y, C.r0);
        else if (sx === 0) g.px(x, y, C.r1);
        else if (ry === 0) g.px(x, y, C.r3);
      }
    }
    g.px(5, 1, C.n5).px(13, 9, C.n5);
  };
  TILE_DRAW[T.tree] = function (g) {
    grassBase(g, 11);
    g.ell(8, 14.5, 6, 1.6, C.q0);
    g.rect(7, 10, 2, 5, C.b2).px(8, 10, C.b3).px(8, 12, C.b3);
    var cg = new Grid(16, 16);
    cg.ell(8, 6.5, 6.5, 5.8, function (x, y, nx, ny) { var l = nx * 0.7 + ny; return l < -0.6 ? C.g4 : l < 0.2 ? C.g3 : l < 0.8 ? C.g2 : C.g1; });
    var r = rng(77);
    for (var i = 0; i < 10; i++) { var a = r() * 6.28, rr = r() * 4.5; var x = 8 + Math.cos(a) * rr, y = 6.5 + Math.sin(a) * rr * 0.9; if (cg.get(Math.floor(x), Math.floor(y))) dab(cg, x, y, 2, a + 1.6, y < 6 ? C.g5 : C.g2, 0); }
    cg.px(5, 3, C.g5).px(6, 3, C.g5);
    cg.outline(C.g0);
    for (var k = 0; k < 256; k++) if (cg.d[k]) g.d[k] = cg.d[k];
  };
  TILE_DRAW[T.cypress] = function (g) {
    grassBase(g, 11);
    g.ell(8, 15, 4, 1.2, C.q0);
    var cg = new Grid(16, 16);
    for (var y = 0; y < 16; y++) {
      var t = y / 15, hw = y < 1 ? 0.5 : Math.min(4.2, 0.8 + t * 5.2);
      if (y > 13) hw = 3.6;
      for (var x = 0; x < 16; x++) {
        var dx = x + 0.5 - 8 + Math.sin(y * 0.9) * 0.6;
        if (Math.abs(dx) <= hw) cg.px(x, y, dx < -hw * 0.3 ? C.g2 : dx > hw * 0.4 ? C.g0 : C.g1);
      }
    }
    for (var s = 0; s < 6; s++) { var yy = 3 + s * 2; cg.px(7 + (s % 2), yy, C.g3); cg.px(8 - (s % 2), yy + 1, C.g2); }
    cg.outline(C.o);
    for (var k = 0; k < 256; k++) if (cg.d[k]) g.d[k] = cg.d[k];
  };
  TILE_DRAW[T.sand] = function (g) {
    var r = rng(61); g.fill(C.sd1);
    for (var i = 0; i < 18; i++) dab(g, r() * 16, r() * 16, 2 + Math.floor(r() * 2), (r() - 0.5) * 0.4, pick(r, [C.sd2, C.sd0, C.sd2]), 0);
    g.px(3, 12, C.b4).px(12, 4, C.y4);
  };
  TILE_DRAW[T.stone] = function (g) {
    g.fill(C.k0);
    var stones = [[0, 0, 7, 5], [8, 0, 8, 4], [0, 6, 5, 5], [6, 5, 6, 6], [13, 5, 3, 5], [0, 12, 8, 4], [9, 12, 7, 4], [13, 11, 3, 1]];
    stones.forEach(function (s, i) {
      g.rect(s[0], s[1], s[2] - 1, s[3] - 1, i % 2 ? C.k1 : C.k2 === 0 ? C.k1 : C.k1);
      g.hline(s[0], s[1], s[2] - 1, C.k2);
      g.px(s[0] + 1, s[1] + 1, C.k3);
    });
  };
  TILE_DRAW[T.hill] = function (g) {
    var r = rng(91); g.fill(C.q0);
    for (var i = 0; i < 18; i++) dab(g, r() * 16, r() * 16, 4, Math.PI * (0.05 + r() * 0.1), pick(r, [C.q1, C.q1, C.g1, C.q2]), -0.12);
  };
  TILE_DRAW[T.fence] = function (g) {
    grassBase(g, 11);
    var fg = new Grid(16, 16);
    fg.rect(0, 5, 16, 2, C.b4).hline(0, 5, 16, C.b5);
    fg.rect(0, 10, 16, 2, C.b3).hline(0, 10, 16, C.b4);
    [2, 10].forEach(function (x) { fg.rect(x, 2, 3, 13, C.b3).vline(x, 2, 13, C.b4).px(x + 1, 2, C.b5); fg.vline(x + 2, 3, 12, C.b2); });
    fg.outline(C.b0);
    for (var k = 0; k < 256; k++) if (fg.d[k]) g.d[k] = fg.d[k];
  };
  TILE_DRAW[T.bush] = function (g) {
    grassBase(g, 11);
    g.ell(8, 13.5, 7, 2, C.q0);
    var bg = new Grid(16, 16);
    var sh = function (x, y, nx, ny) { var l = nx * 0.6 + ny; return l < -0.5 ? C.g4 : l < 0.3 ? C.g3 : C.g2; };
    bg.ell(5, 9.5, 4.2, 3.8, sh).ell(11, 9.5, 4.2, 3.8, sh).ell(8, 6.8, 4.5, 3.8, sh);
    bg.px(6, 5, C.g5).px(7, 4, C.g5).px(3, 8, C.g5);
    bg.px(10, 8, C.p1).px(4, 11, C.y4).px(12, 11, C.p1);
    bg.outline(C.g0);
    for (var k = 0; k < 256; k++) if (bg.d[k]) g.d[k] = bg.d[k];
  };
  TILE_DRAW[T.window] = function (g) {
    TILE_DRAW[T.wall](g);
    g.rect(3, 2, 10, 12, C.o);
    g.rect(4, 3, 8, 10, C.y1);
    g.rect(5, 4, 6, 8, C.y2);
    g.rect(6, 5, 4, 5, C.y3);
    g.px(7, 6, C.y4).px(8, 6, C.y4);
    g.vline(8, 3, 10, C.b2); g.hline(4, 7, 8, C.b2);
    g.hline(2, 14, 12, C.b3); g.hline(2, 13, 12, C.b4);
    g.px(4, 12, C.p1).px(6, 12, C.y4).px(10, 12, C.p1).px(11, 12, C.g4).px(5, 12, C.g4);
  };

  /* ---------------- extra tiles (opcionais) ---------------- */
  var EXTRA_TILES = ['grass3', 'flowers2', 'starReflect', 'reeds', 'rock', 'lilypad'];
  var EXTRA_DRAW = {
    grass3: function (g) {
      // darker meadow with swirling strokes and clover dots
      grassBase(g, 131, [C.q0, C.q1, C.g1, C.q2, C.q3]);
      for (var a = 0; a < 12; a++) { var rr = 0.8 + a * 0.42; g.px(4 + Math.cos(a * 0.75) * rr, 5 + Math.sin(a * 0.75) * rr, a < 6 ? C.q3 : C.q2); }
      g.px(12, 11, C.q4).px(13, 11, C.q4).px(12, 12, C.q4).px(11, 3, C.g4).px(2, 13, C.q3).px(3, 13, C.q3);
    },
    flowers2: function (g) {
      grassBase(g, 211, [C.q2, C.q3, C.q1, C.q4, C.g5]);
      [[3, 4, C.p1, C.y3], [11, 3, C.n5, C.y4], [7, 10, C.p2, C.p0], [13, 12, C.y4, C.y2], [2, 13, C.n5, C.y4], [9, 6, C.y4, C.y2]].forEach(function (p) {
        var x = p[0], y = p[1];
        g.px(x, y + 1, C.g3).px(x, y + 2, C.g3);
        g.px(x - 1, y, p[2]).px(x + 1, y, p[2]).px(x, y - 1, p[2]).px(x, y, p[3]);
      });
      g.px(5, 7, C.g4).px(6, 7, C.g4).px(14, 7, C.g4);
    },
    starReflect: function (g) {
      // water with golden star reflections (combine with 'water')
      TILE_DRAW[T.water](g);
      [[5, 6], [12, 12]].forEach(function (p, i) {
        var x = p[0], y = p[1];
        g.hline(x - 2, y, 5, C.y1).hline(x - 1, y, 3, C.y2).px(x, y, C.y4);
        g.hline(x - 1, y + 2, 3, i ? C.y1 : C.y0).px(x, y + 2, C.y2).px(x, y + 4, C.y1);
        g.px(x - 3, y - 1, C.n5).px(x + 3, y + 1, C.n5);
      });
    },
    reeds: function (g) {
      // transparent: reeds/cattails for the water edge
      [[3, 5, 0], [6, 2, 1], [9, 4, 0], [12, 6, 1], [14, 8, 0]].forEach(function (p) {
        var x = p[0], top = p[1];
        for (var y = top; y < 16; y++) g.px(x + (y < top + 3 && p[2] ? 1 : 0), y, y > 12 ? C.g1 : C.g3);
        g.px(x + p[2], top - 1, C.b2).px(x + p[2], top, C.b2).px(x + p[2], top + 1, C.b3);
      });
      g.px(4, 10, C.g4).px(5, 9, C.g4).px(10, 12, C.g4).px(11, 11, C.g4).px(1, 13, C.g3).px(2, 12, C.g3);
      g.outline(C.g0);
    },
    rock: function (g) {
      g.ell(8, 13.5, 6.5, 2, '#05081a55');
      g.ell(8, 10, 6, 4.5, function (x, y, nx, ny) { var l = nx * 0.6 + ny * 0.8; return l < -0.6 ? C.k3 : l < 0.1 ? C.k2 : l < 0.6 ? C.k1 : C.k0; });
      g.ell(12.5, 12, 2.5, 2, function (x, y, nx, ny) { return ny < -0.3 ? C.k2 : C.k1; });
      g.px(5, 7, '#ffffff').px(6, 9, C.k1).px(7, 10, C.k1).px(8, 10, C.k1).px(4, 11, C.g3).px(5, 12, C.g4).px(10, 13, C.g3);
      g.outline(C.o);
    },
    lilypad: function (g) {
      // transparent: lily pads + pink flower (overlay on water)
      var pad = function (cx, cy, rx, ry) {
        g.ell(cx, cy, rx, ry, function (x, y, nx, ny) { return nx + ny < -0.5 ? C.g4 : nx + ny > 0.7 ? C.g2 : C.g3; });
        g.px(Math.round(cx), Math.round(cy), C.g1).px(Math.round(cx) + 1, Math.round(cy) - 1, C.g1);
        g.px(Math.round(cx) + 2, Math.round(cy) - 1, undefined);
      };
      pad(6, 9, 4.5, 3); pad(11.5, 4, 2.6, 2);
      g.d[(8) * 16 + 7] = undefined; g.d[(7) * 16 + 8] = undefined;
      g.px(5, 7, C.p1).px(7, 7, C.p1).px(6, 6, C.p2).px(6, 7, C.y3).px(5, 8, C.p0).px(7, 8, C.p0);
      g.outline(C.g0);
    }
  };
  function makeExtraTiles(tx) {
    var strip = canvasTex(tx, 'tilesExtra', 16 * EXTRA_TILES.length, 16), sctx = strip && strip.getContext();
    EXTRA_TILES.forEach(function (k, i) {
      var g = new Grid(16, 16, k === 'grass3' || k === 'flowers2' || k === 'starReflect');
      EXTRA_DRAW[k](g); g.wrap = false;
      if (strip) { g.blit(sctx, i * 16, 0); strip.add(i, 0, i * 16, 0, 16, 16); }
      if (!tx.exists(k)) single(tx, k, g);
    });
    if (strip) strip.refresh();
  }

  function makeTiles(tx) {
    var c = canvasTex(tx, 'tiles', 16 * 16, 16); if (!c) return;
    var ctx = c.getContext();
    for (var i = 0; i < 16; i++) {
      var g = new Grid(16, 16, true); TILE_DRAW[i](g); g.wrap = false; g.blit(ctx, i * 16, 0);
      c.add(i, 0, i * 16, 0, 16, 16);
    }
    c.refresh();
  }

  /* =====================================================================
   * CHARACTERS 16x24
   * ===================================================================== */
  var SKIN = { s: '#f2c9a0', S: '#d39a78', e: C.o, c: '#ff8fa3', m: '#a8484e', o: C.o, w: '#ffffff' };
  function mix(a, b) { var r = {}, k; for (k in a) r[k] = a[k]; for (k in b) r[k] = b[k]; return r; }

  var FEL = {
    pal: mix(SKIN, { h: '#1a1626', H: '#45406a', t: '#d8dbe2', T: '#a3a8b8', u: '#f2f3f7', p: '#2c3f6e', P: '#1f2b4d', b: '#3a2a26', B: '#5a463e' }),
    head: {
      down: [
        '....oooooooo....',
        '...ohhhhhhhho...',
        '..ohhhHHhhhhho..',
        '..ohhHhhhhhhho..',
        '..ohhhhhhhhhho..',
        '..ohhhshhshhho..',
        '..ohssssssssho..',
        '..ohsessssesho..',
        '..ohsessssesho..',
        '..ohcssmmsscho..',
        '...oSssssssSo...',
        '....oooSSooo....'
      ],
      side: [
        '....ooooooo.....',
        '...ohhhhhhhoo...',
        '..ohhhHHhhhhho..',
        '..ohhHhhhhhhho..',
        '..ohhhhhhhhhho..',
        '..ohhhhhhhshho..',
        '..ohhhhhssssso..',
        '..ohhhhsssseso..',
        '..ohhhSsssseso..',
        '..ohhhhssscsso..',
        '...ohhhSsssso...',
        '....oooSSooo....'
      ],
      up: [
        '....oooooooo....',
        '...ohhhhhhhho...',
        '..ohhhHHhhhhho..',
        '..ohhHhhhhhhho..',
        '..ohhhhhhhhhho..',
        '..ohhhhhhhhhho..',
        '..ohhhhhhhhhho..',
        '..ohhhhHhhhhho..',
        '..ohhhhhhhhhho..',
        '..oShhhhhhhhSo..',
        '...ohhhhhhhho...',
        '....oooSSooo....'
      ]
    },
    torso: {
      down: [
        '...otttSSttto...',
        '..otttuttttto...',
        '..otTttttttTto..',
        '..otTttttttTto..',
        '..osTttttttTso..',
        '..oooTTTTTTooo..',
        '...oppppppppo...'
      ],
      side: [
        '....otttttto....',
        '...ottuttttto...',
        '...otttTTttto...',
        '...otttTTttto...',
        '...otttsSttto...',
        '....oTTTTTTo....',
        '....oppppppo....'
      ],
      up: [
        '...otttttttto...',
        '..otttttttttto..',
        '..otTttttttTto..',
        '..otTttttttTto..',
        '..osTttttttTso..',
        '..oooTTTTTTooo..',
        '...oppppppppo...'
      ]
    },
    legs: { front: [[4, 3], [9, 3]], side: { x: 6, w: 3 }, fill: 'p', fill2: 'P', shoe: 'b', shoeRows: 1 }
  };

  var VIT = {
    pal: mix(SKIN, { h: '#2a1820', H: '#38d3cb', q: '#1d8f98', t: '#7a4a2e', T: '#55321e', u: '#a5703f', b: '#3b2316', B: '#5a3a24', p: '#f2c9a0', P: '#d39a78', f: '#ff8fb0', F: '#fff4c9' }),
    head: {
      down: [
        '....oooooooo....',
        '...ohhHhhhHho...',
        '..ohhHhhhhHhho..',
        '..ohHhhhhhhHho..',
        '.ohhhhhhhhhhhfo.',
        '.ohhhhhsshhhhFfo',
        '.ohHhssssssshHho',
        '.ohHeesssseeHho.',
        '.ohHsessssesHho.',
        '.ohHcssmmsscHho.',
        '.ohqSssssssSqho.',
        '.ohqoooSSoooqho.',
        '.ohq........qho.',
        '.ohH........Hho.',
        '.oqh........hqo.',
        '..oo........oo..'
      ],
      side: [
        '....ooooooo.....',
        '...ohhHhhhhoo...',
        '..ohhHhhhhhhho..',
        '..ohHhhhhhHhho..',
        '.ohhhhhhhhhhho..',
        '.ohfhhhhhhshho..',
        '.ofFfhhhssssso..',
        '.ohfhhhssseeso..',
        '.ohHhhhsssseso..',
        '.oqHhhhssscsso..',
        '.oqHhhhSsssso...',
        '.oqHhhoSSoo.....',
        '.oqHho..........',
        '.oqHho..........',
        '..oqo...........',
        '...o............'
      ],
      up: [
        '....oooooooo....',
        '...ohhHhhhHho...',
        '..ohhHhhhhHhho..',
        '..ohHhhhhhhHho..',
        '.ohhhhhhhhhhhfo.',
        '.ohHhhhhhhhhFfo.',
        '.ohHhhhHhhhhHfo.',
        '.ohHhhhHhhhhHho.',
        '.ohhhhhhHhhhhho.',
        '.ohqhhhhHhhhqho.',
        '.ohqhhhhhhhhqho.',
        '.ohHhhhhhhhhHho.',
        '.ohHhqhhhhqhHho.',
        '.oqhhqhhhhqhhqo.',
        '..oqhhHhhhhhqo..',
        '...oooooooooo...'
      ]
    },
    torso: {
      down: [
        '...otttSSttto...',
        '..ottuttttutto..',
        '..otTttttttTto..',
        '..otTTTTTTTTto..',
        '..osttuttuttso..',
        '..oTtttttttttTo.',
        '..oTTTTTTTTTTo..'
      ],
      side: [
        '....otttttto....',
        '...ottuttttto...',
        '...otttTTttto...',
        '...oTTTTTTTTo...',
        '...otttsSttto...',
        '...oTtttttttTo..',
        '...oTTTTTTTTo...'
      ],
      up: [
        '...otttttttto...',
        '..otttttttttto..',
        '..otTttttttTto..',
        '..otTTTTTTTTto..',
        '..osttttttttso..',
        '..oTtttttttttTo.',
        '..oTTTTTTTTTTo..'
      ]
    },
    legs: { front: [[5, 2], [9, 2]], side: { x: 6, w: 3 }, fill: 'p', fill2: 'P', shoe: 'b', shoeRows: 2 }
  };

  function frontLegs(g, ch, top, liftL, liftR) {
    var L = ch.legs, pal = ch.pal;
    [[L.front[0], liftL], [L.front[1], liftR]].forEach(function (lg) {
      var x0 = lg[0][0], w = lg[0][1], bottom = 22 - lg[1];
      for (var y = top; y <= bottom; y++) {
        var col = y > bottom - L.shoeRows ? pal[L.shoe] : pal[L.fill];
        for (var x = x0; x < x0 + w; x++) g.px(x, y, (x === x0 + w - 1 && col === pal[L.fill]) ? pal[L.fill2] : col);
      }
      if (lg[1]) g.px(x0, bottom, pal.B || pal[L.shoe]);
    });
  }
  function sideLeg(g, ch, xTop, xBot, top, dark) {
    var L = ch.legs, pal = ch.pal, w = L.side.w, bottom = 22;
    for (var y = top; y <= bottom; y++) {
      var t = (y - top) / Math.max(1, bottom - top), x0 = Math.round(xTop + (xBot - xTop) * t);
      var shoe = y > bottom - L.shoeRows;
      var col = shoe ? (dark ? pal[L.shoe] : pal.B || pal[L.shoe]) : (dark ? pal[L.fill2] : pal[L.fill]);
      for (var x = x0; x < x0 + w + (y === bottom ? 1 : 0); x++) g.px(x, y, col);
    }
  }
  function charFrame(ch, dir, f) {
    var g = new Grid(16, 24), bob = (f === 1 || f === 3) ? 1 : 0, view = dir === 'down' ? 'down' : dir === 'up' ? 'up' : 'side';
    var top = 19 + bob;
    if (view === 'side') {
      var x = ch.legs.side.x;
      if (f === 0 || f === 2) sideLeg(g, ch, x, x, top, false);
      else { var a = f === 1; sideLeg(g, ch, x, x - 2, top, a); sideLeg(g, ch, x + 1, x + 2, top, !a); if (a) sideLeg(g, ch, x + 1, x + 2, top, false); else sideLeg(g, ch, x, x - 2, top, false); }
    } else frontLegs(g, ch, top, f === 1 ? 1 : 0, f === 3 ? 1 : 0);
    g.rows(0, 12 + bob, ch.torso[view], ch.pal);
    g.rows(0, bob, ch.head[view], ch.pal);
    g.outline(C.o);
    return g;
  }
  var DIRS = ['down', 'left', 'right', 'up'];
  function makeChar(scene, key, ch) {
    var tx = scene.textures, c = canvasTex(tx, key, 64, 96);
    if (c) {
      var ctx = c.getContext();
      DIRS.forEach(function (d, r) {
        for (var f = 0; f < 4; f++) { charFrame(ch, d, f).blit(ctx, f * 16, r * 24, d === 'left'); c.add(r * 4 + f, 0, f * 16, r * 24, 16, 24); }
      });
      c.refresh();
    }
    walkAnims(scene, key);
  }
  function walkAnims(scene, key) {
    DIRS.forEach(function (d, r) {
      var wk = key + '-walk-' + d, ik = key + '-idle-' + d;
      if (!scene.anims.exists(wk)) scene.anims.create({ key: wk, frames: [0, 1, 2, 3].map(function (i) { return { key: key, frame: r * 4 + i }; }), frameRate: 8, repeat: -1 });
      if (!scene.anims.exists(ik)) scene.anims.create({ key: ik, frames: [{ key: key, frame: r * 4 }], frameRate: 1 });
    });
  }

  /* =====================================================================
   * LININHO 16x16 — gato cinza
   * ===================================================================== */
  var CAT = { g: '#8a8f99', l: '#b4bac6', d: '#62677a', D: '#4a4e5e', w: '#eef0f4', p: '#f2a0b4', n: '#e87a96', e: '#1a1e2e', c: '#f5a3b8' };
  function catShade(x, y, nx, ny) { var v = nx * 0.6 + ny * 0.8; return v < -0.55 ? CAT.l : v > 0.55 ? CAT.d : CAT.g; }
  function catFront(g, f, mode) {
    var bob = (f === 1 || f === 3) ? 1 : 0;
    if (mode === 'loaf') bob = 2;
    // tail curling on the right
    var tail = mode === 'sit' || mode === 'purr' ? [[11, 14], [12, 14], [13, 13], [13, 12], [14, 11]] : [[12, 12], [13, 11], [13, 10], [14, 9], [14, 8]];
    tail.forEach(function (p, i) { g.px(p[0], p[1], i === tail.length - 1 ? CAT.D : CAT.d); });
    // body
    g.ell(7.5, 11.5 + bob * 0.5, mode === 'loaf' ? 5.5 : 4.2, mode === 'loaf' ? 2.8 : 3.5, catShade);
    g.ell(7.5, 11.5 + bob * 0.5, 1.8, 2.4, function (x, y) { return y > 10 + bob ? CAT.w : CAT.l; });
    // paws
    var lpy = 14 - (f === 1 ? 1 : 0), rpy = 14 - (f === 3 ? 1 : 0);
    if (mode === 'loaf') { lpy = rpy = 14; }
    g.rect(5, lpy, 2, 1, CAT.w); g.rect(9, rpy, 2, 1, CAT.w);
    // head
    var hy = 6 + bob, tilt = mode === 'purr2' ? 1 : 0;
    g.ell(7.5 + tilt * 0, hy, 5, 3.8, catShade);
    // ears
    [[3, 0], [12, 1]].forEach(function (e, i) {
      var x = e[0], s = i ? -1 : 1, y0 = hy - 5;
      g.px(x, y0 + 1, CAT.g).px(x, y0 + 2, CAT.g).px(x + s, y0 + 2, CAT.p).px(x, y0 + 3, CAT.g).px(x + s, y0 + 3, CAT.g).px(x + 2 * s, y0 + 3, CAT.g);
    });
    // tabby stripes
    g.px(7, hy - 3, CAT.d).px(8, hy - 3, CAT.d).px(5, hy - 3, CAT.d).px(10, hy - 3, CAT.d).px(7, hy - 2, CAT.d).px(8, hy - 2, CAT.d);
    // eyes
    if (mode === 'purr' || mode === 'purr2' || mode === 'loaf') {
      g.px(4, hy + 1, CAT.e).px(5, hy, CAT.e).px(6, hy + 1, CAT.e);
      g.px(9, hy + 1, CAT.e).px(10, hy, CAT.e).px(11, hy + 1, CAT.e);
    } else {
      g.rect(5, hy, 2, 2, CAT.e).px(5, hy, CAT.w);
      g.rect(9, hy, 2, 2, CAT.e).px(9, hy, CAT.w);
    }
    // muzzle, nose, cheeks
    g.rect(6, hy + 2, 4, 2, CAT.w);
    g.px(7, hy + 2, CAT.n).px(8, hy + 2, CAT.n);
    g.px(7, hy + 3, CAT.d).px(8, hy + 3, CAT.d);
    g.px(4, hy + 2, CAT.c).px(11, hy + 2, CAT.c);
    // whiskers
    g.px(2, hy + 2, CAT.l).px(13, hy + 2, CAT.l);
    g.outline(C.o);
    if (mode === 'purr' || mode === 'purr2') g.px(mode === 'purr' ? 14 : 13, mode === 'purr' ? 1 : 0, C.p1).px(mode === 'purr' ? 13 : 14, mode === 'purr' ? 2 : 1, C.p2);
  }
  function catSide(g, f) {
    // facing right
    var step = [0, 1, 0, -1][f], hb = (f === 1 || f === 3) ? 1 : 0;
    // tail
    var tsw = [0, 1, 0, -1][f];
    [[2, 10], [1, 9], [1, 8], [1, 7], [2 + (tsw > 0 ? 1 : 0), 6], [2 + (tsw > 0 ? 1 : 0), 5]].forEach(function (p, i) { g.px(p[0], p[1], i > 3 ? CAT.D : CAT.d); });
    // far legs (dark)
    g.rect(4 - step, 12, 1, 3, CAT.D).rect(9 + step, 12, 1, 3, CAT.D);
    // body
    g.ell(6.8, 10.3, 5.2, 2.8, catShade);
    g.hline(4, 12, 6, CAT.w);
    g.px(5, 8, CAT.d).px(7, 8, CAT.d).px(9, 8, CAT.d).px(6, 8, CAT.d);
    // near legs
    g.rect(3 + step, 12, 2, 3, CAT.g).px(3 + step, 14, CAT.w).px(4 + step, 14, CAT.w);
    g.rect(9 - step, 12, 2, 3, CAT.g).px(9 - step, 14, CAT.w).px(10 - step, 14, CAT.w);
    // head
    var hy = 6.5 + hb * 0.5;
    g.ell(11.2, hy, 3.6, 3.2, catShade);
    var ty = Math.floor(hy - 3.2);
    g.px(9, ty - 1, CAT.g).px(9, ty, CAT.g).px(10, ty, CAT.g);
    g.px(13, ty - 1, CAT.g).px(12, ty, CAT.g).px(13, ty, CAT.p);
    var ey = Math.floor(hy) - 1;
    g.px(12, ey, CAT.w).px(13, ey, CAT.e).px(12, ey + 1, CAT.e).px(13, ey + 1, CAT.e);
    g.px(14, ey + 2, CAT.n).px(13, ey + 2, CAT.w).px(13, ey + 3, CAT.w).px(12, ey + 3, CAT.w).px(11, ey + 2, CAT.c);
    g.px(10, ty + 1, CAT.d).px(11, ty + 1, CAT.d);
    g.outline(C.o);
  }
  function catBack(g, f) {
    var bob = (f === 1 || f === 3) ? 1 : 0, tsw = [0, 1, 0, -1][f];
    // body
    g.ell(7, 11.5, 4.2, 3.5, function (x, y, nx, ny) { return ny < -0.5 ? CAT.l : nx > 0.45 ? CAT.d : CAT.g; });
    g.px(6, 10, CAT.d).px(7, 10, CAT.d).px(8, 10, CAT.d).px(5, 12, CAT.d).px(10, 12, CAT.d).px(6, 12, CAT.d).px(9, 12, CAT.d);
    // hind paws
    g.rect(4, 14 - (f === 1 ? 1 : 0), 2, 1, CAT.w).rect(9, 14 - (f === 3 ? 1 : 0), 2, 1, CAT.w);
    // head (back)
    var hy = 6 + bob;
    g.ell(7, hy, 4.6, 3.8, function (x, y, nx, ny) { return ny < -0.45 ? CAT.l : ny > 0.55 ? CAT.d : nx > 0.6 ? CAT.d : CAT.g; });
    [[3, 0], [11, 1]].forEach(function (e, i) {
      var x = e[0], s = i ? -1 : 1, y0 = hy - 6;
      g.px(x, y0 + 1, CAT.g).px(x, y0 + 2, CAT.g).px(x + s, y0 + 2, CAT.g).px(x, y0 + 4, CAT.g).px(x + s, y0 + 4, CAT.g).px(x + 2 * s, y0 + 4, CAT.g).px(x, y0 + 3, CAT.g).px(x + s, y0 + 3, CAT.g).px(x + 2 * s, y0 + 3, CAT.g);
    });
    // tabby stripes on the back of the head
    g.px(7, hy - 3, CAT.d).px(8, hy - 3, CAT.d).px(7, hy - 1, CAT.d).px(8, hy - 1, CAT.d).px(5, hy - 2, CAT.d).px(10, hy - 2, CAT.d).px(7, hy + 1, CAT.d).px(8, hy + 1, CAT.d);
    // raised tail beside the head, swaying; light fur so it reads against the body
    var sw = tsw > 0 ? 1 : 0;
    var tail = [[11, 13], [12, 12], [13, 11], [13, 10], [13, 9], [13, 8], [13 + sw, 7], [13 + sw, 6], [13 + sw, 5], [13, 4], [12, 3]];
    tail.forEach(function (p, i) { g.px(p[0], p[1], i > 7 ? CAT.D : i < 2 ? CAT.g : CAT.l); });
    g.outline(C.o);
  }
  function makeCat(scene) {
    var key = 'lininho', tx = scene.textures, c = canvasTex(tx, key, 64, 80);
    if (c) {
      var ctx = c.getContext();
      DIRS.forEach(function (d, r) {
        for (var f = 0; f < 4; f++) {
          var g = new Grid(16, 16);
          if (d === 'down') catFront(g, f, 'walk'); else if (d === 'up') catBack(g, f); else catSide(g, f);
          g.blit(ctx, f * 16, r * 16, d === 'left'); c.add(r * 4 + f, 0, f * 16, r * 16, 16, 16);
        }
      });
      ['sit', 'purr', 'purr2', 'loaf'].forEach(function (m, i) {
        var g = new Grid(16, 16); catFront(g, 0, m); g.blit(ctx, i * 16, 64); c.add(16 + i, 0, i * 16, 64, 16, 16);
      });
      c.refresh();
    }
    walkAnims(scene, key);
    var A = scene.anims;
    if (!A.exists('lininho-sit')) A.create({ key: 'lininho-sit', frames: [{ key: key, frame: 16 }], frameRate: 1 });
    if (!A.exists('lininho-purr')) A.create({ key: 'lininho-purr', frames: [{ key: key, frame: 17 }, { key: key, frame: 18 }], frameRate: 4, repeat: 3 });
    if (!A.exists('lininho-loaf')) A.create({ key: 'lininho-loaf', frames: [{ key: key, frame: 19 }], frameRate: 1 });
  }

  /* =====================================================================
   * PROPS
   * ===================================================================== */
  function shadeV(top, mid, bot) { return function (x, y, nx, ny) { return ny < -0.4 ? top : ny > 0.45 ? bot : mid; }; }
  // lit window: x,y,w,h (frame included)
  function litWindow(g, x, y, w, h, opts) {
    opts = opts || {};
    g.rect(x, y, w, h, C.o);
    g.rect(x + 1, y + 1, w - 2, h - 2, C.y1);
    g.rect(x + 2, y + 2, w - 4, h - 4, C.y2);
    if (w > 5 && h > 5) g.rect(x + 2, y + 2, Math.max(1, w - 5), Math.max(1, h - 5), C.y3);
    g.px(x + 2, y + 2, C.y4);
    if (opts.cross !== false && w >= 6) { g.vline(x + (w >> 1), y + 1, h - 2, C.b2); if (h >= 6) g.hline(x + 1, y + (h >> 1), w - 2, C.b2); }
    if (opts.sill) { g.hline(x - 1, y + h, w + 2, C.b3); if (opts.flowers) for (var i = 0; i < w; i += 2) g.px(x + i, y + h - 1, i % 4 ? C.p1 : C.y4); }
  }
  function brickWall(g, x, y, w, h, base, line, hi, seed) {
    var r = rng(seed || 3);
    g.rect(x, y, w, h, base);
    for (var j = 0; j < h; j++) {
      if (j % 4 === 3) { for (var i = 0; i < w; i++) if (r() < 0.75) g.px(x + i, y + j, line); }
      else { var off = (Math.floor(j / 4) % 2) * 3; for (var i2 = off; i2 < w; i2 += 6) if (j % 4 === 1) g.px(x + i2, y + j, line); }
    }
    for (var k = 0; k < w * h / 30; k++) dab(g, x + r() * (w - 3), y + r() * h, 2, 0, hi, 0);
  }
  function roofTri(g, cx, top, base, halfW, light, mid, dark, line) {
    var H = base - top;
    for (var y = top; y < base; y++) {
      var t = (y - top) / H, hw = Math.round(2 + t * (halfW - 2));
      for (var x = cx - hw; x < cx + hw; x++) {
        var rel = (x - (cx - hw)) / (2 * hw);
        var c = rel < 0.3 ? light : rel > 0.75 ? dark : mid;
        if ((y - top) % 4 === 3) c = line;
        else if (((x + ((Math.floor((y - top) / 4) % 2) * 2)) % 4) === 0 && (y - top) % 4 !== 0) c = dark;
        g.px(x, y, c);
      }
    }
  }

  // decorations shared by props
  function flowerPot(g, x, y, flower) {
    // 6 wide, 7 tall, (x,y) = top-left
    var fc = flower || C.p1;
    g.px(x + 1, y, fc).px(x + 3, y, C.y4).px(x + 4, y + 1, fc).px(x + 2, y + 1, C.g4).px(x, y + 1, C.g3);
    g.rect(x + 1, y + 2, 4, 1, C.g3).px(x + 2, y + 2, C.g4);
    g.rect(x, y + 3, 6, 1, '#c8693c');
    g.rect(x + 1, y + 4, 4, 3, '#a8502c').vline(x + 1, y + 4, 3, '#c8693c').vline(x + 4, y + 4, 3, '#7a3a22');
  }
  function smallSunflower(g, x, y, h) {
    // stem base at (x, y), head on top
    g.vline(x, y - h, h, C.g3); g.px(x - 1, y - (h >> 1), C.g4).px(x + 1, y - (h >> 1) - 2, C.g4);
    var hy = y - h - 1;
    g.px(x, hy - 2, C.y2).px(x - 2, hy, C.y2).px(x + 2, hy, C.y2).px(x, hy + 2, C.y2);
    g.px(x - 1, hy - 1, C.y3).px(x + 1, hy - 1, C.y2).px(x - 1, hy + 1, C.y2).px(x + 1, hy + 1, C.y1);
    g.px(x, hy, C.b2).px(x - 1, hy, C.b3).px(x + 1, hy, C.b2).px(x, hy - 1, C.b3).px(x, hy + 1, C.b1);
  }
  function smoke(g, x, y) {
    g.px(x, y, '#bcd6f0aa').px(x + 1, y, '#bcd6f088').px(x + 1, y - 1, '#bcd6f077').px(x + 2, y - 1, '#bcd6f066').px(x + 2, y - 2, '#bcd6f044');
  }

  function propHouse() {
    var g = new Grid(48, 48);
    // chimney
    g.rect(33, 4, 5, 12, C.b3).vline(33, 4, 12, C.b4).hline(32, 3, 7, C.b2);
    // walls
    brickWall(g, 5, 22, 38, 25, C.w2, C.w1, C.w3, 7);
    g.rect(38, 22, 5, 25, C.w1);
    for (var y = 24; y < 47; y += 4) g.hline(38, y, 5, C.w0);
    // roof
    roofTri(g, 24, 5, 23, 23, C.r3, C.r2, C.r1, C.r0);
    g.hline(1, 22, 46, C.r0); g.hline(2, 23, 44, C.w0);
    // attic round window
    g.ell(24, 15, 3, 3, C.o).ell(24, 15, 2.1, 2.1, C.y2).px(23, 14, C.y4).px(24, 14, C.y3).vline(24, 13, 5, C.b2);
    // windows
    litWindow(g, 8, 27, 9, 9, { sill: true, flowers: true });
    litWindow(g, 31, 27, 9, 9, { sill: true, flowers: true });
    // door
    g.rect(19, 33, 10, 14, C.o);
    g.rect(20, 34, 8, 13, C.b3);
    g.hline(21, 33, 6, C.o).px(20, 34, C.o).px(27, 34, C.o);
    g.vline(23, 35, 12, C.b2).vline(24, 35, 12, C.b4);
    g.rect(21, 36, 2, 3, C.y2).rect(25, 36, 2, 3, C.y2);
    g.px(26, 41, C.y3);
    g.hline(18, 47, 12, C.k1);
    // shutters, flower pots, sunflowers, smoke
    [7, 17, 30, 40].forEach(function (sx) { g.rect(sx, 27, 1, 9, '#2c6a6a'); g.px(sx, 29, '#1d4a4a').px(sx, 33, '#1d4a4a'); });
    flowerPot(g, 30, 40, C.p1); flowerPot(g, 36, 40, C.y2);
    smallSunflower(g, 2, 47, 9); smallSunflower(g, 5, 47, 6);
    smoke(g, 35, 2); smoke(g, 37, 0);
    // little lamp by the door
    g.rect(16, 34, 2, 3, C.y3).px(16, 33, C.o).px(17, 33, C.o);
    g.outline(C.o);
    return g;
  }
  function propSchool() {
    var g = new Grid(64, 56);
    // bell tower
    g.rect(26, 4, 12, 16, C.w3).vline(26, 4, 16, C.w4).vline(37, 4, 16, C.w1);
    g.rect(28, 8, 8, 8, C.o).rect(29, 9, 6, 7, C.n2);
    g.ell(32, 12, 2.6, 2.8, C.y2).px(31, 11, C.y4).hline(30, 14, 5, C.y1).px(32, 15, C.y0);
    for (var y = 0; y < 5; y++) g.hline(32 - y - 2, y, (y + 2) * 2, y === 4 ? C.r0 : (y % 2 ? C.r2 : C.r3));
    g.px(32, 0, C.y2).px(31, 0, C.y2);
    // main roof
    for (var ry = 18; ry < 26; ry++) { var inset = Math.round((25 - ry) * 1.2); g.hline(1 + inset, ry, 62 - inset * 2, (ry % 3 === 2) ? C.r0 : ry < 21 ? C.r3 : C.r2); }
    // walls (warm ochre school)
    brickWall(g, 3, 26, 58, 29, C.b4, C.b3, C.b5, 13);
    g.hline(3, 26, 58, C.b2);
    // clock
    g.ell(32, 22, 3.3, 3.3, C.o).ell(32, 22, 2.5, 2.5, C.y4).px(32, 21, C.o).px(32, 20, C.o).px(33, 22, C.o);
    // windows
    [6, 15, 41, 50].forEach(function (x) { litWindow(g, x, 30, 8, 10, { sill: true }); });
    // door
    g.rect(25, 37, 14, 18, C.o).rect(26, 38, 12, 17, C.r2).vline(32, 38, 17, C.o);
    g.hline(27, 36, 10, C.o);
    g.rect(27, 40, 4, 4, C.y2).rect(33, 40, 4, 4, C.y2);
    g.px(31, 47, C.y3).px(33, 47, C.y3);
    // sign
    g.rect(20, 28, 24, 6, C.b2).rect(21, 29, 22, 4, C.b5);
    for (var i = 0; i < 5; i++) g.hline(23 + i * 4, 31, 2, C.b1);
    // steps
    g.hline(23, 55, 18, C.k2);
    flowerPot(g, 18, 48, C.p1); flowerPot(g, 40, 48, C.n5);
    smallSunflower(g, 1, 55, 8); smallSunflower(g, 4, 55, 5); smallSunflower(g, 61, 55, 7);
    // flag
    g.vline(57, 6, 13, C.k1); g.rect(58, 6, 5, 4, C.p1).hline(58, 6, 5, C.p2);
    g.outline(C.o);
    return g;
  }
  function propMuseum() {
    var g = new Grid(64, 56);
    // pediment
    for (var y = 6; y < 18; y++) { var hw = Math.round((y - 5) * 2.6); g.hline(32 - hw, y, hw * 2, y < 9 ? C.y3 : y > 15 ? C.y0 : C.y2); }
    g.hline(4, 18, 56, C.y0); g.hline(3, 19, 58, C.y1); g.hline(3, 20, 58, C.y0);
    // tympanum ornament: little sun swirl
    g.ell(32, 13, 3, 3, C.y1).ell(32, 13, 1.6, 1.6, C.y4);
    // back wall
    g.rect(6, 21, 52, 28, C.n2);
    g.rect(6, 21, 52, 2, C.n1);
    // big painting banner (sunflower)
    g.rect(25, 25, 14, 18, C.o).rect(26, 26, 12, 16, C.n3);
    g.ell(32, 32, 3.5, 3.5, C.y2).ell(32, 32, 1.6, 1.6, C.b2).vline(32, 36, 5, C.g3).px(31, 38, C.g4).px(33, 39, C.g4);
    g.px(28, 28, C.y3).px(36, 28, C.y4).px(29, 40, C.n5);
    // columns
    [7, 15, 41, 49].forEach(function (x) {
      g.rect(x, 21, 7, 2, C.k3); g.rect(x + 1, 23, 5, 25, C.k2); g.vline(x + 1, 23, 25, C.k3); g.vline(x + 5, 23, 25, C.k1); g.vline(x + 3, 24, 23, C.k1);
      g.rect(x, 47, 7, 2, C.k3);
    });
    // lit door glow between columns
    litWindow(g, 23, 44, 4, 5, { cross: false }); litWindow(g, 37, 44, 4, 5, { cross: false });
    // steps
    g.rect(2, 49, 60, 2, C.k3); g.rect(0, 51, 64, 2, C.k2); g.rect(0, 53, 64, 3, C.k1);
    g.hline(0, 53, 64, C.k2);
    g.outline(C.o);
    return g;
  }
  function propStage() {
    var g = new Grid(64, 48);
    // frame
    g.rect(2, 2, 60, 30, C.b2);
    g.rect(4, 6, 56, 26, C.n1);
    // curtains
    for (var x = 4; x < 60; x++) {
      var fromL = x - 4, fromR = 59 - x;
      var side = Math.min(fromL, fromR);
      for (var y = 6; y < 32; y++) {
        var opening = 14 - Math.round((y - 6) * 0.25);
        if (side < opening || y < 10) { var f = (x % 4); g.px(x, y, f === 0 ? C.rd0 : f === 1 ? C.rd1 : f === 2 ? C.rd2 : C.rd1); }
      }
    }
    // valance with gold trim
    g.rect(4, 6, 56, 4, C.rd2); g.hline(4, 9, 56, C.y1); for (var i = 4; i < 60; i += 4) g.px(i + 1, 10, C.y2);
    // spotlight on stage floor + microphone
    g.ell(32, 30, 10, 3, '#f4c43055');
    g.vline(32, 20, 10, C.k1).rect(31, 18, 3, 3, C.k2).px(31, 18, C.k3);
    // string lights on top
    for (var j = 0; j < 15; j++) { var lx = 4 + j * 4, ly = 1 + Math.round(Math.sin(j * 0.8) * 0.5 + 1); g.px(lx, ly, j % 3 ? C.y2 : C.p1); }
    g.hline(2, 0, 60, C.b1);
    // stage platform
    g.rect(0, 32, 64, 4, C.b4); g.hline(0, 32, 64, C.b5);
    g.rect(0, 36, 64, 12, C.b3);
    for (var py = 38; py < 48; py += 3) g.hline(0, py, 64, C.b2);
    for (var px = 6; px < 64; px += 12) g.vline(px, 36, 12, C.b2);
    // footlights
    for (var k = 6; k < 62; k += 8) g.rect(k, 33, 3, 2, C.y3);
    // speakers
    g.rect(0, 22, 6, 10, C.k0).ell(3, 25, 1.6, 1.6, C.k1).ell(3, 29, 1.6, 1.6, C.k1);
    g.rect(58, 22, 6, 10, C.k0).ell(61, 25, 1.6, 1.6, C.k1).ell(61, 29, 1.6, 1.6, C.k1);
    // little hearts on frame
    g.px(10, 3, C.p1).px(53, 3, C.p1);
    g.outline(C.o);
    return g;
  }
  function propEasel() {
    var g = new Grid(24, 32);
    // legs
    for (var y = 6; y < 32; y++) { var t = (y - 6) / 25; g.px(Math.round(7 - t * 5), y, C.b3).px(Math.round(16 + t * 5), y, C.b3); }
    g.vline(12, 2, 29, C.b2).vline(11, 2, 29, C.b4);
    g.hline(3, 21, 18, C.b3).hline(3, 22, 18, C.b2);
    // canvas with tiny starry night
    g.rect(3, 4, 18, 16, C.y4).rect(4, 5, 16, 14, C.n2);
    for (var j = 0; j < 14; j++) for (var i = 0; i < 16; i++) {
      var v = Math.sin(i * 0.7 + j * 0.4) + Math.cos(j * 0.9 - i * 0.3);
      if (v > 1.2) g.px(4 + i, 5 + j, C.n4); else if (v > 0.7) g.px(4 + i, 5 + j, C.n3);
    }
    g.ell(16, 8, 1.8, 1.8, C.y2).px(16, 8, C.y4);
    g.px(8, 7, C.y3).px(11, 10, C.y3).px(6, 11, C.y4);
    g.rect(4, 16, 16, 3, C.g1).px(9, 15, C.y2).px(13, 15, C.y2);
    g.vline(6, 9, 8, C.g0).vline(7, 11, 6, C.g0).px(6, 8, C.g1);
    // palette on the tray
    g.ell(17, 25, 3, 1.8, C.b5).px(16, 25, C.p1).px(18, 24, C.y2).px(18, 26, C.n4).px(15, 24, C.g4);
    g.outline(C.o);
    return g;
  }
  function propBench() {
    var g = new Grid(32, 16);
    g.rect(2, 1, 28, 2, C.b4).hline(2, 1, 28, C.b5);
    g.rect(2, 4, 28, 2, C.b3).hline(2, 4, 28, C.b4);
    g.rect(1, 8, 30, 3, C.b4).hline(1, 8, 30, C.b5).hline(1, 10, 30, C.b2);
    [4, 26].forEach(function (x) { g.rect(x, 0, 2, 16, C.k0).vline(x, 0, 16, C.k1); g.px(x - 1, 15, C.k0).px(x + 2, 15, C.k0); });
    g.vline(4, 11, 4, C.k0); g.px(14, 6, C.p1).px(15, 6, C.p1).px(14, 7, C.p0).px(15, 7, C.p0);
    g.outline(C.o);
    return g;
  }
  function propLamp() {
    var g = new Grid(8, 32);
    g.rect(1, 0, 6, 1, C.k0); g.px(3, 0, C.k1);
    g.rect(1, 1, 6, 7, C.k0);
    g.rect(2, 2, 4, 5, C.y2); g.rect(2, 2, 2, 2, C.y4); g.px(4, 3, C.y3); g.hline(2, 6, 4, C.y1);
    g.vline(4, 2, 5, C.k0);
    g.hline(0, 8, 8, C.k0);
    g.rect(3, 9, 2, 21, C.k0); g.vline(3, 9, 21, C.k1);
    g.rect(2, 13, 4, 1, C.k1);
    g.rect(1, 29, 6, 3, C.k0).hline(1, 29, 6, C.k1);
    return g;
  }
  function propCabin() {
    var g = new Grid(48, 48);
    // chimney + smoke
    g.rect(34, 6, 5, 12, C.k1).vline(34, 6, 12, C.k2).hline(33, 5, 7, C.k0);
    g.px(36, 2, '#bcd6f0aa').px(37, 1, '#bcd6f088').px(38, 0, '#bcd6f066').px(35, 3, '#bcd6f0aa');
    // log walls
    g.rect(5, 24, 38, 23, C.b3);
    for (var y = 24; y < 47; y++) {
      var ly = (y - 24) % 4;
      g.hline(5, y, 38, ly === 0 ? C.b4 : ly === 3 ? C.b1 : ly === 1 ? C.b5 === 0 ? C.b4 : C.b3 : C.b3);
      g.px(4, y, ly < 2 ? C.b4 : C.b2); g.px(43, y, ly < 2 ? C.b4 : C.b2);
    }
    for (var e = 25; e < 47; e += 4) { g.px(4, e, C.b5); g.px(43, e, C.b5); }
    // steep roof (dark red-brown shingles)
    for (var ry = 4; ry < 26; ry++) {
      var hw = Math.round((ry - 3) * 1.1); if (hw > 23) hw = 23;
      for (var x = 24 - hw; x < 24 + hw; x++) {
        var c = (ry % 3 === 2) ? '#3a1a16' : (x < 24 - hw + 3 ? '#8a4a32' : x > 24 + hw - 4 ? '#4a2420' : '#6b3426');
        if (((x + (ry % 6 < 3 ? 0 : 2)) % 4) === 0 && ry % 3 !== 2) c = '#4a2420';
        g.px(x, ry, c);
      }
    }
    g.hline(0, 25, 48, '#3a1a16');
    // gable window
    litWindow(g, 21, 13, 6, 7);
    // windows + flower boxes
    litWindow(g, 9, 30, 8, 8, { sill: true, flowers: true });
    litWindow(g, 31, 30, 8, 8, { sill: true, flowers: true });
    // door
    g.rect(20, 33, 9, 14, C.o).rect(21, 34, 7, 13, C.b2);
    for (var dy = 35; dy < 47; dy += 3) g.hline(21, dy, 7, C.b1);
    g.px(26, 40, C.y2);
    g.ell(24.5, 31, 1.3, 1.3, C.p1);
    flowerPot(g, 13, 40, C.p1); smallSunflower(g, 30, 47, 5);
    // logs pile
    g.ell(42, 45, 2, 2, C.b4).ell(42, 45, 1, 1, C.b5).ell(45, 45, 2, 2, C.b4).ell(45, 45, 1, 1, C.b5);
    g.outline(C.o);
    return g;
  }
  function propUmbrella() {
    var g = new Grid(32, 32);
    g.vline(16, 9, 21, C.k3).vline(17, 9, 21, C.k2);
    g.ell(16.5, 31, 5, 1.2, C.sd0);
    for (var y = 1; y < 12; y++) for (var x = 0; x < 32; x++) {
      var nx = (x + 0.5 - 16) / 15.5, ny = (y + 0.5 - 12) / 11;
      if (nx * nx + ny * ny > 1) continue;
      var seg = Math.floor(((Math.atan2(y + 0.5 - 12, x + 0.5 - 16) + Math.PI) / Math.PI) * 6);
      var col = seg % 2 ? C.y2 : C.n6;
      if (ny > -0.3 && seg % 2) col = C.y1; else if (ny > -0.3) col = C.n5;
      if (nx < -0.4 && ny < -0.5) col = seg % 2 ? C.y3 : C.y4;
      g.px(x, y, col);
    }
    for (var s = 0; s < 32; s += 4) { g.px(s, 12, s % 8 ? C.y1 : C.n5); g.px(s + 1, 12, s % 8 ? C.y1 : C.n5); }
    g.px(16, 0, C.k2).px(17, 0, C.k2);
    g.outline(C.o);
    return g;
  }
  function propBridge() {
    var g = new Grid(48, 32), r = rng(1888);
    function deckY(x) { var t = (x + 0.5 - 24) / 24; return Math.round(10 + t * t * 6); }
    function inArch(x, y) { var nx = (x + 0.5 - 24) / 14.5, ny = (y + 0.5 - 33) / 15.5; return nx * nx + ny * ny <= 1; }
    function ringD(x, y) { var nx = (x + 0.5 - 24) / 14.5, ny = (y + 0.5 - 33) / 15.5; return Math.sqrt(nx * nx + ny * ny); }
    var STONE = [C.k2, C.k1, C.k2, '#8890aa', C.k1];
    for (var x = 0; x < 48; x++) {
      var dy = deckY(x);
      // parapet
      g.px(x, dy - 4, C.k3).px(x, dy - 3, C.k2).px(x, dy - 2, C.k2).px(x, dy - 1, C.k1);
      if ((x + 1) % 6 === 0) { g.px(x, dy - 3, C.k0).px(x, dy - 2, C.k0); }
      // stone body
      for (var y = dy; y < 32; y++) {
        if (inArch(x, y)) continue;
        var rd = ringD(x, y);
        if (rd < 1.22) {
          // voussoirs: radial blocks around the arch
          var ang = Math.atan2(y + 0.5 - 33, x + 0.5 - 24), seg = Math.floor((ang + Math.PI) / (Math.PI / 11));
          var c = seg % 2 ? C.k3 : C.k2;
          if (rd > 1.17) c = C.k0;
          if (Math.abs(((ang + Math.PI) / (Math.PI / 11)) % 1) < 0.12) c = C.k0;
          g.px(x, y, c);
        } else {
          var row = Math.floor((y - dy) / 3), ry = (y - dy) % 3, off = (row % 2) * 3;
          var bx = Math.floor((x + off) / 6), bxr = (x + off) % 6;
          var base = STONE[(bx * 7 + row * 3) % STONE.length];
          var c2 = ry === 2 || bxr === 5 ? C.k0 : (ry === 0 && bxr < 2 ? C.k3 : base);
          g.px(x, y, c2);
        }
      }
    }
    // moss and little flowers on the stones
    for (var m = 0; m < 14; m++) { var mx = Math.floor(r() * 48), my = deckY(mx) + Math.floor(r() * 4); if (g.get(mx, my) && g.get(mx, my) !== C.k0) g.px(mx, my, r() < 0.7 ? C.g3 : C.g4); }
    [[5, 0], [41, 0]].forEach(function (p) { var y0 = deckY(p[0]); g.px(p[0], y0 + 2, C.p1).px(p[0] + 1, y0 + 3, C.y4); });
    // shadow under the arch top
    for (var sx = 10; sx < 38; sx++) for (var sy = 17; sy < 32; sy++) if (inArch(sx, sy) && !inArch(sx, sy - 1)) g.px(sx, sy, '#05081a66');
    // reflection of the arch / water inside the opening
    for (var wy = 26; wy < 32; wy++) for (var wx = 9; wx < 39; wx++) {
      if (!inArch(wx, wy)) continue;
      var v = Math.sin(wx * 0.7 + wy * 1.3) + Math.sin(wx * 0.23 - wy);
      var col = v > 1.2 ? '#6fa0d8aa' : v > 0.3 ? '#2f6db588' : '#1d4a8c77';
      if (wy === 26 || (wy === 29 && wx % 5 === 0)) col = '#bcd6f099';
      g.px(wx, wy, col);
    }
    // golden lamp reflections
    g.px(16, 28, '#f4c430aa').px(17, 28, '#ffe27a99').px(31, 30, '#f4c430aa').px(30, 30, '#ffe27a88');
    // lanterns on the ends
    [1, 45].forEach(function (lx) {
      var y0 = deckY(lx) - 4;
      g.rect(lx, y0 - 6, 2, 6, C.k0);
      g.rect(lx - 1, y0 - 10, 4, 4, C.k0).rect(lx, y0 - 9, 2, 2, C.y2).px(lx, y0 - 9, C.y4);
      g.px(lx, y0 - 11, C.k0).px(lx + 1, y0 - 11, C.k0);
    });
    g.outline(C.o);
    return g;
  }
  function propLookout() {
    var g = new Grid(48, 40);
    // stilts with cross braces
    [5, 22, 40].forEach(function (x) { g.rect(x, 22, 3, 18, C.b2).vline(x, 22, 18, C.b3); });
    for (var i = 0; i < 15; i++) { g.px(8 + i, 25 + Math.round(i * 0.8), C.b1); g.px(25 + i, 37 - Math.round(i * 0.8), C.b1); }
    // deck
    g.rect(1, 18, 46, 4, C.b4); g.hline(1, 18, 46, C.b5); g.hline(1, 21, 46, C.b2);
    for (var x = 4; x < 47; x += 6) g.vline(x, 19, 2, C.b3);
    // railing
    g.hline(1, 8, 46, C.b4); g.hline(1, 9, 46, C.b3); g.hline(1, 13, 46, C.b3);
    for (var p = 1; p < 47; p += 5) g.rect(p, 8, 2, 10, C.b3).px(p, 8, C.b5);
    // coin telescope
    g.vline(36, 2, 6, C.k1).vline(37, 2, 6, C.k0);
    g.rect(33, 0, 8, 3, C.k1).hline(33, 0, 8, C.k2).px(40, 1, C.n5).px(33, 1, C.k0);
    // heart sign
    g.rect(10, 1, 13, 7, C.b2).rect(11, 2, 11, 5, C.b5);
    g.px(14, 3, C.p1).px(15, 3, C.p1).px(17, 3, C.p1).px(18, 3, C.p1).hline(14, 4, 5, C.p1).hline(15, 5, 3, C.p1).px(16, 6, C.p1).px(14, 3, C.p2);
    g.vline(16, 7, 1, C.b2);
    g.outline(C.o);
    return g;
  }

  /* ---------------- small things ---------------- */
  function heartGrid(big) {
    var rows = big ? [
      '..ooo...ooo....'.slice(0, 15),
      '.oHHpo.oppppo..',
      'oHHpppopppppo..',
      'oHpppppppppppo.',
      'opppppppppppPo.',
      'opppppppppppPo.',
      '.oppppppppPPo..',
      '..oppppppPPo...',
      '...opppppPo....',
      '....opppPo.....',
      '.....oppo......',
      '......oo.......',
      '...............'
    ] : [
      '.ooo...ooo.',
      'oHHpo.oppPo',
      'oHppppppppPo'.slice(0, 11),
      'opppppppppo',
      'opppppppPPo',
      '.oppppppPo.',
      '..oppppPo..',
      '...oppPo...',
      '....opo....',
      '.....o.....',
      '...........'
    ];
    var g = new Grid(big ? 15 : 11, big ? 13 : 11);
    g.rows(0, 0, rows, { o: C.rd0, p: C.p1, P: C.p0, H: C.p2 });
    return g;
  }
  function starGrid() {
    var g = new Grid(8, 8);
    g.ell(4, 4, 4, 4, '#f4c43033').ell(4, 4, 3, 3, '#f4c43077');
    g.rect(3, 1, 2, 6, C.y2).rect(1, 3, 6, 2, C.y2).rect(2, 2, 4, 4, C.y3).rect(3, 3, 2, 2, C.y4);
    return g;
  }
  function memoryStarGrid() {
    var g = new Grid(16, 16);
    g.ell(8, 8, 8, 8, '#f4c43022').ell(8, 8, 6.5, 6.5, '#f4c43044');
    // 5-point-ish chunky star
    g.rows(0, 0, [
      '................',
      '.......oo.......',
      '......oyyo......',
      '......oyyo......',
      '.....oyYYyo.....',
      '.oooooyYWyooooo.',
      '.oyyyyYWWYyyyyo.',
      '..oyYYYWWYYYyo..',
      '...oyYYYYYYyo...',
      '....oyYYYYyo....',
      '....oyYYYYyo....',
      '...oyYYooYYyo...',
      '...oyYo..oYyo...',
      '..oyyo....oyyo..',
      '..ooo......ooo..',
      '................'
    ], { o: C.y0, y: C.y2, Y: C.y3, W: C.y4 });
    return g;
  }
  function moonGrid() {
    var g = new Grid(24, 24);
    g.ell(12, 12, 12, 12, '#f4c43018').ell(12, 12, 10.5, 10.5, '#f4c43030').ell(12, 12, 9, 9, '#ffe27a40');
    g.ell(12, 12, 7, 7, function (x, y, nx, ny) { return nx + ny < -0.6 ? C.y4 : nx + ny < 0.4 ? C.y3 : C.y2; });
    // crescent cut
    g.ell(15.5, 9.5, 5.6, 5.6, '#f4c43030');
    // outline-ish rim
    g.px(7, 15, C.y1).px(8, 17, C.y1).px(10, 18, C.y1).px(12, 19, C.y1);
    return g;
  }
  function glowGrid() {
    var g = new Grid(32, 32);
    for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) {
      var d = Math.sqrt((x + 0.5 - 16) * (x + 0.5 - 16) + (y + 0.5 - 16) * (y + 0.5 - 16)) / 16; if (d >= 1) continue;
      var a = Math.round(Math.pow(1 - d, 1.8) * 255), h = a.toString(16); if (h.length < 2) h = '0' + h;
      g.px(x, y, '#ffffff' + h);
    }
    return g;
  }
  function shadowGrid() { var g = new Grid(16, 6); g.ell(8, 3, 7, 2.6, '#05081a55'); g.ell(8, 3, 5, 1.8, '#05081a77'); return g; }
  function cypressTallGrid() {
    var g = new Grid(16, 48), r = rng(404);
    for (var y = 0; y < 48; y++) {
      var t = y / 47, hw = Math.min(6.5, 0.6 + Math.pow(t, 0.7) * 6.6);
      if (y > 44) hw = 5;
      var sway = Math.sin(y * 0.35) * (1 - t) * 1.6;
      for (var x = 0; x < 16; x++) {
        var dx = x + 0.5 - 8 - sway; if (Math.abs(dx) > hw) continue;
        g.px(x, y, dx < -hw * 0.35 ? C.g2 : dx > hw * 0.45 ? C.g0 : C.g1);
      }
    }
    // flame-like brush strokes
    for (var i = 0; i < 26; i++) {
      var yy = 3 + r() * 40, xx = 8 + (r() - 0.5) * 6 * (yy / 48 + 0.3);
      if (g.get(Math.floor(xx), Math.floor(yy))) dab(g, xx, yy, 3, -Math.PI / 2 + (r() - 0.5) * 0.8, pick(r, [C.g3, C.g2, C.g0]), 0.2);
    }
    g.rect(7, 45, 2, 3, C.b1);
    g.outline(C.o);
    return g;
  }
  function sunflowerGrid() {
    var g = new Grid(12, 20);
    g.vline(6, 8, 12, C.g3).vline(5, 9, 11, C.g2);
    g.ell(3, 13, 2.2, 1.2, C.g4).ell(9, 15, 2.2, 1.2, C.g3);
    g.ell(6, 5, 5, 5, function (x, y, nx, ny) { return nx + ny < -0.4 ? C.y3 : C.y2; });
    g.ell(6, 5, 2.2, 2.2, C.b2).px(5, 4, C.b3);
    g.outline(C.o);
    return g;
  }
  function fireflyGrid() { var g = new Grid(5, 5); g.ell(2.5, 2.5, 2.5, 2.5, '#ffe27a55'); g.rect(2, 1, 1, 3, C.y3).rect(1, 2, 3, 1, C.y3).px(2, 2, C.y4); return g; }

  /* ---------------- sky ---------------- */
  function skyGrid() {
    var W = 256, H = 128, g = new Grid(W, H, true), r = rng(1889);
    var bands = [C.n0, C.n1, C.n2, C.n3, C.n4];
    for (var y = 0; y < H; y++) {
      var t = Math.pow(y / (H - 1), 1.15) * (bands.length - 1.2), i = Math.floor(t), fr = t - i;
      for (var x = 0; x < W; x++) g.d[y * W + x] = (fr * 16 > BAYER[(y & 3) * 4 + (x & 3)]) ? bands[Math.min(i + 1, bands.length - 1)] : bands[i];
    }
    var vort = [{ x: 64, y: 48, s: 1, R: 34 }, { x: 166, y: 62, s: -1, R: 26 }, { x: 222, y: 30, s: 1, R: 16 }];
    function flow(x, y) {
      var vx = 1, vy = Math.sin(x / W * Math.PI * 4) * 0.25;
      vort.forEach(function (v) {
        var dx = x - v.x; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W;
        var dy = y - v.y, d2 = dx * dx + dy * dy, k = Math.exp(-d2 / (v.R * v.R)) * 3.2;
        vx += -dy / Math.sqrt(d2 + 1) * k * v.s; vy += dx / Math.sqrt(d2 + 1) * k * v.s;
      });
      var m = Math.sqrt(vx * vx + vy * vy) || 1; return [vx / m, vy / m];
    }
    function nearV(x, y) {
      var best = 9;
      vort.forEach(function (v) { var dx = x - v.x; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W; var d = Math.sqrt(dx * dx + (y - v.y) * (y - v.y)) / v.R; if (d < best) best = d; });
      return best;
    }
    for (var s = 0; s < 900; s++) {
      var x0 = r() * W, y0 = r() * H, len = 3 + Math.floor(r() * 5);
      var nv = nearV(x0, y0), yy = y0 / H;
      var col;
      if (nv < 1.1) col = pick(r, [C.n5, C.n5, C.n6, C.n4, '#d8e8ff']);
      else col = yy < 0.3 ? pick(r, [C.n2, C.n2, C.n3]) : yy < 0.65 ? pick(r, [C.n3, C.n4, C.n2]) : pick(r, [C.n4, C.n5, C.n3]);
      if (r() < 0.05) col = C.y3;
      var x = x0, y = y0;
      for (var k = 0; k < len; k++) { g.px(Math.round(x), Math.round(y), col); var f = flow(x, y); x += f[0]; y += f[1]; }
    }
    // spiral cores
    vort.forEach(function (v) {
      for (var a = 0; a < 6.28 * 2.2; a += 0.12) {
        var rr = 2 + a * (v.R / 16), x = v.x + Math.cos(a * v.s) * rr, y = v.y + Math.sin(a * v.s) * rr * 0.6;
        g.px(Math.round(x), Math.round(y), a < 4 ? C.n6 : C.n5);
        if (a > 3) g.px(Math.round(x), Math.round(y) + 1, C.n5);
      }
    });
    // stars with halos
    [[20, 14, 3], [110, 22, 4], [140, 8, 2], [196, 18, 3], [244, 60, 2], [100, 64, 2], [30, 92, 2], [210, 96, 3], [126, 106, 2], [78, 16, 2], [180, 112, 2], [8, 50, 2]].forEach(function (st) {
      var cx = st[0], cy = st[1], R = st[2] + 2;
      for (var a = 0; a < 6.28; a += 0.3) g.px(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), C.n5);
      for (var b = 0; b < 6.28; b += 0.5) g.px(Math.round(cx + Math.cos(b) * (R - 1.5)), Math.round(cy + Math.sin(b) * (R - 1.5)), C.y1);
      for (var yy2 = -st[2] + 1; yy2 < st[2]; yy2++) for (var xx = -st[2] + 1; xx < st[2]; xx++) if (xx * xx + yy2 * yy2 < st[2] * st[2] - 0.5) g.px(cx + xx, cy + yy2, (xx * xx + yy2 * yy2) <= 1 ? C.y4 : C.y2);
    });
    // tiny twinkles
    for (var tw = 0; tw < 40; tw++) g.px(r() * W, r() * H * 0.8, pick(r, [C.y4, C.n6, C.y3]));
    return g;
  }

  /* =====================================================================
   * make()
   * ===================================================================== */
  function make(scene) {
    var tx = scene.textures;
    if (tx.exists('tiles')) { walkAnims(scene, 'felipe'); walkAnims(scene, 'vittorya'); return; }
    makeTiles(tx);
    makeExtraTiles(tx);
    makeChar(scene, 'felipe', FEL);
    makeChar(scene, 'vittorya', VIT);
    makeCat(scene);
    var props = { house: propHouse, school: propSchool, stage: propStage, easel: propEasel, museum: propMuseum, bench: propBench, lamp: propLamp, mountainCabin: propCabin, beachUmbrella: propUmbrella, bridgeBig: propBridge, lookout: propLookout };
    for (var k in props) if (!tx.exists(k)) single(tx, k, props[k]());
    var small = {
      heart: function () { return heartGrid(false); }, heartBig: function () { return heartGrid(true); },
      sparkle: function () { var g = new Grid(3, 3); g.px(1, 0, C.y4).px(0, 1, C.y4).px(2, 1, C.y4).px(1, 2, C.y4).px(1, 1, C.white); return g; },
      star: starGrid, memoryStar: memoryStarGrid, moon: moonGrid, glow: glowGrid, shadow: shadowGrid,
      cypressTall: cypressTallGrid, sunflower: sunflowerGrid, firefly: fireflyGrid, skyswirl: skyGrid
    };
    for (var s in small) if (!tx.exists(s)) single(tx, s, small[s]());
  }

  N.Sprites = { T: T, make: make };
})();
