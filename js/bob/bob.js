/* =====================================================================
   BOB — o cachorro da pousada passeando pelo site
   Feito com vídeos curtos do mascote (gerados por IA a partir da imagem
   oficial, bandana azul da pousada). O fundo foi tirado e cada vídeo
   virou uma folha de quadros (bob-*.webp). O Bob toca esses quadros:
   - anda (vídeo de andar, no ritmo da velocidade);
   - parado respira, mexe a cabeça, abre e fecha a boca, abana o rabo;
   - senta e deita aos poucos (vídeos de sentar e deitar) e levanta
     tocando os mesmos vídeos de trás para frente;
   - segue o mouse pela página e pula no botão ou foto onde o mouse parar;
   - sobe em botões, títulos, fotos e cartões e pula de volta;
   - dá para SEGURAR com o mouse (ou o dedo) e JOGAR: ele gira, quica e
     fica feliz ao aterrissar;
   - carinho (mouse passando devagar por cima): senta e solta corações.
   Some quando a reserva, a foto ampliada ou o aviso de cookies estão
   abertos. "Esconder o Bob" guarda a escolha por 1 dia.
   Não usa nenhuma biblioteca. Para tirar do site, apague o <script>.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__bobPousada) return;
  window.__bobPousada = true;
  var KEY = 'bob-escondido';
  try { var t0 = +localStorage.getItem(KEY); if (t0 && Date.now() - t0 < 864e5) return; } catch (e) {}

  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var INSTAGRAM = 'https://www.instagram.com/pousadapraiamarcaraiva/';
  var PASTA = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^/]*$/, '') : 'js/bob/';
  })();
  var PLATAFORMAS = 'button, .btn, a.btn, article, .quarto, .card, figure, h2, .pill, .pilula, .room-card, .exp-card';
  var PROIBIDO = 'header, nav, .nav, .chat, .modal, .booking, .lightbox, [hidden], .bob-cao, .bob-balao, #avisoCookies, .quickbook-wrap, form';

  /* folhas de quadros: 8 colunas, cada quadro QW x QH px.
     Os pés ficam a 98% da altura do quadro e o meio do corpo (em pé) a 41%
     da largura. fps = quadros por segundo do vídeo original já reduzido. */
  var QW = 193, QH = 170, COLS = 8, PE_Y = 0.98, MEIO_X = 0.41;
  /* todos os vídeos começam no mesmo quadro (o Bob em pé, da imagem
     oficial). Para trocar de um vídeo para outro sem "pulo" na imagem, o
     Bob sempre volta a esse quadro (tocando o vídeo atual para trás) e o
     próximo vídeo começa dali. */
  var CLIPES = {
    pe:      { arq: 'bob-parado.webp', n: 31, fps: 12, laco: [0, 30], volta: 22 },
    andar:   { arq: 'bob-andar.webp',  n: 43, entrada: 20, laco: [21, 42], volta: 34 },
    sentado: { arq: 'bob-sentar.webp', n: 48, fps: 14, ida: 28, laco: [28, 47], volta: 18 },
    deitado: { arq: 'bob-deitar.webp', n: 48, fps: 14, ida: 26, laco: [26, 34], volta: 17, triste: 47 },  // machucado: abaixa a cabeça (até o 47)
    aceno:   { arq: 'bob-acenar.webp', n: 66, fps: 14, ida: 18, laco: [24, 63], volta: 18 },
    pulo:    { arq: 'bob-pular.webp',  n: 29, volta: 40 },
    virar:   { arq: 'bob-virar.webp',  n: 29, fps: 24, meio: 0.555 }   // vira para o outro lado (começa e termina no quadro comum)
  };
  // onde está o "Pousada Praia Mar" da bandana em cada quadro [x, y, larg, alt]:
  // quando o Bob é desenhado espelhado, esse pedaço é desenhado de novo do
  // jeito certo, para o nome não sair ao contrário
  // quadros do vídeo de pular: agacha de 0 a 27 (impulso), no ar fica no 27,
  // ao pousar volta do 25 ao 12 (amortece) e depois ao 0
  var NO_AR = 27, POUSO = [25, 12];
  // tamanho do Bob em cada pose, em partes da altura do quadro na tela
  var TAM = { pe: [0.68, 0.96], sentado: [0.8, 0.97], deitado: [0.85, 0.64], aceno: [0.8, 0.97] };
  var ALTURA = 150; // altura do quadro na tela (px) no computador

  /* ---------- estilo ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.bob-tela{position:fixed;left:0;top:0;z-index:80;pointer-events:none;will-change:transform}' +
    '.bob-cao{position:fixed;left:0;top:0;z-index:81;margin:0;padding:0;border:0;background:none;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent;border-radius:40%}' +
    '.bob-cao:active{cursor:grabbing}.bob-cao:focus-visible{outline:2px solid #f2a93b;outline-offset:4px}' +
    '.bob-sombra{position:fixed;left:0;top:0;z-index:79;pointer-events:none;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.32),rgba(0,0,0,0));will-change:transform,opacity}' +
    '.bob-oculto{display:none!important}' +
    '.bob-balao{position:fixed;left:0;top:0;z-index:82;display:flex;gap:10px;align-items:flex-start;width:max-content;max-width:min(300px,calc(100vw - 24px));background:#fffdf8;color:#23203a;font:15px/1.4 "Outfit",system-ui,sans-serif;padding:12px 34px 10px 12px;border-radius:18px;box-shadow:0 14px 36px -12px rgba(31,38,96,.45);border:2px solid #23203a;opacity:0;transition:opacity .2s;pointer-events:none}' +
    '.bob-balao.on{opacity:1;pointer-events:auto}' +
    '.bob-balao b{font-family:"Caveat",cursive;font-size:21px;color:#34409a;display:block;line-height:1.05;margin-bottom:2px}' +
    '.bob-balao .acao{display:inline-block;margin-top:8px;background:#f2a93b;color:#23203a;border:0;border-radius:999px;padding:8px 14px;font:500 14px "Outfit",system-ui,sans-serif;text-decoration:none;cursor:pointer}' +
    '.bob-balao .fora{display:block;margin-top:8px;background:none;border:0;padding:4px 0;color:#6b604f;font:12.5px "Outfit",system-ui,sans-serif;text-decoration:underline;cursor:pointer}' +
    '.bob-balao .x{position:absolute;top:2px;right:4px;width:32px;height:32px;border:0;background:none;color:#6b604f;font-size:20px;line-height:1;cursor:pointer}' +
    '.bob-coracao{position:fixed;left:0;top:0;z-index:82;pointer-events:none;color:#e0573a;font-size:20px;animation:bobSobe 1.1s ease-out forwards}' +
    '.bob-estrela{position:fixed;left:0;top:0;z-index:82;pointer-events:none;color:#f2c84b;font-size:16px;text-shadow:0 0 4px rgba(0,0,0,.35)}' +
    '.bob-poeira{position:fixed;left:0;top:0;z-index:79;width:12px;height:12px;border-radius:50%;background:rgba(214,196,160,.85);pointer-events:none;animation:bobPo .7s ease-out forwards}' +
    '@keyframes bobPo{from{opacity:.9;transform:translate(var(--x),var(--y)) scale(.6)}to{opacity:0;transform:translate(calc(var(--x) + var(--dx)),calc(var(--y) + var(--dy))) scale(1.8)}}' +
    '.bob-fala{position:fixed;left:0;top:0;z-index:82;pointer-events:none;background:#fffdf8;color:#23203a;font:600 14px/1.3 "Outfit",system-ui,sans-serif;padding:6px 10px;border-radius:14px;border:2px solid #23203a;opacity:0;transition:opacity .2s;max-width:220px}' +
    '.bob-fala.on{opacity:1}' +
    '@keyframes bobSobe{from{opacity:1;transform:translate(var(--x),var(--y)) scale(.6)}to{opacity:0;transform:translate(calc(var(--x) + var(--dx)),calc(var(--y) - 60px)) scale(1.2)}}';
  document.head.appendChild(css);

  var W = innerWidth, H = innerHeight, CHAO = 8;
  var celular = function () { return W < 640; };
  var escala = function () { return celular() ? 0.72 : 1; };
  function sorte(a, b) { return a + Math.random() * (b - a); }
  function limita(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var G = 2600;

  /* ---------- folhas (carregadas como blob: funcionam em páginas com regras rígidas) ---------- */
  var folhas = {};
  function carrega(k) {
    return fetch(PASTA + CLIPES[k].arq + '?v=9').then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) {
        return new Promise(function (ok, erro) {
          var im = new Image(); im.onload = function () { folhas[k] = im; ok(); }; im.onerror = erro;
          im.src = URL.createObjectURL(b);
          // camada com o texto da bandana do jeito certo (usada quando ele olha para a direita)
          var t = new Image(); t.onload = function () { letras[k] = t; };
          t.src = PASTA + CLIPES[k].arq.replace('.webp', '-t.webp') + '?v=9';
        });
      });
  }
  var letras = {};
  // primeiro o que ele usa para chegar (andar e ficar em pé); sentar e deitar depois
  var pronto = Promise.all([carrega('pe'), carrega('andar')]);
  pronto.then(function () { ['virar', 'pulo', 'aceno', 'sentado', 'deitado'].forEach(function (k) { carrega(k).catch(function () {}); }); });

  /* ---------- quadros: qual quadro de qual vídeo mostrar agora ---------- */
  var NOMES = { andando: 'pe', acenando: 'aceno', sentado: 'sentado', deitado: 'deitado', correndo: 'pe' };
  function mudaPose(c, p) {
    var b = NOMES[p] || 'pe';
    c.quer = b; c.poseNome = p;
    var k = ALTURA * escala();
    c.alt = TAM[b][1] * k; c.larg = TAM[b][0] * k;
  }
  // guarda o quadro que estava na tela para sumir aos poucos por cima do novo
  // (troca de vídeo ou de lado sem "pulo" na imagem)
  function guarda(c, dur) { if (c.ultimo) c.fade = { q: c.ultimo, flip: c.flipV, a: 1, dur: dur || 0.15 }; }

  // no chão: troca de lado sempre com o vídeo de virar (nunca "achatando")
  function viraNoChao(c) {
    return !!folhas.virar && !reduz && c.estado !== 'voando' && c.estado !== 'segurado' && c.estado !== 'agachando' &&
      c.estado !== 'aterrissando' && !(c.estado === 'machucado' && c.tempo > 1.3);
  }
  function querClipe(c) {
    if (c.vira || (viraNoChao(c) && c.lado === -c.flipV && c.clip !== 'andar')) return c.vira ? (c.clip === 'andar' ? 'andar' : 'pe') : 'pe';
    var noAr = c.estado === 'voando' || c.estado === 'segurado';
    if (folhas.pulo && (noAr || c.estado === 'agachando' || c.estado === 'aterrissando')) return 'pulo';
    if (noAr) return 'pe';
    if ((c.estado === 'andando' || c.estado === 'indoPular') && (Math.abs(c.v) > 4 || Math.abs(c.alvo - c.x) > 2)) return 'andar';
    return folhas[c.quer] ? c.quer : 'pe';
  }
  function ritmoAndar(c) {
    // o vídeo de andar acompanha a velocidade (um ciclo de passos a cada
    // ~0,42 da altura do Bob); correndo ele só acelera o mesmo vídeo
    var r = 22 * Math.abs(c.v) / (0.42 * ALTURA * escala());
    return limita(r, c.f < 21 ? 10 : 0, 50);
  }
  function escolheQuadro(c, dt) {
    if (reduz) return { k: folhas.sentado ? 'sentado' : 'pe', i: folhas.sentado ? CLIPES.sentado.laco[0] : 0 };
    var quer = querClipe(c), C = CLIPES[c.clip];
    // virar de lado: toca o vídeo dele girando (no lugar), do lado em que está
    if (c.vira) {
      if (quer === 'pulo' || c.estado === 'segurado' || c.estado === 'voando') { c.vira = null; }
      else {
        c.vira.t += dt * (quer === 'andar' ? (c.correr ? 1.6 : 1.3) : 1);
        var vi = Math.floor(c.vira.t * CLIPES.virar.fps);
        if (vi < CLIPES.virar.n) return { k: 'virar', i: vi };
        // terminou: já está olhando para o outro lado, no quadro comum
        c.ultimo = { k: 'virar', i: CLIPES.virar.n - 1 }; guarda(c, 0.1);
        c.flipV = -c.vira.de; c.vira = null; c.viraFim = 0.25;
        if (quer === 'andar') { c.clip = 'andar'; c.f = 0; } else { c.clip = 'pe'; c.f = 0; c.pp = 1; c.segura = 0.4; }
        return { k: c.clip, i: 0 };
      }
    }
    if (c.viraFim > 0) c.viraFim -= dt;
    if (viraNoChao(c) && !(c.viraFim > 0) && c.lado === -c.flipV && quer !== 'pulo' && (c.clip === 'andar' || c.clip === 'pe')) {
      guarda(c, 0.07); c.vira = { t: 0, de: c.flipV }; c.volta0 = null;
      return { k: 'virar', i: 0 };
    }
    // pegou ou jogou: troca na hora (com o quadro antigo sumindo por cima)
    if (quer === 'pulo' && (c.estado === 'voando' || c.estado === 'segurado') && c.clip !== 'pulo') {
      guarda(c); c.clip = 'pulo'; c.f = NO_AR; C = CLIPES.pulo;
    }
    if (c.clip === quer) c.volta0 = null;
    if (c.clip !== quer) {
      // volta ao quadro comum antes de trocar
      if (c.clip === 'andar') {
        // para de andar: troca suave (o quadro da passada some por cima do em pé)
        guarda(c, 0.08); c.volta0 = null; c.clip = quer; c.f = 0; c.pp = 1; c.segura = 0; C = CLIPES[quer];
        if (quer === 'pulo') c.f = c.estado === 'agachando' ? 0 : NO_AR;
        return { k: c.clip, i: Math.round(c.f) };
      } else {
        // com pressa (vai andar/seguir o mouse, machucado): volta em no máximo ~0,6 s
        var pressa = quer === 'andar' || c.estado === 'machucado';
        if (c.volta0 == null) c.volta0 = c.f;
        c.f -= Math.max(C.volta * (pressa ? 2 : 1), c.volta0 / (pressa ? 0.6 : 1.4)) * dt;
      }
      if (c.f <= 0) { c.volta0 = null; guarda(c, 0.1); c.clip = quer; c.f = 0; c.pp = 1; c.segura = 0; C = CLIPES[quer]; }
      else return { k: c.clip, i: Math.round(c.f) };
    }
    if (c.clip === 'andar') {
      c.f += ritmoAndar(c) * dt;
      if (c.f >= 43) c.f -= 22;
      return { k: 'andar', i: Math.min(42, Math.floor(c.f)) };
    }
    if (c.clip === 'pulo') {
      var alvo = c.estado === 'agachando' ? NO_AR * limita(1 - c.tempo / 0.3, 0, 1)
        : c.estado === 'aterrissando' ? POUSO[0] + (POUSO[1] - POUSO[0]) * limita(1 - c.tempo / 0.3, 0, 1)
        : c.estado === 'voando' && c.vy < -150 ? POUSO[0]   // descendo: já estica as patas para o pouso
        : NO_AR;
      var vel = c.estado === 'voando' ? 30 : 120;
      c.f += limita(alvo - c.f, -vel * dt, vel * dt);
      return { k: 'pulo', i: Math.round(c.f) };
    }
    var lc = C.laco;
    if (c.estado === 'machucado' && C.triste && c.f >= C.ida) { c.f = Math.min(C.triste, c.f + 16 * dt); return { k: c.clip, i: Math.round(c.f) }; }
    if (C.ida && c.f < C.ida && c.pp > 0) c.f += C.fps * (c.estado === 'machucado' ? 2.2 : 1) * dt;  // sentando/deitando aos poucos
    else if (c.segura > 0) c.segura -= dt;                         // pausa: fica quieto, só respira
    else {
      // parado: mexe um pouco, para, mexe de volta (sem ficar em "loop")
      c.f += c.pp * C.fps * (c.clip === 'aceno' ? 1 : 0.7) * dt;
      if (c.f >= lc[1]) { c.f = lc[1]; c.pp = -1; c.segura = c.clip === 'aceno' ? 0.3 : sorte(1.2, 3.5); }
      if (c.f <= lc[0]) { c.f = lc[0]; c.pp = 1; c.segura = c.clip === 'aceno' ? 0.3 : sorte(1.5, 4); }
    }
    return { k: c.clip, i: Math.round(c.f) };
  }

  /* ---------- o Bob ---------- */
  var bob = null, parado = false, escondido = false;
  var mouse = { x: -1e4, y: -1e4, quando: 0, tipo: '' };

  function criaBob() {
    var tela = document.createElement('canvas'); tela.className = 'bob-tela'; tela.setAttribute('aria-hidden', 'true');
    var ctx = tela.getContext('2d');
    if (!ctx) return null;
    var el = document.createElement('button');
    el.type = 'button'; el.className = 'bob-cao';
    el.setAttribute('aria-label', 'Bob, o cachorro da pousada. Clique para falar com ele ou arraste para jogar');
    var sombra = document.createElement('div'); sombra.className = 'bob-sombra';
    document.body.appendChild(sombra); document.body.appendChild(tela); document.body.appendChild(el);
    var c = {
      tela: tela, ctx: ctx, el: el, sombra: sombra,
      x: -200, y: 0, vx: 0, vy: 0, v: 0, ang: 0, vang: 0, lado: 1, flipV: 1,
      estado: 'parado', tempo: 2, alvo: 0, correr: false, ocioso: 'andando',
      clip: 'pe', quer: 'pe', f: 0, pp: 1, ultimo: null, fade: null,
      fase: 0, amasso: 0, feliz: 0, carinho: 0, afago: 0, susto: 0, alegria: 0, sobre: null, pulo: null,
      larg: 100, alt: 140, S: 0
    };
    mudaPose(c, 'andando');
    ligaPega(c);
    return c;
  }

  /* ---------- plataformas ---------- */
  var plats = [], platsEm = 0;
  function listaPlataformas(agora) {
    if (agora - platsEm < 400) return plats;
    platsEm = agora; plats = [];
    document.querySelectorAll(PLATAFORMAS).forEach(function (el) {
      if (el.closest(PROIBIDO)) return;
      var r = el.getBoundingClientRect();
      if (r.width < 70 || r.height < 20 || r.top < 90 || r.top > H - 70 || r.right < 0 || r.left > W) return;
      plats.push(el);
    });
    return plats;
  }
  function topoDe(el) {
    if (!el || !el.isConnected || el.closest(PROIBIDO)) return null;
    var r = el.getBoundingClientRect();
    if (r.width === 0 || r.top < 70 || r.top > H - 30) return null;
    return { y: H - r.top - CHAO, l: Math.max(0, r.left), r: Math.min(W, r.right) };
  }

  /* ---------- balão ---------- */
  var balao = document.createElement('div');
  balao.className = 'bob-balao'; balao.setAttribute('role', 'status');
  document.body.appendChild(balao);
  var balaoAte = 0, falas = 0;
  function irPara(sel) { fechaBalao(); var a = document.querySelector(sel); if (a) a.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth' }); }
  var FALAS = [
    { t: 'Oi! Eu sou o Bob, o cachorro da Pousada Praia Mar.' },
    { t: 'Pode me pegar e me jogar, eu adoro! Se eu cair num botão, fico por lá.' },
    { t: 'Eu passeio pela vila todo dia. Se me encontrar em Caraíva, tira uma foto e marca #bobdecaraiva.', link: ['Ver o Instagram', INSTAGRAM] },
    { t: 'Quer conhecer os quartos? Eu mostro.', se: '#acomodacoes', acao: ['Ver os quartos', function () { irPara('#acomodacoes'); }] },
    { t: 'Vamos ver se tem quarto nas suas datas?', se: '[data-open-booking]', acao: ['Ver datas', function () { fechaBalao(); var b = document.querySelector('[data-open-booking]'); if (b) b.click(); }] },
    { t: 'Passa o mouse em mim devagar. Eu gosto de carinho.' }
  ];
  function mostraBalao(f, seg) {
    balao.textContent = '';
    var corpo = document.createElement('div');
    var b = document.createElement('b'); b.textContent = 'Bob'; corpo.appendChild(b);
    var p = document.createElement('span'); p.textContent = f.t; corpo.appendChild(p);
    if (f.link) { var a = document.createElement('a'); a.className = 'acao'; a.href = f.link[1]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = f.link[0]; corpo.appendChild(document.createElement('br')); corpo.appendChild(a); }
    if (f.acao) { var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'acao'; bt.textContent = f.acao[0]; bt.onclick = f.acao[1]; corpo.appendChild(document.createElement('br')); corpo.appendChild(bt); }
    var fora = document.createElement('button'); fora.type = 'button'; fora.className = 'fora'; fora.textContent = 'Esconder o Bob'; fora.onclick = esconde;
    corpo.appendChild(fora);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Fechar balão'); x.onclick = fechaBalao;
    balao.appendChild(corpo); balao.appendChild(x);
    balao.classList.add('on');
    balaoAte = performance.now() + (seg || 8) * 1000;
  }
  function fechaBalao() { balao.classList.remove('on'); balaoAte = 0; }
  function posBalao(c) {
    if (!balao.classList.contains('on')) return;
    var bw = balao.offsetWidth, bh = balao.offsetHeight;
    var x = Math.max(12, Math.min(W - bw - 12, c.x - bw / 2));
    var topo = H - (CHAO + c.y + c.alt + 12) - bh;
    if (topo < 12) topo = Math.min(H - bh - 12, H - (CHAO + c.y) + 12);
    balao.style.transform = 'translate3d(' + (x | 0) + 'px,' + (topo | 0) + 'px,0)';
  }
  function proximaFala() {
    for (var i = 0; i < FALAS.length; i++) {
      var f = FALAS[(falas + i) % FALAS.length];
      if (!f.se || document.querySelector(f.se)) { falas = (falas + i + 1) % FALAS.length; return f; }
    }
    return FALAS[0];
  }
  function coracao(c) {
    var h = document.createElement('span');
    h.className = 'bob-coracao'; h.textContent = '♥';
    h.style.setProperty('--x', (c.x + (Math.random() - 0.5) * c.larg * 0.5) + 'px');
    h.style.setProperty('--y', (H - CHAO - c.y - c.alt) + 'px');
    h.style.setProperty('--dx', ((Math.random() - 0.5) * 40) + 'px');
    document.body.appendChild(h);
    setTimeout(function () { h.remove(); }, 1200);
  }

  function lim(c) {
    if (c.sobre) { var t = topoDe(c.sobre); if (t) return { min: t.l + c.larg * 0.3, max: t.r - c.larg * 0.3 }; }
    return { min: c.larg / 2 + 4, max: W - c.larg / 2 - (document.getElementById('chatFab') ? 90 : 4) };
  }
  function vaiPara(c, x, correndo) {
    var l = lim(c);
    c.alvo = l.max > l.min ? limita(x, l.min, l.max) : (l.min + l.max) / 2;
    c.correr = !!correndo; c.estado = 'andando';
  }
  function fica(c, s, pose) { c.estado = 'parado'; c.tempo = s; c.ocioso = pose || 'acenando'; c.v = 0; }

  // pulo: primeiro agacha (0,3 s, vídeo de pular), depois sai do chão
  function pula(c, tx, ty, alvoEl) {
    if (reduz || !folhas.pulo || c.estado === 'voando' || c.estado === 'segurado') { lanca(c, tx, ty, alvoEl); return; }
    c.estado = 'agachando'; c.tempo = 0.3; c.v = 0; c.pulaPara = [tx, ty, alvoEl];
    if (Math.abs(tx - c.x) > 20) c.lado = tx > c.x ? 1 : -1;
  }
  function lanca(c, tx, ty, alvoEl) {
    var dh = ty - c.y, apice = Math.max(dh, 0) + sorte(22, 40);
    var vy0 = Math.sqrt(2 * G * apice), t1 = vy0 / G, t2 = Math.sqrt(2 * Math.max(1, apice - dh) / G);
    c.vx = limita((tx - c.x) / (t1 + t2), -1100, 1100);
    c.vy = vy0; c.vang = 0; c.sobre = null; c.pulo = alvoEl || null;
    c.estado = 'voando'; c.amasso = -0.1; c.susto = 0;
    if (Math.abs(c.vx) > 20) c.lado = c.vx > 0 ? 1 : -1;
  }
  function escolhePlataforma(c, agora) {
    var boas = [];
    listaPlataformas(agora).forEach(function (el) {
      if (el === c.sobre) return;
      var t = topoDe(el);
      if (!t || t.r - t.l < c.larg * 0.75) return;
      var dh = t.y - c.y;
      if (dh > 300 || dh < -H) return;
      boas.push({ el: el, t: t });
    });
    return boas.length ? boas[Math.floor(Math.random() * boas.length)] : null;
  }

  /* o botão/título/foto logo abaixo do mouse (para pular lá) */
  function platDoMouse(c, agora) {
    var melhor = null;
    listaPlataformas(agora).forEach(function (el) {
      var t = topoDe(el);
      if (!t || mouse.x < t.l + 10 || mouse.x > t.r - 10 || t.r - t.l < c.larg * 0.75) return;
      var acima = mouse.y - t.y;
      if (acima < -40 || acima > 260 || t.y - c.y > 320) return;
      if (!melhor || t.y > melhor.t.y) melhor = { el: el, t: t };
    });
    return melhor;
  }
  function proximo(c, agora) {
    agora = agora || performance.now();
    c.pulo = null;
    if (reduz) { fica(c, 1e9, 'acenando'); return; }
    var r = Math.random(), l = lim(c), p;
    if (c.sobre) {
      if (r < 0.4) fica(c, sorte(4, 8), Math.random() < 0.6 ? 'deitado' : 'acenando');
      else if (r < 0.55) vaiPara(c, sorte(l.min, l.max), false);
      else if (r < 0.75) { p = escolhePlataforma(c, agora); if (p) pula(c, limita(c.x + sorte(-200, 200), p.t.l + c.larg * 0.35, p.t.r - c.larg * 0.35), p.t.y, p.el); else fica(c, 2, 'acenando'); }
      else pula(c, limita(c.x + sorte(-260, 260), c.larg, W - c.larg), 0, null);
      return;
    }
    if (r < 0.3) vaiPara(c, sorte(l.min, l.max), false);
    else if (r < 0.38) fica(c, sorte(2, 4), 'andando');
    else if (r < 0.48) fica(c, sorte(4, 7), 'acenando');
    else if (r < 0.58) fica(c, sorte(5, 9), 'deitado');
    else if (r < 0.66) vaiPara(c, sorte(l.min, l.max), true);
    else {
      p = escolhePlataforma(c, agora);
      if (!p) { vaiPara(c, sorte(l.min, l.max), false); return; }
      var tx = limita(sorte(p.t.l + c.larg * 0.4, p.t.r - c.larg * 0.4), p.t.l + 10, p.t.r - 10);
      c.estado = 'indoPular'; c.pulo = p.el; c.alvoPulo = tx; c.correr = false;
      c.alvo = limita(tx - Math.sign(tx - c.x || 1) * 150, l.min, l.max);
    }
  }

  /* ---------- segurar e jogar ---------- */
  function ligaPega(c) {
    var rastro = [], moveu = false, off = { x: 0, y: 0 };
    c.el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { c.el.setPointerCapture(e.pointerId); } catch (er) {}
      moveu = false;
      var wx = e.clientX, wy = H - e.clientY;
      off = { x: wx - c.x, y: wy - (CHAO + c.y) };
      rastro = [{ t: performance.now(), x: wx, y: wy }];
      c.segurando = true;
    });
    c.el.addEventListener('pointermove', function (e) {
      if (!c.segurando) return;
      var wx = e.clientX, wy = H - e.clientY, t = performance.now();
      if (!moveu && Math.hypot(wx - rastro[0].x, wy - rastro[0].y) > 6) {
        moveu = true; c.estado = 'segurado'; c.sobre = null; c.pulo = null; c.feliz = 0; c.susto = 1; c.vang = 0; c.gel = 0; c.gelV = 0; c.vxAnt = 0; c.vyAnt = 0;
        mudaPose(c, 'correndo');
        if (balao.classList.contains('on')) fechaBalao();
      }
      if (moveu) {
        c.puxa = { x: wx - off.x * 0.4, y: wy - CHAO - off.y * 0.6 };
        rastro.push({ t: t, x: wx, y: wy });
        while (rastro.length > 2 && t - rastro[0].t > 90) rastro.shift();
      }
    });
    function solta() {
      if (!c.segurando) return;
      c.segurando = false;
      if (!moveu) { clicou(c); return; }
      var a = rastro[0], b = rastro[rastro.length - 1], dt = Math.max(16, b.t - a.t) / 1000;
      c.vx = limita((b.x - a.x) / dt, -3200, 3200);
      c.vy = limita((b.y - a.y) / dt, -3200, 3200);
      c.vang = c.vx * 0.006 + sorte(-1.5, 1.5);
      c.estado = 'voando'; c.susto = 1;
    }
    c.el.addEventListener('pointerup', solta);
    c.el.addEventListener('pointercancel', solta);
    c.el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clicou(c); } });
    c.el.addEventListener('click', function (e) { if (e.detail === 0) clicou(c); });
  }
  function clicou(c) {
    if (balao.classList.contains('on')) { fechaBalao(); return; }
    if (!reduz && c.estado !== 'voando') {
      var el = c.sobre;
      c.estado = 'voando'; c.vy = 420; c.vx = 0; c.vang = 0; c.pulo = el; c.sobre = null; c.amasso = -0.1; c.susto = 0;
    }
    c.feliz = 3;
    mostraBalao(proximaFala(), 9);
  }

  addEventListener('pointermove', function (e) {
    mouse.x = e.clientX; mouse.y = H - e.clientY; mouse.quando = performance.now(); mouse.tipo = e.pointerType;
  }, { passive: true });
  document.addEventListener('pointerleave', function () { mouse.x = -1e4; });

  /* ---------- tombo: jogaram forte e ele caiu ---------- */
  var AIS = ['Aiii! Essa doeu...', 'Ai, ai, ai... minha patinha!', 'Por que fizeram isso comigo?', 'Tô vendo estrelinhas...', 'Ui! Pega leve, eu sou só um cachorrinho!'];
  function machuca(c) {
    c.estado = 'machucado'; c.tempo = 4.2; c.amasso = 0.38; c.susto = 0; c.alegria = 0;
    mudaPose(c, 'deitado');
    poeira(c);
    if (balao.classList.contains('on')) fechaBalao();
    fala(c, AIS[Math.floor(Math.random() * AIS.length)], 2.6);
    estrelas(c, true);
  }
  function poeira(c) {
    for (var i = 0; i < 6; i++) {
      var p = document.createElement('span'); p.className = 'bob-poeira';
      var ang = Math.PI * (i / 5), d = 26 + Math.random() * 20;
      p.style.setProperty('--x', (c.x - 6) + 'px'); p.style.setProperty('--y', (H - CHAO - c.y - 10) + 'px');
      p.style.setProperty('--dx', (Math.cos(ang) * d * 1.6) + 'px'); p.style.setProperty('--dy', (-Math.sin(ang) * d * 0.6) + 'px');
      document.body.appendChild(p); setTimeout(function (el) { return function () { el.remove(); }; }(p), 700);
    }
  }
  var falaEl = document.createElement('div'); falaEl.className = 'bob-fala'; document.body.appendChild(falaEl);
  var falaAte = 0;
  function fala(c, txt, seg) { falaEl.textContent = txt; falaEl.classList.add('on'); falaAte = performance.now() + seg * 1000; }
  var estrelasEl = [];
  function estrelas(c, liga) {
    if (liga && !estrelasEl.length) {
      for (var i = 0; i < 3; i++) { var e = document.createElement('span'); e.className = 'bob-estrela'; e.textContent = i === 1 ? '★' : '✦'; document.body.appendChild(e); estrelasEl.push(e); }
    }
    if (!liga) { estrelasEl.forEach(function (e) { e.remove(); }); estrelasEl = []; }
  }
  function posTombo(c, agora) {
    var FHd = ALTURA * escala(), FWd = FHd * QW / QH;
    var cx = c.x + 0.06 * FWd * c.lado, cy = H - CHAO - c.y - 0.78 * FHd;
    estrelasEl.forEach(function (e, i) {
      var a = agora / 260 + i * 2.09;
      e.style.transform = 'translate3d(' + (cx + Math.cos(a) * 26 - 7).toFixed(1) + 'px,' + (cy + Math.sin(a) * 8 - 8).toFixed(1) + 'px,0) scale(' + (0.8 + 0.25 * Math.sin(a)).toFixed(2) + ')';
    });
    if (falaEl.classList.contains('on')) {
      if (agora > falaAte) falaEl.classList.remove('on');
      var fw = falaEl.offsetWidth, fh = falaEl.offsetHeight;
      falaEl.style.transform = 'translate3d(' + Math.max(8, Math.min(W - fw - 8, c.x - fw / 2)) + 'px,' + Math.max(8, cy - 30 - fh) + 'px,0)';
    }
  }

  /* ---------- física ---------- */
  function aterrissa(c, el) {
    var forte = c.susto > 0.3 && (c.impacto || 0) > 1100 && !reduz;
    c.impacto = 0;
    c.vy = 0; c.vx = 0; c.vang = 0; c.v = 0; c.sobre = el || null;
    if (forte) { machuca(c); return; }
    c.estado = 'aterrissando'; c.tempo = 0.3; c.amasso = 0.22;
    c.alegria = c.susto > 0.3 ? 1.4 : 0.6; c.susto = 0;
  }
  function voa(c, dt, agora) {
    var antesY = c.y;
    c.vy -= G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.ang += c.vang * dt;
    // pulo de verdade (não jogado): inclina o corpo, focinho para cima na subida e para baixo na descida
    if (c.vang === 0) c.ang += (-c.lado * limita(c.vy * 0.0004, -0.22, 0.22) - c.ang) * Math.min(1, dt * 10);
    var minX = c.larg / 2, maxX = W - c.larg / 2;
    if (c.x < minX) { c.x = minX; c.vx = Math.abs(c.vx) * 0.55; c.vang *= -0.7; }
    if (c.x > maxX) { c.x = maxX; c.vx = -Math.abs(c.vx) * 0.55; c.vang *= -0.7; }
    var teto = H - CHAO - c.alt - 10;
    if (c.y > teto) { c.y = teto; c.vy = -Math.abs(c.vy) * 0.4; }
    if (c.vy < 0) {
      var lista = c.pulo ? [c.pulo].concat(listaPlataformas(agora)) : listaPlataformas(agora);
      for (var i = 0; i < lista.length; i++) {
        var t = topoDe(lista[i]);
        if (!t || c.x < t.l + 8 || c.x > t.r - 8) continue;
        if (antesY >= t.y - 2 && c.y <= t.y) {
          c.y = t.y;
          if (c.vy < -900) { c.vy = -c.vy * 0.3; c.vx *= 0.6; c.vang *= 0.4; c.amasso = 0.25; return; }
          aterrissa(c, lista[i]); return;
        }
      }
    }
    if (c.y <= 0) {
      c.y = 0;
      c.impacto = Math.max(c.impacto || 0, -c.vy);
      if (c.vy < -520) { c.vy = -c.vy * 0.38; c.vx *= 0.7; c.vang = c.vang * 0.5 + sorte(-2, 2); c.amasso = 0.25; }
      else aterrissa(c, null);
    }
  }
  function anda(c, dt) {
    mudaPose(c, 'andando');
    var vmax = (c.manca > 0 ? 38 : c.correr ? 230 : 80) * escala();
    var acel = c.correr ? 650 : 260;
    var d = c.alvo - c.x, dir = Math.sign(d) || 1;
    var freio = (c.v * c.v) / (2 * acel);
    var quer = Math.abs(d) <= freio + 1 ? 0 : dir * vmax;
    if (Math.sign(c.v) !== 0 && Math.sign(quer) !== Math.sign(c.v) && Math.abs(c.v) > 6) quer = 0;
    var dv = quer - c.v;
    c.v += Math.sign(dv) * Math.min(Math.abs(dv), acel * dt);
    if (Math.abs(c.v) < 6 && quer !== 0) c.lado = dir; else if (Math.abs(c.v) >= 6) c.lado = Math.sign(c.v);
    // ainda sentado/deitado: primeiro levanta, depois anda
    // vai virar: primeiro vira no lugar, depois anda (não anda de ré)
    if (c.clip !== 'andar' || c.vira || (viraNoChao(c) && c.lado === -c.flipV)) { c.v = 0; return false; }
    c.x += c.v * dt;
    var vel = Math.abs(c.v);
    if (vel >= 8) mudaPose(c, 'andando');
    // a passada acompanha a velocidade: a pata no chão anda para trás na mesma
    // velocidade em que o corpo vai para a frente (não escorrega)
    var passo = 2 * (c.correr ? 0.34 : 0.3) * 0.3 * c.alt / (c.correr ? 0.5 : 0.64);
    c.fase += vel * dt / passo * Math.PI * 2;
    return Math.abs(c.alvo - c.x) < 2 && vel < 8;
  }

  /* ---------- comportamento ---------- */
  function atualiza(c, dt, agora) {
    var perto = mouse.tipo === 'mouse' && agora - mouse.quando < 4000;
    var dx = mouse.x - c.x, dy = mouse.y - (CHAO + c.y + c.alt * 0.75);
    var dist = Math.hypot(dx, dy);
    c.afago = 0;

    if (c.estado === 'segurado') {
      var p = c.puxa || { x: c.x, y: c.y };
      var nx = c.x + (p.x - c.x) * Math.min(1, dt * 18), ny = c.y + (p.y - c.y) * Math.min(1, dt * 18);
      var vx = (nx - c.x) / dt, vyy = (Math.max(0, ny) - c.y) / dt;
      var ax = (vx - (c.vxAnt || 0)) / dt, ay = (vyy - (c.vyAnt || 0)) / dt;
      c.vxAnt = vx; c.vyAnt = vyy;
      c.x = nx; c.y = Math.max(0, ny);
      // pendurado e molinho: o corpo balança atrasado em relação à mão e volta devagar
      c.vang += (limita(ax, -12000, 12000) * 0.0035 - 38 * c.ang - 3.2 * c.vang) * dt;
      c.ang = limita(c.ang + c.vang * dt, -0.95, 0.95);
      c.gelV = (c.gelV || 0) + (limita(ay, -12000, 12000) * 0.003 - 140 * (c.gel || 0) - 7 * (c.gelV || 0)) * dt;
      c.gel = limita((c.gel || 0) + c.gelV * dt, -0.16, 0.16);
      if (Math.abs(vx) > 40) c.lado = vx > 0 ? 1 : -1;
      c.fase += dt * 16; // pedala no ar
      c.vy = ny > c.y ? 0 : c.vy;
    } else if (c.estado === 'voando') {
      mudaPose(c, 'correndo');
      voa(c, dt, agora);
    } else {
      var a = ((c.ang + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      c.ang = a * Math.max(0, 1 - dt * 12);
      if (c.sobre) {
        var t = topoDe(c.sobre);
        if (!t || c.x < t.l - 4 || c.x > t.r + 4) { c.sobre = null; c.estado = 'voando'; c.vx = c.v * 0.8; c.vy = 0; c.v = 0; }
        else c.y = t.y;
      } else c.y = 0;

      if (c.estado === 'machucado') {
        c.tempo -= dt;
        if (c.tempo > 1.3) mudaPose(c, 'deitado');
        else {
          estrelas(c, false);
          if (c.tempo > 0) mudaPose(c, 'andando');
          else { c.manca = 2.6; vaiPara(c, c.x + c.lado * sorte(70, 120), false); fala(c, 'Tô bem... acho.', 1.8); }
        }
      } else if (c.estado === 'agachando') {
        if (c.clip === 'pulo' || !folhas.pulo) c.tempo -= dt;
        if (c.tempo <= 0) { var pp = c.pulaPara; lanca(c, pp[0], pp[1], pp[2]); }
      } else if (c.estado === 'aterrissando') {
        mudaPose(c, 'andando');
        c.tempo -= dt;
        if (c.tempo <= 0) { c.estado = 'alegre'; c.tempo = 1.1; c.feliz = 3; }
      } else if (c.estado === 'alegre') {
        mudaPose(c, 'andando');
        c.tempo -= dt;
        if (c.tempo <= 0) { if (c.sobre) fica(c, sorte(4, 7), Math.random() < 0.6 ? 'deitado' : 'acenando'); else proximo(c, agora); }
      } else if (c.estado === 'andando') {
        if (anda(c, dt)) { if (Math.random() < 0.5 && !reduz) fica(c, sorte(0.8, 2), 'andando'); else proximo(c, agora); }
      } else if (c.estado === 'indoPular') {
        var ok = anda(c, dt), tp = topoDe(c.pulo);
        if (!tp) proximo(c, agora);
        else if (ok) pula(c, limita(c.alvoPulo, tp.l + c.larg * 0.35, tp.r - c.larg * 0.35), tp.y, c.pulo);
      } else if (c.estado === 'parado') {
        mudaPose(c, c.ocioso);
        c.tempo -= dt;
        // vira para o lado do mouse quando ele fica atrás
        if (perto && dist < 450 && !(c.afagoAte > agora) && Math.abs(dx) > c.larg * 0.6 && Math.sign(dx) !== c.lado) c.lado = Math.sign(dx);
        // o mouse chegou perto: ele acena
        if (perto && dist < 240 && agora - mouse.quando < 600 && agora - (c.acenouEm || 0) > 9000 && c.ocioso !== 'acenando' && c.ocioso !== 'sentado') { c.acenouEm = agora; fica(c, 3.5, 'acenando'); c.feliz = 3; }
        if (c.tempo <= 0) proximo(c, agora);
      }
      // segue o mouse pela página: anda (ou trota, se estiver longe) até perto
      // dele; se o mouse para em cima de um botão, título ou foto, ele pula lá
      var segue = perto && !reduz && agora - mouse.quando < 3000 && mouse.y > 0 && mouse.x > 0 && mouse.x < W;
      if (segue && (c.estado === 'parado' || c.estado === 'andando')) {
        if (Math.abs(dx) > c.larg * 0.75) {
          var l2 = lim(c), alvoM = mouse.x - Math.sign(dx) * c.larg * 0.6;
          if (c.sobre && (alvoM < l2.min - 20 || alvoM > l2.max + 20) && Math.abs(dx) > 160) {
            // o mouse saiu de cima do lugar onde ele está: desce e vai atrás
            pula(c, limita(alvoM, c.larg, W - c.larg), 0, null);
          } else {
            vaiPara(c, alvoM, Math.abs(dx) > 260);
          }
          c.feliz = Math.max(c.feliz, 1.2);
        }
        if (agora - mouse.quando > 700 && agora - (c.pulouMouse || 0) > 2500 && c.estado === 'parado') {
          var lugar = platDoMouse(c, agora);
          if (lugar && lugar.el !== c.sobre) { c.pulouMouse = agora; pula(c, limita(mouse.x, lugar.t.l + c.larg * 0.35, lugar.t.r - c.larg * 0.35), lugar.t.y, lugar.el); }
        }
      }
      // carinho: mouse passando devagar por cima dele
      if (perto && Math.abs(dx) < c.larg * 0.5 && mouse.y > CHAO + c.y && mouse.y < CHAO + c.y + c.alt * 1.05 && agora - mouse.quando < 160) {
        c.carinho += dt; c.afagoAte = agora + 600;
        if (c.estado === 'machucado') c.tempo = Math.min(c.tempo, 1.5);
        if ((c.estado === 'andando' || c.estado === 'indoPular') && !(c.manca > 0)) fica(c, 3, 'sentado');
        if (c.estado === 'parado') c.tempo = Math.max(c.tempo, 2);
        c.feliz = 3;
        if (c.carinho > 0.4) { c.carinho = 0; coracao(c); }
      }
      if (c.afagoAte > agora && c.estado === 'parado') c.afago = 1;
    }
    c.manca = Math.max(0, (c.manca || 0) - (c.estado === 'andando' || c.estado === 'parado' ? dt : 0));
    posTombo(c, agora);
    c.feliz = Math.max(0, c.feliz - dt);
    c.susto = Math.max(0, c.susto - (c.estado === 'voando' || c.estado === 'segurado' ? 0 : dt * 3));
    c.alegria = Math.max(0, c.alegria - dt);
    desenha(c, dt, agora);
  }

  /* ---------- desenho ---------- */
  function pinta(c, q, flip, alfa, sx, sy, ty, FHd) {
    var im = folhas[q.k]; if (!im) return;
    var ctx = c.ctx, S = c.S, FWd = FHd * QW / QH, meio = FHd * 0.45;
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.translate(S / 2, S / 2 + ty);         // meio do corpo
    ctx.rotate(c.ang);
    ctx.translate(0, meio);                   // pés
    ctx.scale(-flip * sx, sy);              // nos vídeos ele olha para a esquerda
    ctx.drawImage(im, (q.i % COLS) * QW, Math.floor(q.i / COLS) * QH, QW, QH, -(CLIPES[q.k].meio || MEIO_X) * FWd, -PE_Y * FHd, FWd, FHd);
    // espelhado, o texto ficaria ao contrário: a camada de letras corrige
    var lt = flip > 0.5 && letras[q.k];
    if (lt) ctx.drawImage(lt, (q.i % COLS) * QW, Math.floor(q.i / COLS) * QH, QW, QH, -(CLIPES[q.k].meio || MEIO_X) * FWd, -PE_Y * FHd, FWd, FHd);
    ctx.restore();
  }
  function desenha(c, dt, agora) {
    var FHd = ALTURA * escala();
    var S = Math.ceil(FHd * 1.9);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (S !== c.S) {
      c.S = S;
      c.tela.width = Math.round(S * dpr); c.tela.height = Math.round(S * dpr);
      c.tela.style.width = S + 'px'; c.tela.style.height = S + 'px';
    }
    var q = escolheQuadro(c, dt);
    // trocou de vídeo ou de lado: o quadro antigo some aos poucos por cima
    // virar: o Bob "gira" achatando de lado (rápido)
    if (!c.vira && (!viraNoChao(c) || Math.abs(c.flipV) < 1)) {
      c.flipV += (c.lado - c.flipV) * Math.min(1, dt * 16);
      if (Math.abs(c.flipV - c.lado) < 0.01) c.flipV = c.lado;
    }
    c.ultimo = q;

    var sy = 1, sx = 1, ty = 0, tx = 0;
    if (c.segura > 0) sy *= 1 + Math.sin(agora / 420) * 0.012;      // respira
    if (c.estado === 'machucado' && c.tempo > 1.3 && c.tempo < 3.4) tx = Math.sin(agora / 28) * 0.9;  // treme
    if (c.manca > 0 && c.clip === 'andar') { var mp = Math.sin(c.f / 22 * Math.PI * 4); ty -= Math.max(0, mp) * 4 * escala(); c.ang = mp * 0.05; }
    if (c.estado === 'alegre') ty -= Math.max(0, Math.sin((1.1 - c.tempo) * 9)) * 10 * escala() * Math.min(1, c.tempo * 2);
    c.amasso += (0 - c.amasso) * Math.min(1, dt * 9);
    sy *= 1 - c.amasso; sx *= 1 + c.amasso * 0.8;
    if (c.estado === 'segurado') {
      sy *= 1 + (c.gel || 0) + Math.sin(agora / 230) * 0.015; sx *= 1 - (c.gel || 0) * 0.6;
      tx += Math.sin(agora / 380) * 1.2 * escala();
    }
    if (c.estado === 'voando') { var st = limita(-c.vy / 2500, -0.12, 0.12); sy *= 1 + Math.abs(st); sx *= 1 - Math.abs(st) * 0.6; }

    var chaoTela = H - CHAO - c.y;
    var left = c.x + tx - S / 2, top = chaoTela - FHd * 0.45 - S / 2;
    c.tela.style.transform = 'translate3d(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px,0)';
    var ctx = c.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.imageSmoothingQuality = 'high';
    var fx = Math.abs(c.flipV) < 0.08 ? (c.flipV < 0 ? -0.08 : 0.08) : c.flipV;
    pinta(c, q, fx, 1, sx, sy, ty, FHd);
    if (c.fade) {
      c.fade.a -= dt / c.fade.dur;
      if (c.fade.a <= 0) c.fade = null;
      else pinta(c, c.fade.q, c.fade.flip, c.fade.a * c.fade.a * (3 - 2 * c.fade.a), sx, sy, ty, FHd);
    }

    // área de pegar (sentado/deitado o corpo fica um pouco para trás)
    var desl = -(c.clip === 'pe' || c.clip === 'andar' || c.clip === 'pulo' ? 0 : 0.13 * FHd) * c.lado;
    var bw = Math.max(48, c.larg * 0.9), bh = Math.max(48, c.alt * 0.95);
    c.el.style.width = bw + 'px'; c.el.style.height = bh + 'px';
    c.el.style.transform = 'translate3d(' + ((c.x + desl - bw / 2) | 0) + 'px,' + ((chaoTela - bh) | 0) + 'px,0)';
    // sombra no chão ou na plataforma embaixo
    var chaoY = 0;
    if (c.sobre) chaoY = c.y;
    else if (c.estado === 'voando' || c.estado === 'segurado') {
      listaPlataformas(agora).forEach(function (el) { var t = topoDe(el); if (t && t.y <= c.y + 1 && c.x > t.l && c.x < t.r && t.y > chaoY) chaoY = t.y; });
    }
    var alt = Math.max(0, c.y - chaoY - ty), s = Math.max(0.25, 1 - alt / 500);
    var sw = c.larg * 1.05 * s, sh = Math.max(6, c.larg * 0.16 * s);
    c.sombra.style.width = sw + 'px'; c.sombra.style.height = sh + 'px';
    c.sombra.style.opacity = s.toFixed(2);
    c.sombra.style.transform = 'translate3d(' + ((c.x + desl * 0.6 - sw / 2) | 0) + 'px,' + ((H - CHAO - chaoY - sh / 2) | 0) + 'px,0)';
  }

  /* ---------- quando esconder ---------- */
  function deveEsconder() {
    if (document.body.classList.contains('lock')) return true;
    var ck = document.getElementById('avisoCookies');
    if (ck && ck.getClientRects().length) return true;  // offsetParent não serve: o aviso é position:fixed
    var lb = document.querySelector('.lightbox');
    if (lb && lb.getClientRects().length) return true;
    var chat = document.getElementById('chatPanel');
    if (chat && !chat.hidden && celular()) return true;
    return false;
  }
  function esconde() {
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
    parado = true; fechaBalao();
    if (bob) { bob.el.remove(); bob.sombra.remove(); bob.tela.remove(); }
    balao.remove(); falaEl.remove(); estrelas(null, false);
  }

  /* ---------- laço ---------- */
  var antes = performance.now();
  function quadro(agora) {
    if (parado) return;
    requestAnimationFrame(quadro);
    var dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    if (document.hidden) return;
    var e = deveEsconder();
    if (e !== escondido) {
      escondido = e;
      [balao, falaEl, bob.el, bob.sombra, bob.tela].concat(estrelasEl).forEach(function (x) { x.classList.toggle('bob-oculto', e); });
    }
    if (escondido) return;
    atualiza(bob, dt, agora);
    if (balaoAte && agora > balaoAte) fechaBalao();
    posBalao(bob);
  }

  addEventListener('resize', function () { W = innerWidth; H = innerHeight; });
  pronto.then(function () {
    bob = criaBob();
    if (!bob) { balao.remove(); return; }
    var primeira = true;
    try { primeira = !sessionStorage.getItem('bob-ola'); sessionStorage.setItem('bob-ola', '1'); } catch (e) {}
    if (reduz) { bob.x = 90; fica(bob, 1e9, 'acenando'); }
    else { bob.x = -bob.larg; vaiPara(bob, sorte(160, Math.min(380, W * 0.45)), false); }
    // só dá oi quando está visível (espera o aviso de cookies fechar)
    setTimeout(function ola() {
      if (!primeira || parado) return;
      if (escondido) { setTimeout(ola, 2500); return; }
      mostraBalao(FALAS[0], 6); falas = 1;
    }, reduz ? 1500 : 4000);
    requestAnimationFrame(function (t) { antes = t; quadro(t); });
  }).catch(function () { balao.remove(); });
})();
