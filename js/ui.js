/* =====================================================================
   js/ui.js  (D)  UIScene 'ui' + N.Controls + camada DOM nítida
   ---------------------------------------------------------------------
   const ui = scene.scene.get('ui');      (ou N.ui depois do create)
   ui.say(falas, onDone)        falas = string | {who,text,face?,name?} | array. Retorna Promise.
                                who: 'felipe'|'vittorya'|'lininho'|'narrador'. Chamadas seguidas entram na fila.
   ui.memory({title,text,photos,date}, onDone)  cartão polaroide; "Guardar no diário" salva em N.state.mem
   ui.toast(texto)  ui.hint(texto|null)  ui.isBusy()
   ui.openJournal() ui.closeJournal()   (Esc também abre/fecha)
   ui.setTouch('auto'|'on'|'off')       controles touch (auto = só no mundo)
   ui.isTouch                           true em aparelho de toque
   N.Controls = { x, y, action, pause } (teclado + joystick; action é borda: quem ler zera)
   Eventos em N.events: 'memory-saved'(mem), 'journal'(aberto), 'mute'(bool)

   Os textos/fotos são DOM por cima do canvas (alinhado e escalado com ele):
   ficam nítidos no celular, com acentos e emoji certos, e as fotos reais em
   resolução boa. Unidade lógica: --u = 1 pixel do jogo (N.W×270, N.W 480–640) em px CSS.
   ===================================================================== */
(function () {
  'use strict';
  const N = window.N = window.N || {};

  /* ---------- fontes (se o index.html ainda não carregou) ---------- */
  if (!document.querySelector('link[href*="Pixelify"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;700&family=Press+Start+2P&display=swap';
    document.head.appendChild(l);
  }
  // fontes de leitura: Nunito (texto corrido) e Caveat (legenda "escrita à mão" da polaroide)
  if (!document.querySelector('link[href*="Nunito"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Nunito:ital,wght@0,500;0,600;0,700;0,800;1,600&family=Caveat:wght@600;700&display=swap';
    document.head.appendChild(l);
  }

  const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  N.reduced = N.reduced === undefined ? REDUCED : N.reduced;
  let isTouch = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);

  const NAMES = Object.assign({ felipe: 'Felipe', vittorya: 'Vittorya', lininho: 'Lininho', narrador: '' }, N.UI_NAMES || {});
  const VOICE = { felipe: 0.82, vittorya: 1.22, lininho: 1.65, narrador: 1 };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sfx = (n, o) => { if (N.Audio) N.Audio.sfx(n, o); };
  const emit = (e, a) => { if (N.events && N.events.emit) N.events.emit(e, a); };

  /* ---------- CSS ---------- */
  const CSS = `
#nui{position:fixed;left:0;top:0;width:0;height:0;z-index:20;pointer-events:none;overflow:hidden;
 font-family:'Pixelify Sans',ui-rounded,system-ui,sans-serif;color:#fdf3d2;-webkit-tap-highlight-color:transparent;
 --ink:#081634;--navy:#0f2358;--navy2:#183a8c;--blue:#2f63c4;--gold:#f4c64e;--gold2:#ffe58a;--cream:#fdf3d2;--ochre:#e59a3a;
 --b:calc(var(--u)*2);user-select:none;-webkit-user-select:none;
 --read:'Nunito',ui-rounded,system-ui,-apple-system,'Segoe UI',sans-serif;--hand:'Caveat','Nunito',cursive;--paper:#fbf3df;--inkd:#2a2140;--stamp:#c2453a;
 font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0}
#nui *{box-sizing:border-box}
:where(#nui) button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;padding:0}
:where(#nui) button:focus{outline:none}
#nui button:focus-visible{outline:calc(var(--u)*1) dashed var(--cream);outline-offset:calc(var(--u)*3)}
#nui .px{--bc:var(--gold);--oc:var(--ink);box-shadow:
 0 calc(-1*var(--b)) 0 0 var(--bc),0 var(--b) 0 0 var(--bc),calc(-1*var(--b)) 0 0 0 var(--bc),var(--b) 0 0 0 var(--bc),
 0 0 0 var(--b) var(--oc),
 0 calc(-2*var(--b)) 0 0 var(--oc),0 calc(2*var(--b)) 0 0 var(--oc),calc(-2*var(--b)) 0 0 0 var(--oc),calc(2*var(--b)) 0 0 0 var(--oc),
 0 calc(var(--u)*7) 0 0 rgba(4,10,30,.35)}
#nui .hide{display:none!important}
/* bloqueio (clique avança) */
.nui-block{position:absolute;inset:0;pointer-events:auto}
/* diálogo */
.nui-dlg{position:absolute;left:calc(var(--u)*10);right:calc(var(--u)*10);bottom:calc(var(--u)*8);
 min-height:calc(var(--u)*64);pointer-events:auto;cursor:pointer;
 padding:calc(var(--u)*13) calc(var(--u)*20) calc(var(--u)*11) calc(var(--u)*68);
 background:linear-gradient(180deg,#163677 0%,#0e245c 60%,#0b1d4f 100%);
 transform-origin:50% 100%}
.nui-dlg::before{content:'';position:absolute;inset:calc(var(--u)*3);pointer-events:none;
 border:calc(var(--u)*1) solid rgba(244,198,78,.22);
 background:radial-gradient(circle at 88% 18%,rgba(255,229,138,.10),transparent 30%),radial-gradient(circle at 60% 120%,rgba(47,99,196,.35),transparent 55%)}
.nui-dlg.in{animation:nuiUp .26s cubic-bezier(.2,.9,.3,1.15) both}
.nui-dlg.narr{padding-left:calc(var(--u)*26);padding-right:calc(var(--u)*26);text-align:center;background:linear-gradient(180deg,#0f2358,#081634);
 display:flex;align-items:center;justify-content:center}
.nui-dlg.narr .nui-port,.nui-dlg.narr .nui-name{display:none}
.nui-dlg.narr .nui-text{font-style:italic;font-weight:600;color:#ffe9b0}
.nui-port{position:absolute;left:calc(var(--u)*9);bottom:calc(var(--u)*9);width:calc(var(--u)*48);height:calc(var(--u)*48);
 background:radial-gradient(circle at 50% 30%,#3a6fd0,#1a3a8a 70%);--bc:#9bb8f0!important;overflow:hidden;display:flex;align-items:flex-end;justify-content:center}
.nui-port img{width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;object-fit:contain;display:block}
.nui-port .ph{font:calc(var(--u)*18)/1 'Press Start 2P',monospace;color:var(--gold2);margin:auto}
.nui-port.talk img{animation:nuiBob .32s steps(2) infinite}
.nui-name{position:absolute;left:calc(var(--u)*62);top:calc(var(--u)*-10);background:var(--gold);color:var(--ink);
 font-weight:700;font-size:clamp(13px,calc(var(--u)*7.8),20px);line-height:1;padding:calc(var(--u)*3.5) calc(var(--u)*8);letter-spacing:.02em;--bc:var(--gold)!important;--oc:var(--ink)!important}
.nui-name:empty{display:none}
.nui-text{position:relative;font-family:var(--read);font-weight:700;font-size:clamp(15px,calc(var(--u)*8.4),23px);line-height:1.45;
 color:#fff8e6;letter-spacing:.005em;white-space:pre-wrap;word-break:break-word;text-wrap:pretty}
.nui-text .h{visibility:hidden}
.nui-next{position:absolute;right:calc(var(--u)*8);bottom:calc(var(--u)*5);color:var(--gold);font-size:clamp(11px,calc(var(--u)*6),16px);
 animation:nuiBlink 1s steps(2) infinite;opacity:0}
.nui-next.on{opacity:1}
/* hint + toast */
.nui-hint{position:absolute;left:50%;bottom:calc(var(--u)*10);transform:translateX(-50%);white-space:nowrap;
 background:rgba(8,22,52,.82);color:var(--cream);font-size:max(12px,calc(var(--u)*7));padding:calc(var(--u)*3) calc(var(--u)*8);
 --bc:rgba(253,243,210,.55)!important;--oc:transparent!important;animation:nuiFade .3s ease-out both}
.nui-hint b{color:var(--gold2)}
.nui-toast{position:absolute;left:50%;top:calc(var(--u)*30);transform:translateX(-50%);background:var(--navy);color:var(--cream);
 font-size:max(12px,calc(var(--u)*7.5));padding:calc(var(--u)*4) calc(var(--u)*10);white-space:nowrap;
 animation:nuiToast 2.6s cubic-bezier(.2,.8,.2,1) both}
/* HUD */
.nui-hud{position:absolute;inset:0;pointer-events:none}
.nui-prog{position:absolute;left:calc(var(--u)*9);top:calc(var(--u)*9);background:var(--navy);display:flex;align-items:center;
 gap:calc(var(--u)*4);padding:calc(var(--u)*3) calc(var(--u)*7) calc(var(--u)*3) calc(var(--u)*5);font-weight:700;
 font-size:max(12px,calc(var(--u)*8));pointer-events:auto;cursor:pointer}
.nui-prog svg{width:calc(var(--u)*11);height:calc(var(--u)*11);flex:none}
.nui-prog.bump{animation:nuiBump .5s cubic-bezier(.2,.9,.3,1.4)}
.nui-btns{position:absolute;right:calc(var(--u)*9);top:calc(var(--u)*9);display:flex;gap:calc(var(--u)*9)}
.nui-ib{width:max(30px,calc(var(--u)*20));height:max(30px,calc(var(--u)*20));background:var(--navy);display:grid;place-items:center;pointer-events:auto}
.touch .nui-ib{width:max(46px,calc(var(--u)*20));height:max(46px,calc(var(--u)*20))}
.nui-ib svg{width:68%;height:68%}
/* nos minigames o cabeçalho do kit ocupa o topo: some o contador e o som desce um pouco */
.nui-hud.mg .nui-prog{display:none}
.nui-hud.mg .nui-btns{top:calc(var(--u)*24);right:calc(var(--u)*6)}
.nui-ib:active,.nui-btn:active{transform:translateY(calc(var(--u)*1))}
/* botões */
.nui-btn{background:var(--gold);color:var(--ink);font-weight:700;font-size:clamp(14px,calc(var(--u)*8),21px);line-height:1.1;
 padding:calc(var(--u)*4) calc(var(--u)*11);min-height:max(38px,calc(var(--u)*18));pointer-events:auto;--bc:var(--gold)!important;
 display:inline-flex;align-items:center;justify-content:center;gap:calc(var(--u)*4);transition:filter .1s}
.touch .nui-btn{min-height:max(46px,calc(var(--u)*18))}
.nui-btn svg{width:1em;height:1em;flex:none}
.nui-btn:hover{filter:brightness(1.08)}
.nui-btn.ghost{background:var(--navy2);color:var(--cream);--bc:#8fb0ee!important}
/* overlay comum */
.nui-ov{position:absolute;inset:0;pointer-events:auto;display:flex;align-items:center;justify-content:center;
 background:radial-gradient(ellipse at 50% 40%,rgba(15,35,88,.62),rgba(4,10,30,.9));animation:nuiFade .25s ease-out both}
.nui-ov.out{animation:nuiFadeOut .2s ease-in both}
/* ===== cartão de lembrança: página de álbum ===== */
.nui-mem{position:relative;display:flex;align-items:center;gap:calc(var(--uc)*16);
 width:calc(var(--uc)*452);height:calc(var(--uc)*250);
 padding:calc(var(--uc)*12) calc(var(--uc)*16) calc(var(--uc)*12) calc(var(--uc)*14);
 background-color:var(--paper);color:var(--inkd);
 background-image:radial-gradient(circle at 12% 8%,rgba(255,255,255,.85),transparent 38%),radial-gradient(circle at 96% 100%,rgba(229,154,58,.16),transparent 45%);
 box-shadow:0 0 0 calc(var(--uc)*1.5) #e7d3a6,0 0 0 calc(var(--uc)*3) #0b1d4f,0 calc(var(--uc)*7) 0 calc(var(--uc)*1) rgba(4,10,30,.5);
 animation:nuiPop .38s cubic-bezier(.2,.9,.3,1.12) both}
/* fitinha estrelada no canto */
.nui-mem::after{content:'';position:absolute;right:calc(var(--uc)*-12);top:calc(var(--uc)*4);width:calc(var(--uc)*58);height:calc(var(--uc)*13);
 transform:rotate(38deg);background-color:#1d3f8c;opacity:.95;pointer-events:none;
 background-image:radial-gradient(circle,#ffe58a 0 calc(var(--uc)*1),transparent calc(var(--uc)*1.3)),radial-gradient(circle,rgba(253,243,210,.75) 0 calc(var(--uc)*.7),transparent calc(var(--uc)*1));
 background-size:calc(var(--uc)*9) calc(var(--uc)*9),calc(var(--uc)*7) calc(var(--uc)*7);background-position:0 0,calc(var(--uc)*4) calc(var(--uc)*3)}
/* polaroide */
.nui-pol{position:relative;flex:none;background:#fffdf7;padding:calc(var(--uc)*6) calc(var(--uc)*6) 0;transform:rotate(-2.2deg);
 box-shadow:0 calc(var(--uc)*2) 0 rgba(60,40,20,.18),0 calc(var(--uc)*5) calc(var(--uc)*10) rgba(60,40,20,.25);
 animation:nuiDrop .5s .05s cubic-bezier(.2,.9,.3,1.12) both}
.nui-pol::before,.nui-pol::after{content:'';position:absolute;top:calc(var(--uc)*-5);width:calc(var(--uc)*30);height:calc(var(--uc)*11);z-index:4;
 background:rgba(244,198,78,.78);box-shadow:inset 0 0 0 calc(var(--uc)*.6) rgba(255,255,255,.35);pointer-events:none}
.nui-pol::before{left:calc(var(--uc)*-9);transform:rotate(-35deg)}
.nui-pol::after{right:calc(var(--uc)*-9);transform:rotate(35deg)}
.nui-photo{position:relative;width:calc(var(--uc)*150);height:calc(var(--uc)*180);background:#10224f;overflow:hidden;touch-action:pan-y}
.nui-photo .bg{position:absolute;inset:calc(var(--uc)*-12);background:#10224f center/cover no-repeat;filter:blur(calc(var(--uc)*6)) brightness(.65) saturate(1.1)}
.nui-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block;animation:nuiFade .3s ease-out both;-webkit-user-drag:none}
.nui-photo .miss{position:absolute;inset:0;display:grid;place-items:center;color:var(--gold2);font-family:var(--read);font-weight:700;
 font-size:clamp(13px,calc(var(--uc)*8),20px);padding:calc(var(--uc)*10);text-align:center}
.nui-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:max(34px,calc(var(--uc)*20));height:max(34px,calc(var(--uc)*20));
 border-radius:50%;background:rgba(253,243,210,.94);color:#0f2358;display:grid;place-items:center;pointer-events:auto;
 box-shadow:0 calc(var(--uc)*1.5) 0 rgba(4,10,30,.45)}
.nui-arrow svg{width:50%;height:50%}
.touch .nui-arrow{width:max(44px,calc(var(--uc)*20));height:max(44px,calc(var(--uc)*20))}
.nui-arrow.l{left:calc(var(--uc)*4)}.nui-arrow.r{right:calc(var(--uc)*4)}
.nui-arrow:active{transform:translateY(-50%) scale(.92)}
.nui-dots{position:absolute;left:0;right:0;bottom:calc(var(--uc)*5);display:flex;justify-content:center;gap:calc(var(--uc)*4);z-index:3;pointer-events:none}
.nui-dots i{width:calc(var(--uc)*5);height:calc(var(--uc)*5);border-radius:50%;background:rgba(253,243,210,.55);box-shadow:0 0 0 calc(var(--uc)*.6) rgba(4,10,30,.5)}
.nui-dots i.on{background:var(--gold2)}
.nui-cap{height:calc(var(--uc)*30);display:flex;align-items:center;justify-content:center;gap:calc(var(--uc)*4);max-width:calc(var(--uc)*150);
 font-family:var(--hand);font-weight:700;color:#33284a;font-size:clamp(18px,calc(var(--uc)*11.5),32px);line-height:1;white-space:nowrap;overflow:hidden}
.nui-cap span{overflow:hidden;text-overflow:ellipsis}
.nui-cap svg{width:.6em;height:.6em;flex:none}
/* lado do texto */
.nui-note{position:relative;flex:1 1 auto;min-width:0;align-self:stretch;display:flex;flex-direction:column;gap:calc(var(--uc)*3);
 animation:nuiSlide .45s .1s cubic-bezier(.2,.9,.3,1) both}
.nui-note .kick{font-family:var(--read);font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#9a6a2a;
 font-size:clamp(10px,calc(var(--uc)*5.6),14px);padding-right:calc(var(--uc)*70)}
.nui-note h3{margin:0;color:#1b2f6e;font-weight:700;font-size:clamp(19px,calc(var(--uc)*12.5),34px);line-height:1.05;padding-right:calc(var(--uc)*66);text-wrap:balance}
.nui-stamp{position:absolute;right:calc(var(--uc)*2);top:calc(var(--uc)*2);transform:rotate(7deg);color:var(--stamp);
 border:calc(var(--uc)*1.5) solid currentColor;outline:calc(var(--uc)*.8) dashed currentColor;outline-offset:calc(var(--uc)*1.6);border-radius:calc(var(--uc)*4);
 padding:calc(var(--uc)*3) calc(var(--uc)*5) calc(var(--uc)*2.5);text-align:center;opacity:.85;font-weight:700;line-height:1}
.nui-stamp small{display:block;font-family:var(--read);font-weight:800;letter-spacing:.14em;font-size:clamp(8px,calc(var(--uc)*4.4),11px);margin-bottom:calc(var(--uc)*1.5)}
.nui-stamp b{display:block;font-family:var(--read);font-weight:800;letter-spacing:.02em;font-size:clamp(12px,calc(var(--uc)*7.6),20px)}
.nui-stamp.nodate b{font-size:clamp(14px,calc(var(--uc)*9),24px)}
.nui-div{display:flex;align-items:center;gap:calc(var(--uc)*4);color:#d9a53a;margin:calc(var(--uc)*1) 0 calc(var(--uc)*2)}
.nui-div::before,.nui-div::after{content:'';height:calc(var(--uc)*1);flex:1;background:linear-gradient(90deg,transparent,rgba(154,106,42,.45),transparent)}
.nui-div svg{width:calc(var(--uc)*7);height:calc(var(--uc)*7)}
.nui-note .t{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch;scroll-behavior:smooth;
 font-family:var(--read);font-weight:600;font-size:clamp(15px,calc(var(--uc)*8.2),21px);line-height:1.55;color:var(--inkd);outline:none;
 padding-right:calc(var(--uc)*6);white-space:pre-wrap;text-wrap:pretty;
 scrollbar-width:thin;scrollbar-color:#d9a53a transparent;user-select:text;-webkit-user-select:text}
.nui-note .t::-webkit-scrollbar{width:calc(var(--uc)*2.5)}
.nui-note .t::-webkit-scrollbar-thumb{background:#d9a53a;border-radius:9px}
.nui-note .t.more{-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 2.2em),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 2.2em),transparent)}
.nui-note .t.more.end{-webkit-mask-image:none;mask-image:none}
.nui-note .foot{display:flex;align-items:center;gap:calc(var(--uc)*8);padding-top:calc(var(--uc)*4)}
.nui-note .foot .nui-btn{--oc:#0b1d4f!important}
.nui-note .foot .more-hint{font-family:var(--read);font-weight:700;color:#9a6a2a;font-size:clamp(12px,calc(var(--uc)*6),15px);margin-left:auto}
.nui-mem.fly{animation:nuiFly .5s cubic-bezier(.5,0,.75,0) both}
/* ===== diário ===== */
.nui-jr{width:calc(var(--uc)*448);height:calc(var(--uc)*248);display:flex;flex-direction:column;
 padding:calc(var(--uc)*11) calc(var(--uc)*13) calc(var(--uc)*9);animation:nuiPop .32s cubic-bezier(.2,.9,.3,1.12) both;
 background-image:radial-gradient(circle at 100% 0,rgba(47,99,196,.55),transparent 45%),radial-gradient(circle at 0 100%,rgba(244,198,78,.10),transparent 40%),linear-gradient(180deg,#14306f,#0b1d4f)}
.nui-jr header{display:flex;align-items:center;gap:calc(var(--uc)*8);margin-bottom:calc(var(--uc)*5)}
.nui-jr h2{margin:0;color:var(--gold2);font-weight:700;font-size:clamp(17px,calc(var(--uc)*12.5),32px);line-height:1}
.nui-jr header span{font-family:var(--read);font-weight:700;color:#bcd0f5;font-size:clamp(12px,calc(var(--uc)*7),18px)}
.nui-jr .x{margin-left:auto;width:max(34px,calc(var(--uc)*17));height:max(34px,calc(var(--uc)*17));font:max(11px,calc(var(--uc)*7))/1 'Press Start 2P',monospace;
 color:var(--cream);background:var(--navy2);--bc:#8fb0ee!important;display:grid;place-items:center;pointer-events:auto;align-self:center}
.touch .nui-jr .x{width:46px;height:46px}
.nui-grid{flex:1;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(var(--uc)*80),1fr));gap:calc(var(--uc)*13) calc(var(--uc)*11);
 padding:calc(var(--uc)*8) calc(var(--uc)*5) calc(var(--uc)*9);scrollbar-width:thin;scrollbar-color:var(--gold) transparent;align-content:start}
.nui-th{background:#fffdf7;padding:calc(var(--uc)*4) calc(var(--uc)*4) calc(var(--uc)*5);color:var(--inkd);text-align:left;pointer-events:auto;position:relative;
 transform:rotate(var(--r,0deg));transition:transform .15s cubic-bezier(.2,.9,.3,1.3);box-shadow:0 calc(var(--uc)*3) 0 rgba(4,10,30,.45);
 animation:nuiPop .3s calc(var(--i,0)*35ms) cubic-bezier(.2,.9,.3,1.2) both}
.nui-th::before{content:'';position:absolute;left:50%;top:calc(var(--uc)*-4);width:calc(var(--uc)*22);height:calc(var(--uc)*7);transform:translateX(-50%) rotate(-3deg);background:rgba(244,198,78,.75)}
.nui-th:hover,.nui-th:focus-visible{transform:rotate(0) scale(1.05)}
.nui-th .im{height:calc(var(--uc)*60);background:#1a2c5c center/cover no-repeat}
.nui-th b{display:block;font-family:var(--read);font-size:clamp(12px,calc(var(--uc)*6.6),17px);line-height:1.2;margin-top:calc(var(--uc)*3.5);font-weight:800;
 display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.nui-th small{display:block;font-family:var(--read);font-weight:700;font-size:clamp(11px,calc(var(--uc)*5.6),14px);color:#8a5a2a;margin-top:calc(var(--uc)*1)}
.nui-th.lock{background:transparent;box-shadow:none;outline:calc(var(--uc)*1) dashed rgba(253,243,210,.35);outline-offset:calc(var(--uc)*-1);
 color:rgba(253,243,210,.6);cursor:default;pointer-events:none}
.nui-th.lock::before{display:none}
.nui-th.lock .im{background:rgba(253,243,210,.05);display:grid;place-items:center;font:calc(var(--uc)*14)/1 'Press Start 2P',monospace;color:rgba(253,243,210,.3)}
.nui-th.lock small{color:rgba(253,243,210,.5)}
.nui-jr footer{display:flex;align-items:center;gap:calc(var(--uc)*8);margin-top:calc(var(--uc)*6);flex-wrap:wrap}
.nui-jr footer .pet{display:flex;align-items:center;gap:calc(var(--uc)*4);font-family:var(--read);font-weight:700;font-size:clamp(12px,calc(var(--uc)*7),18px);color:var(--cream);margin-right:auto}
.nui-jr footer .pet svg{width:calc(var(--uc)*10);height:calc(var(--uc)*10)}
.nui-empty{grid-column:1/-1;font-family:var(--read);font-weight:700;color:#bcd0f5;font-size:clamp(14px,calc(var(--uc)*8),20px);padding:calc(var(--uc)*10) 0}
@keyframes nuiUp{from{opacity:0;transform:translateY(calc(var(--u)*10)) scaleY(.92)}to{opacity:1;transform:none}}
@keyframes nuiBlink{0%{transform:translateY(0)}100%{transform:translateY(calc(var(--u)*2))}}
@keyframes nuiBob{0%{transform:translateY(0)}100%{transform:translateY(calc(var(--u)*-1))}}
@keyframes nuiFade{from{opacity:0}to{opacity:1}}
@keyframes nuiFadeOut{from{opacity:1}to{opacity:0}}
@keyframes nuiToast{0%{opacity:0;transform:translate(-50%,calc(var(--u)*-8))}10%{opacity:1;transform:translate(-50%,0)}85%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,calc(var(--u)*-4))}}
@keyframes nuiBump{0%{transform:scale(1)}40%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes nuiDrop{from{opacity:0;transform:translateY(calc(var(--u)*-26)) rotate(-9deg)}to{opacity:1;transform:rotate(-2.2deg)}}
@keyframes nuiSlide{from{opacity:0;transform:translateX(calc(var(--u)*14))}to{opacity:1;transform:none}}
@keyframes nuiPop{from{opacity:0;transform:scale(.9) rotate(var(--r,0deg))}to{opacity:1;transform:scale(1) rotate(var(--r,0deg))}}
@keyframes nuiFly{to{opacity:0;transform:translate(calc(var(--u)*170),calc(var(--u)*-120)) scale(.12) rotate(14deg)}}
/* touch */
#nui-touch{position:fixed;inset:0;z-index:21;pointer-events:none;touch-action:none}
#nui-touch .zone{position:absolute;left:0;bottom:0;width:46%;height:72%;pointer-events:auto;touch-action:none}
#nui-touch .base{position:absolute;width:118px;height:118px;border-radius:50%;background:rgba(15,35,88,.42);
 box-shadow:inset 0 0 0 3px rgba(244,198,78,.55),0 0 0 2px rgba(8,22,52,.5);transform:translate(-50%,-50%);transition:opacity .2s}
#nui-touch .knob{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;
 background:radial-gradient(circle at 40% 35%,#ffe58a,#f4c64e 60%,#c7952a);box-shadow:0 3px 0 rgba(8,22,52,.5)}
#nui-touch .idle .base{opacity:.55}
#nui-touch .abtn{position:absolute;right:max(26px,env(safe-area-inset-right));bottom:34px;width:78px;height:78px;border-radius:50%;pointer-events:auto;
 background:radial-gradient(circle at 40% 35%,#ffe58a,#f4c64e 60%,#c7952a);color:#081634;font:16px/78px 'Press Start 2P',monospace;text-align:center;
 box-shadow:0 4px 0 rgba(8,22,52,.55),inset 0 0 0 3px rgba(8,22,52,.25);touch-action:none;user-select:none;-webkit-user-select:none}
#nui-touch .abtn.dn{transform:translateY(3px);box-shadow:0 1px 0 rgba(8,22,52,.55),inset 0 0 0 3px rgba(8,22,52,.25)}
#nui-touch.off .zone,#nui-touch.off .abtn{display:none}
#nui-touch.nojoy .zone{display:none}
/* durante falas a tela toda avança o diálogo: o botão A sairia por cima do texto */
#nui-touch.nojoy .abtn{display:none}
@media (prefers-reduced-motion: reduce){#nui *{animation-duration:.01s!important;transition:none!important;scroll-behavior:auto!important}}
#nui.rm *{animation-duration:.01s!important;transition:none!important;scroll-behavior:auto!important}
`;

  /* ---------- ícones pixel (svg crispEdges) ---------- */
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  const ICON = {
    star: svg(11, 11, '<path fill="#ffe58a" d="M5 0h1v3h1v1h4v1h-1v1h-1v1h1v4h-1v-1h-1v-1h-1v-1h-1v1h-1v1h-1v1h-1v-4h1v-1h-1v-1h-1v-1h4v-1h1z"/><path fill="#f4c64e" d="M5 3h1v4h-1z"/>'),
    book: svg(12, 12, '<path fill="#f4c64e" d="M1 2h4v1h1v8h-1v-1h-4zM11 2h-4v1h-1v8h1v-1h4z"/><path fill="#0f2358" d="M2 4h2v1h-2zM8 4h2v1h-2zM2 6h2v1h-2zM8 6h2v1h-2z"/>'),
    on: svg(12, 12, '<path fill="#f4c64e" d="M1 4h2v4h-2zM3 4h1v-1h1v-1h1v8h-1v-1h-1v-1h-1z"/><path fill="#fdf3d2" d="M8 4h1v4h-1zM10 2h1v8h-1z"/>'),
    off: svg(12, 12, '<path fill="#f4c64e" d="M1 4h2v4h-2zM3 4h1v-1h1v-1h1v8h-1v-1h-1v-1h-1z"/><path fill="#e8735a" d="M8 4h1v1h1v-1h1v1h-1v1h1v1h-1v-1h-1v1h-1v-1h1v-1h-1zM10 7h1v1h-1zM8 7h1v1h-1z"/>'),
    chevL: svg(8, 8, '<path fill="currentColor" d="M5 0h2v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h-2v-1h-1v-1h-1v-1h-1v-2h1v-1h1v-1h1z"/>'),
    chevR: svg(8, 8, '<path fill="currentColor" d="M1 0h2v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-2v-1h1v-1h1v-1h1v-2h-1v-1h-1v-1h-1z"/>'),
    sparkle: svg(7, 7, '<path fill="currentColor" d="M3 0h1v2h1v1h2v1h-2v1h-1v2h-1v-2h-1v-1h-2v-1h2v-1h1z"/>'),
    heart: svg(10, 10, '<path fill="#ff8fa3" d="M1 2h1v-1h2v1h2v-1h2v1h1v3h-1v1h-1v1h-1v1h-2v-1h-1v-1h-1v-1h-1z"/><path fill="#fff" d="M2 2h1v1h-1z"/>')
  };

  /* ---------- camada DOM alinhada ao canvas ---------- */
  const Dom = N.UIDom = N.UIDom || {
    root: null, game: null,
    ensure(game) {
      if (this.root) { this.game = game || this.game; return this.root; }
      this.game = game;
      if (!document.getElementById('nui-css')) { const st = document.createElement('style'); st.id = 'nui-css'; st.textContent = CSS; document.head.appendChild(st); }
      const r = document.createElement('div'); r.id = 'nui'; document.body.appendChild(r); this.root = r;
      if (isTouch) r.classList.add('touch');
      if (N.reduced) r.classList.add('rm');
      const fit = () => this.fit();
      window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 250));
      if (window.ResizeObserver && game && game.canvas) new ResizeObserver(fit).observe(game.canvas);
      setInterval(fit, 700);
      fit();
      return r;
    },
    fit() {
      if (!this.root || !this.game || !this.game.canvas) return;
      const c = this.game.canvas.getBoundingClientRect();
      const s = this.root.style;
      s.left = c.left + 'px'; s.top = c.top + 'px'; s.width = c.width + 'px'; s.height = c.height + 'px';
      s.setProperty('--u', (c.height / 270).toFixed(4) + 'px');
      // cartão/diário: mesma escala, mas sem ficar gigante em telas grandes
      s.setProperty('--uc', Math.min(c.height / 270, 2.1).toFixed(4) + 'px');
    },
    el(tag, cls, html, parent) {
      const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html;
      (parent || this.root).appendChild(e); return e;
    }
  };

  /* ---------- N.Controls: teclado + joystick ---------- */
  const C = N.Controls = N.Controls || { x: 0, y: 0, action: false, pause: false };
  const held = { l: 0, r: 0, u: 0, d: 0 };
  const joy = { on: false, x: 0, y: 0 };
  const DIR = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  function syncXY() {
    if (joy.on) { C.x = joy.x; C.y = joy.y; return; }
    C.x = held.r - held.l; C.y = held.d - held.u;
    if (C.x && C.y) { C.x *= 0.7071; C.y *= 0.7071; }
  }
  N.Controls.reset = () => { held.l = held.r = held.u = held.d = 0; joy.on = false; joy.x = joy.y = 0; C.x = C.y = 0; C.action = false; };

  let UI = null; // instância ativa
  window.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    const onCtl = tag === 'BUTTON' || tag === 'A' || tag === 'INPUT';
    if (UI && UI.cardKey && UI.cardKey(e)) return;
    // sem preventDefault aqui: o Phaser ignora teclas com defaultPrevented (quebrava as setas nos minigames).
    // A página não rola (overflow:hidden) e o Phaser já faz preventDefault das teclas que captura.
    if (DIR[e.code]) { held[DIR[e.code]] = 1; syncXY(); }
    const act = e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'NumpadEnter' || e.code === 'KeyZ';
    if (act) {
      if (onCtl && e.code !== 'KeyE' && e.code !== 'KeyZ') return; // o botão focado já recebe o clique nativo
      if (e.repeat) return;
      if (UI && UI.handleAction()) return;
      C.action = true;
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (UI) UI.handleEsc();
    } else if (e.code === 'KeyM' && !e.repeat) {
      if (N.Audio) { N.Audio.toggle(); if (UI) UI.toast(N.Audio.isMuted() ? 'som desligado' : 'som ligado'); }
    }
  });
  window.addEventListener('keyup', e => { if (DIR[e.code]) { held[DIR[e.code]] = 0; syncXY(); } });
  window.addEventListener('blur', () => { held.l = held.r = held.u = held.d = 0; syncXY(); });

  /* ---------- UIScene ---------- */
  class UIScene extends Phaser.Scene {
    constructor() { super({ key: 'ui' }); }

    create() {
      UI = N.ui = this;
      this.isTouch = isTouch;
      const root = this.root = Dom.ensure(this.game);
      root.innerHTML = '';
      this.queue = []; this.active = null; this.dlg = null; this.card = null; this.journal = null;
      this.cool = 0; this.hintText = null; this.touchMode = 'auto';
      this.portraits = {};

      // HUD
      this.hud = Dom.el('div', 'nui-hud hide');
      this.prog = Dom.el('button', 'nui-prog px', `${ICON.star}<span>0/0</span>`, this.hud);
      this.prog.setAttribute('aria-label', 'lembranças');
      this.prog.onclick = () => { sfx('click'); this.openJournal(); };
      const btns = Dom.el('div', 'nui-btns', null, this.hud);
      this.bJr = Dom.el('button', 'nui-ib px', ICON.book, btns); this.bJr.setAttribute('aria-label', 'diário');
      this.bJr.onclick = () => { sfx('click'); this.journal ? this.closeJournal() : this.openJournal(); };
      this.bSnd = Dom.el('button', 'nui-ib px', '', btns); this.bSnd.setAttribute('aria-label', 'som');
      this.bSnd.onclick = () => { if (N.Audio) N.Audio.toggle(); sfx('click'); this.refreshSound(); };
      this.refreshSound();

      this.hintEl = Dom.el('div', 'nui-hint px hide');
      this.buildTouch();

      if (N.events && N.events.on) {
        N.events.on('place-done', () => { this.refreshHud(true); });
        N.events.on('mute', () => this.refreshSound());
      }
      this.refreshHud();
      this.events.on('shutdown', () => { if (UI === this) UI = null; });
    }

    /* ===== fila ===== */
    run(task) { this.queue.push(task); if (!this.active) this.next(); }
    next() {
      this.active = this.queue.shift() || null;
      if (!this.active) { this.cool = performance.now() + 220; this.refreshTouch(); this.refreshHint(); return; }
      this.refreshHint();
      if (this.active.type === 'say') this.startSay(this.active);
      else if (this.active.type === 'memory') this.showMemory(this.active);
    }
    finish() { const t = this.active; this.active = null; if (t && t.done) try { t.done(); } catch (e) { console.error(e); } if (!this.active) this.next(); }

    isBusy() { return !!(this.active || this.queue.length || this.journal || performance.now() < this.cool); }

    handleAction() {
      if (this.journalCard) { this.closeCard(); return true; }
      if (this.journal) return true;
      if (this.active && this.active.type === 'say') { this.advance(); return true; }
      if (this.active && this.active.type === 'memory') { this.saveMemory(); return true; }
      return this.isBusy();
    }
    handleEsc() {
      if (this.journalCard) { this.closeCard(); return; }
      if (this.journal) { this.closeJournal(); return; }
      if (this.active) return;
      if (this.canJournal()) this.openJournal();
    }

    /* ===== diálogo ===== */
    say(lines, onDone) {
      let arr = Array.isArray(lines) ? lines : [lines];
      arr = arr.filter(l => l != null && l !== '').map(l => typeof l === 'string' ? { who: 'narrador', text: l } : l);
      return new Promise(res => {
        const done = () => { if (onDone) onDone(); res(); };
        if (!arr.length) { setTimeout(done, 0); return; }
        this.run({ type: 'say', lines: arr, done });
      });
    }
    startSay(task) {
      task.i = -1; task.pages = [];
      if (!this.dlg) {
        const blk = Dom.el('div', 'nui-block');
        blk.addEventListener('pointerdown', e => { e.preventDefault(); this.advance(); });
        const d = Dom.el('div', 'nui-dlg px in');
        d.innerHTML = '<div class="nui-port px"></div><div class="nui-name px"></div><div class="nui-text"></div><div class="nui-next">▼</div>';
        d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.advance(); });
        this.dlg = { blk, d, port: d.children[0], name: d.children[1], text: d.children[2], next: d.children[3] };
      }
      this.refreshTouch();
      this.nextLine();
    }
    nextLine() {
      const t = this.active;
      if (t.pages.length) { this.typePage(t.pages.shift()); return; }
      t.i++;
      if (t.i >= t.lines.length) { this.closeDlg(); this.finish(); return; }
      const l = t.lines[t.i];
      const who = NAMES.hasOwnProperty(l.who) ? l.who : (l.who ? l.who : 'narrador');
      const D = this.dlg;
      D.d.classList.toggle('narr', who === 'narrador');
      D.name.textContent = l.name != null ? l.name : (NAMES[who] != null ? NAMES[who] : who);
      if (who !== 'narrador') this.setPortrait(D.port, who, l.face);
      this.voice = VOICE[who] || 1;
      // paginação: quebra textos longos em páginas de 3 linhas
      const pages = this.paginate(String(l.text == null ? '' : l.text));
      t.pages = pages.slice(1);
      this.typePage(pages[0]);
    }
    paginate(text) {
      const el = this.dlg.text;
      el.innerHTML = esc(text);
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
      const max = lh * 3 + 2;
      if (el.scrollHeight <= max) return [text];
      const words = text.split(/(\s+)/); const pages = []; let cur = '';
      for (const w of words) {
        const tryS = cur + w; el.innerHTML = esc(tryS.trim());
        if (el.scrollHeight > max && cur.trim()) { pages.push(cur.trim()); cur = w.trimStart(); } else cur = tryS;
      }
      if (cur.trim()) pages.push(cur.trim());
      return pages;
    }
    typePage(text) {
      this.full = text; this.shown = 0; this.typing = true; this.typeAcc = 0; this.pauseT = 0;
      this.dlg.next.classList.remove('on');
      this.dlg.port.classList.add('talk');
      this.renderText();
      if (N.reduced) { this.shown = text.length; this.endType(); }
    }
    renderText() {
      const a = this.full.slice(0, this.shown), b = this.full.slice(this.shown);
      this.dlg.text.innerHTML = esc(a) + (b ? '<span class="h">' + esc(b) + '</span>' : '');
    }
    endType() { this.typing = false; this.shown = this.full.length; this.renderText(); this.dlg.next.classList.add('on'); this.dlg.port.classList.remove('talk'); }
    advance() {
      if (!this.active || this.active.type !== 'say' || !this.dlg) return;
      if (performance.now() - (this.lastAdv || 0) < 120) return;
      this.lastAdv = performance.now();
      if (this.typing) { this.endType(); return; }
      sfx('click', { pitch: 1.3 });
      this.nextLine();
    }
    closeDlg() {
      if (!this.dlg) return;
      this.dlg.blk.remove(); this.dlg.d.remove(); this.dlg = null; this.typing = false;
    }
    setPortrait(el, who, face) {
      const key = face && this.textures.exists(`portrait-${who}-${face}`) ? `portrait-${who}-${face}` : `portrait-${who}`;
      let url = this.portraits[key];
      if (url === undefined) {
        url = null;
        try {
          if (this.textures.exists(key)) url = this.textures.getBase64(key);
          else if (this.textures.exists(who)) url = this.textures.getBase64(who, 0);
        } catch (e) { url = null; }
        if (url && url.length < 30) url = null;
        this.portraits[key] = url;
      }
      el.innerHTML = url ? `<img alt="" src="${url}">` : `<span class="ph">${esc((NAMES[who] || who || '?')[0])}</span>`;
    }

    update(time, delta) {
      // máquina de escrever
      if (this.typing && this.dlg) {
        if (this.pauseT > 0) { this.pauseT -= delta; }
        else {
          this.typeAcc += delta;
          const per = 1000 / 42;
          let changed = false;
          while (this.typeAcc >= per && this.shown < this.full.length) {
            this.typeAcc -= per; this.shown++; changed = true;
            const ch = this.full[this.shown - 1];
            if (/[a-zà-ú0-9]/i.test(ch) && this.shown % 2 === 0) sfx('talk', { pitch: this.voice });
            if (/[.!?…]/.test(ch) && this.full[this.shown] === ' ') { this.pauseT = 220; break; }
            if (/[,;:]/.test(ch)) { this.pauseT = 90; break; }
          }
          if (changed) this.renderText();
          if (this.shown >= this.full.length) this.endType();
        }
      }
      // HUD/touch visíveis só no mundo
      const ctx = this.context();
      if (ctx !== this.lastCtx) { this.lastCtx = ctx; this.hud.classList.toggle('hide', ctx !== 'world' && ctx !== 'mg'); this.bJr.classList.toggle('hide', ctx === 'mg'); this.hud.classList.toggle('mg', ctx === 'mg'); this.refreshTouch(); this.refreshHud(); this.refreshHint(); }
      C.pause = !!this.journal;
    }
    context() {
      const m = this.scene.manager;
      if (m.isActive('ending') || m.isActive('title') || m.isActive('boot')) return 'menu';
      const scenes = m.getScenes(true);
      if (scenes.some(s => s.sys.settings.key.indexOf('mg-') === 0)) return 'mg';
      if (m.isActive('world') || m.isPaused('world')) return 'world';
      return 'none';
    }
    canJournal() { return this.lastCtx === 'world'; }

    /* ===== hint / toast ===== */
    hint(text) { this.hintText = text || null; this.refreshHint(); }
    refreshHint() {
      let t = this.hintText;
      const show = t && !this.active && !this.journal && this.lastCtx !== 'menu';
      this.hintEl.classList.toggle('hide', !show);
      if (!show) return;
      if (isTouch) t = t.replace(/(aperte|pressione)\s+(o\s+)?(E|Espa[çc]o|Enter)\b/gi, 'toque em A');
      t = esc(t).replace(/\b(E|A|Esc|Espaço|Enter)\b(?=\s|$|[.,!])/g, '<b>$1</b>');
      if (this.hintEl._t !== t) { this.hintEl._t = t; this.hintEl.innerHTML = t; this.hintEl.style.animation = 'none'; void this.hintEl.offsetWidth; this.hintEl.style.animation = ''; }
    }
    toast(text) {
      const e = Dom.el('div', 'nui-toast px', esc(text));
      setTimeout(() => e.remove(), 2700);
    }

    /* ===== HUD ===== */
    places() { return (N.STORY && Array.isArray(N.STORY.places) ? N.STORY.places : []).slice().sort((a, b) => (a.order || 0) - (b.order || 0)); }
    st() { N.state = N.state || {}; N.state.done = N.state.done || {}; N.state.mem = N.state.mem || {}; return N.state; }
    refreshHud(bump) {
      if (!this.prog) return;
      const ps = this.places(), s = this.st();
      const done = ps.filter(p => s.done[p.id]).length;
      this.prog.querySelector('span').textContent = `${done}/${ps.length}`;
      this.prog.setAttribute('aria-label', `lembranças: ${done} de ${ps.length}`);
      if (bump) { this.prog.classList.remove('bump'); void this.prog.offsetWidth; this.prog.classList.add('bump'); }
    }
    refreshSound() {
      const m = N.Audio && N.Audio.isMuted();
      if (this.bSnd) { this.bSnd.innerHTML = m ? ICON.off : ICON.on; this.bSnd.setAttribute('aria-label', m ? 'ligar som' : 'desligar som'); }
      if (this.jrSnd) this.jrSnd.textContent = m ? 'som: desligado' : 'som: ligado';
    }

    /* ===== cartão de lembrança ===== */
    memory(mem, onDone) {
      return new Promise(res => {
        this.run({ type: 'memory', mem: mem || {}, done: () => { if (onDone) onDone(); res(); } });
      });
    }
    showMemory(task) {
      sfx('open');
      this.card = this.buildCard(task.mem, false);
      this.refreshTouch();
    }
    buildCard(mem, readonly) {
      const ov = Dom.el('div', 'nui-ov');
      const wrap = Dom.el('div', 'nui-mem', null, ov);
      const photos = (mem.photos || (mem.photo ? [mem.photo] : [])).filter(Boolean);
      const place = this.places().find(p => p.id === mem.id || (p.memory && p.memory.title === mem.title)) || null;
      const date = mem.date || (place && place.date) || '';
      // ---- polaroide com as fotos (foto inteira, fundo desfocado da própria foto)
      const pol = Dom.el('div', 'nui-pol', null, wrap);
      const ph = Dom.el('div', 'nui-photo', null, pol);
      const bg = Dom.el('div', 'bg', null, ph);
      Dom.el('div', 'nui-cap', `<span>${esc((place && place.name) || mem.name || 'nós dois')}</span>${ICON.heart}`, pol);
      let idx = 0, dots = null;
      const show = () => {
        ph.querySelectorAll('img,.miss').forEach(n => n.remove());
        if (!photos.length) { bg.style.backgroundImage = ''; Dom.el('div', 'miss', '♥', ph); return; }
        const src = photos[idx];
        const img = new Image(); img.alt = (mem.title || 'foto') + ' (' + (idx + 1) + ' de ' + photos.length + ')';
        img.decoding = 'async'; img.draggable = false;
        img.onerror = () => { img.remove(); bg.style.backgroundImage = ''; Dom.el('div', 'miss', 'foto não encontrada', ph); };
        img.src = src;
        bg.style.backgroundImage = `url("${String(src).replace(/"/g, '%22')}")`;
        bg.after(img);
        if (dots) [...dots.children].forEach((d, i) => d.classList.toggle('on', i === idx));
      };
      if (photos.length > 1) {
        const l = Dom.el('button', 'nui-arrow l', ICON.chevL, ph), r = Dom.el('button', 'nui-arrow r', ICON.chevR, ph);
        l.setAttribute('aria-label', 'foto anterior'); r.setAttribute('aria-label', 'próxima foto');
        const go = d => { idx = (idx + d + photos.length) % photos.length; sfx('page'); show(); };
        l.onclick = e => { e.stopPropagation(); go(-1); }; r.onclick = e => { e.stopPropagation(); go(1); };
        [l, r].forEach(b => b.addEventListener('pointerdown', e => e.stopPropagation()));
        dots = Dom.el('div', 'nui-dots', photos.map(() => '<i></i>').join(''), ph);
        let sx = null;
        ph.addEventListener('pointerdown', e => { sx = e.clientX; });
        ph.addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 30) go(e.clientX < sx ? 1 : -1); sx = null; });
        ov._go = go;
      }
      show();
      photos.slice(1).forEach(p => { const i = new Image(); i.src = p; }); // pré-carrega
      // ---- página: carimbo, título, texto
      const note = Dom.el('div', 'nui-note', null, wrap);
      const n = place && place.order ? place.order : 0;
      Dom.el('div', 'kick', n ? `lembrança nº ${n}` : 'lembrança', note);
      Dom.el('div', 'nui-stamp' + (date ? '' : ' nodate'), `<small>NENEINS</small><b>${esc(date || '♥')}</b>`, note);
      Dom.el('h3', null, esc(mem.title || 'Lembrança'), note);
      Dom.el('div', 'nui-div', ICON.sparkle, note);
      const t = Dom.el('div', 't', esc(mem.text || ''), note);
      t.tabIndex = 0;
      const foot = Dom.el('div', 'foot', null, note);
      const b = Dom.el('button', 'nui-btn px', readonly ? 'Fechar' : `${ICON.heart}<span>Guardar no diário</span>`, foot);
      b.onclick = e => { e.stopPropagation(); readonly ? this.closeCard() : this.saveMemory(); };
      const hint = Dom.el('span', 'more-hint hide', 'role para ler ↓', foot);
      const upd = () => {
        const more = t.scrollHeight > t.clientHeight + 2;
        const end = t.scrollTop + t.clientHeight >= t.scrollHeight - 4;
        t.classList.toggle('more', more); t.classList.toggle('end', end);
        hint.classList.toggle('hide', !more || end);
      };
      t.addEventListener('scroll', upd, { passive: true });
      requestAnimationFrame(upd); setTimeout(upd, 400); setTimeout(upd, 1200);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(upd);
      setTimeout(() => { try { b.focus({ preventScroll: true }); } catch (e) {} }, 60);
      ov._wrap = wrap; ov._text = t;
      return ov;
    }
    /* setas com o cartão aberto: ←/→ trocam a foto, ↑/↓ rolam o texto */
    cardKey(e) {
      const ov = this.journalCard || this.card;
      if (!ov) return false;
      const c = e.code;
      if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'KeyA' || c === 'KeyD') {
        if (ov._go && !e.repeat) ov._go(c === 'ArrowLeft' || c === 'KeyA' ? -1 : 1);
        e.preventDefault(); return true;
      }
      if (c === 'ArrowUp' || c === 'ArrowDown' || c === 'KeyW' || c === 'KeyS' || c === 'PageUp' || c === 'PageDown') {
        const t = ov._text;
        if (t) { const d = (c === 'ArrowUp' || c === 'KeyW' || c === 'PageUp') ? -1 : 1; t.scrollBy({ top: d * t.clientHeight * 0.6, behavior: N.reduced ? 'auto' : 'smooth' }); }
        e.preventDefault(); return true;
      }
      return false;
    }
    saveMemory() {
      const t = this.active; if (!t || t.type !== 'memory' || !this.card || this.card._closing) return;
      const ov = this.card; ov._closing = true;
      const mem = t.mem, s = this.st();
      const key = mem.id || mem.title || ('m' + Object.keys(s.mem).length);
      s.mem[key] = { title: mem.title || '', date: mem.date || '', text: mem.text || '', photos: (mem.photos || []).slice(0, 3) };
      if (N.save) try { N.save(); } catch (e) {}
      emit('memory-saved', mem);
      sfx('star');
      ov._wrap.classList.add('fly');
      setTimeout(() => ov.classList.add('out'), 260);
      setTimeout(() => { ov.remove(); if (this.card === ov) this.card = null; this.refreshHud(true); this.toast('guardado no diário ♥'); this.finish(); }, 480);
    }

    /* ===== diário ===== */
    collected() {
      const s = this.st(), ps = this.places(), out = [], used = new Set();
      for (const p of ps) {
        if (!p.memory) continue;
        const k = p.memory.id || p.memory.title;
        const have = s.done[p.id] || s.mem[k] || s.mem[p.id];
        used.add(k); used.add(p.id); if (p.memory.title) used.add(p.memory.title); // a vila salva pelo id do lugar
        out.push({ have: !!have, mem: Object.assign({ date: p.date }, p.memory), name: p.name });
      }
      for (const k of Object.keys(s.mem)) if (!used.has(k)) out.push({ have: true, mem: s.mem[k] });
      return out;
    }
    openJournal() {
      if (this.journal || this.active) return;
      sfx('open', { pitch: 0.8 });
      const ov = Dom.el('div', 'nui-ov');
      ov.addEventListener('pointerdown', e => { if (e.target === ov) this.closeJournal(); });
      const jr = Dom.el('div', 'nui-jr px', null, ov);
      const items = this.collected(), n = items.filter(i => i.have).length;
      const hd = Dom.el('header', null, `<h2>Diário dos Neneins</h2><span>${n} de ${items.length} lembranças</span>`, jr);
      const x = Dom.el('button', 'x px', '×', hd); x.setAttribute('aria-label', 'fechar diário'); x.onclick = () => this.closeJournal();
      const grid = Dom.el('div', 'nui-grid', null, jr);
      if (!items.length) Dom.el('div', 'nui-empty', 'Ainda não tem nenhuma lembrança aqui. Siga o caminho iluminado.', grid);
      items.forEach((it, i) => {
        const r = ((i * 37) % 7 - 3) * 0.8;
        if (!it.have) {
          const e = Dom.el('div', 'nui-th lock', `<div class="im">?</div><b>ainda não</b><small>siga as estrelas</small>`, grid);
          e.style.setProperty('--r', r + 'deg'); e.style.setProperty('--i', i);
          return;
        }
        const ph = (it.mem.photos || [])[0];
        const e = Dom.el('button', 'nui-th', `<div class="im"${ph ? ` style="background-image:url('${esc(ph)}')"` : ''}></div><b>${esc(it.mem.title)}</b><small>${esc(it.mem.date || '')}</small>`, grid);
        e.style.setProperty('--r', r + 'deg'); e.style.setProperty('--i', i);
        e.onclick = () => { sfx('open'); this.journalCard = this.buildCard(it.mem, true); };
      });
      const ft = Dom.el('footer', null, null, jr);
      Dom.el('div', 'pet', `${ICON.heart}<span>carinhos no Lininho: <b>${(N.state && N.state.petCount) || 0}</b></span>`, ft);
      this.jrSnd = Dom.el('button', 'nui-btn ghost px', '', ft); this.jrSnd.onclick = () => { if (N.Audio) N.Audio.toggle(); sfx('click'); this.refreshSound(); };
      const home = Dom.el('button', 'nui-btn ghost px', 'Tela inicial', ft);
      home.onclick = () => { if (home._sure) { this.goTitle(); } else { home._sure = true; home.textContent = 'Sair? (fica salvo)'; } };
      const back = Dom.el('button', 'nui-btn px', 'Voltar ao jogo', ft); back.onclick = () => this.closeJournal();
      this.refreshSound();
      this.journal = ov;
      setTimeout(() => { try { back.focus({ preventScroll: true }); } catch (e) {} }, 50);
      C.pause = true; emit('journal', true);
      this.refreshTouch(); this.refreshHint();
    }
    closeJournal() {
      if (!this.journal) return;
      if (this.journalCard) this.closeCard();
      sfx('close');
      const ov = this.journal; this.journal = null; this.jrSnd = null;
      ov.classList.add('out'); setTimeout(() => ov.remove(), 200);
      this.cool = performance.now() + 200;
      C.pause = false; emit('journal', false);
      this.refreshTouch(); this.refreshHint();
    }
    closeCard() {
      const ov = this.journalCard; if (!ov) return; this.journalCard = null;
      sfx('close'); ov.classList.add('out'); setTimeout(() => ov.remove(), 200);
    }
    goTitle() {
      if (N.save) try { N.save(); } catch (e) {}
      this.closeJournal();
      const m = this.scene.manager;
      m.getScenes(false).forEach(s => { const k = s.sys.settings.key; if (k !== 'ui' && (m.isActive(k) || m.isPaused(k) || m.isSleeping(k))) m.stop(k); });
      m.start('title');
    }

    /* ===== touch ===== */
    setTouch(mode) { this.touchMode = mode || 'auto'; this.refreshTouch(); }
    buildTouch() {
      let t = document.getElementById('nui-touch');
      if (t) t.remove();
      t = this.touchEl = document.createElement('div'); t.id = 'nui-touch'; t.className = 'off';
      t.innerHTML = '<div class="zone idle"><div class="base"><div class="knob"></div></div></div><div class="abtn" aria-label="ação">A</div>';
      document.body.appendChild(t);
      const zone = t.querySelector('.zone'), base = t.querySelector('.base'), knob = t.querySelector('.knob'), ab = t.querySelector('.abtn');
      const home = () => { base.style.left = '96px'; base.style.top = 'calc(100% - 92px)'; };
      home();
      let pid = null, ox = 0, oy = 0;
      const R = 46;
      zone.addEventListener('pointerdown', e => {
        if (pid !== null) return; pid = e.pointerId; zone.setPointerCapture(pid);
        const zr = zone.getBoundingClientRect();
        ox = e.clientX; oy = e.clientY;
        base.style.left = (e.clientX - zr.left) + 'px'; base.style.top = (e.clientY - zr.top) + 'px';
        zone.classList.remove('idle'); joy.on = true; joy.x = joy.y = 0; syncXY(); e.preventDefault();
      });
      zone.addEventListener('pointermove', e => {
        if (e.pointerId !== pid) return;
        let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        knob.style.transform = `translate(${dx}px,${dy}px)`;
        const k = Math.min(1, d / R); const dead = 0.18;
        if (k < dead) { joy.x = joy.y = 0; } else { const a = Math.atan2(dy, dx), m = (k - dead) / (1 - dead); joy.x = Math.cos(a) * Math.max(m, 0.35); joy.y = Math.sin(a) * Math.max(m, 0.35); }
        syncXY();
      });
      const up = e => { if (e.pointerId !== pid) return; pid = null; joy.on = false; joy.x = joy.y = 0; knob.style.transform = ''; zone.classList.add('idle'); home(); syncXY(); };
      zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
      ab.addEventListener('pointerdown', e => {
        e.preventDefault(); ab.classList.add('dn');
        if (this.handleAction()) return;
        C.action = true;
      });
      const abUp = () => ab.classList.remove('dn');
      ab.addEventListener('pointerup', abUp); ab.addEventListener('pointercancel', abUp); ab.addEventListener('pointerleave', abUp);
      // se tocar a tela num aparelho que não parecia touch, ativa
      window.addEventListener('touchstart', () => { if (!isTouch) { isTouch = this.isTouch = true; this.root.classList.add('touch'); this.refreshTouch(); this.refreshHint(); } }, { passive: true, once: true });
      this.events.on('shutdown', () => t.remove());
    }
    refreshTouch() {
      if (!this.touchEl) return;
      const m = this.touchMode;
      const show = m === 'on' || (m === 'auto' && isTouch && this.lastCtx === 'world' && !this.journal && !this.card);
      this.touchEl.classList.toggle('off', !show);
      this.touchEl.classList.toggle('nojoy', !!(this.active && this.active.type === 'say'));
      if (!show || (this.active)) { if (joy.on) { joy.on = false; joy.x = joy.y = 0; syncXY(); } }
    }
  }

  N.UIScene = UIScene;
  N.Scenes = N.Scenes || {}; N.Scenes.UI = UIScene;
})();
