/* OS JOGOS da página de vendas: procurar, medir e revelar.
   Cada um sai de uma resposta do pedido. As pessoas são inventadas.
   As artes vêm de fontes3d/geladeira.py e fontes3d/cidade.py. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const secao = $('#jogos'), vidraca = $('.vidraca'), fim = $('#fim-jogo'), festa = $('#festa');
  let atual = 'chave';

  /* ---------- dedo que mostra onde tocar, até a pessoa tocar ---------- */
  const dedo = $('#dedo'), jogou = {};
  let gesto = null;
  const escondeDedo = () => { gesto?.cancel(); gesto = null; };
  // pontos em [x, y] de 0 a 1, dentro da área do jogo; toque: aperta e solta no lugar
  const mostraDedo = (arena, pontos, toque, tempo = 1900) => {
    escondeDedo();
    if (calmo || jogou[atual] || secao.dataset.jogo !== atual) return;
    const r = arena.getBoundingClientRect(), v = vidraca.getBoundingClientRect(), k = dedo.clientWidth / 64;
    const em = ([x, y]) => `translate(${r.left - v.left + r.width * x - 24 * k}px,${r.top - v.top + r.height * y - 14 * k}px)`;
    const quadros = toque
      ? [{ transform: em(pontos[0]) + ' translate(18px,26px)', opacity: 0 }, { transform: em(pontos[0]), opacity: 1, offset: .3 }, { transform: em(pontos[0]) + ' scale(.86)', opacity: 1, offset: .45 }, { transform: em(pontos[0]), opacity: 1, offset: .6 }, { transform: em(pontos[0]) + ' translate(8px,10px)', opacity: 0 }]
      : [{ transform: em(pontos[0]), opacity: 0 }, ...pontos.map((p, i) => ({ transform: em(p), opacity: 1, offset: .12 + .72 * i / (pontos.length - 1) })), { transform: em(pontos[pontos.length - 1]), opacity: 0 }];
    gesto = dedo.animate(quadros, { duration: tempo, iterations: Infinity, easing: 'ease-in-out' });
  };
  const comecou = () => { jogou[atual] = true; escondeDedo(); };

  /* ---------- final de cada jogo ---------- */
  const CORES = ['#FFC02E', '#E0392B', '#FFEDAB', '#4B5DC9', '#FFFDF6'];
  const comemora = () => {
    if (calmo) return;
    const h = vidraca.clientHeight;
    for (let i = 0; i < 46; i++) {
      const p = document.createElement('i'), a = Math.random() * Math.PI * 2, f = 70 + Math.random() * 130, x = Math.cos(a) * f, y = Math.sin(a) * f - 60, g = Math.random() * 720 - 360, cai = `translate(${x * 1.2}px,${y + h * .35}px) rotate(${g * 1.8}deg)`;
      p.style.background = CORES[i % CORES.length];
      if (i % 3 === 0) p.style.borderRadius = '50%', p.style.height = '.6rem';
      festa.append(p);
      p.animate([{ transform: 'translate(-50%,-50%) scale(.3)', easing: 'cubic-bezier(.1,.8,.4,1)' }, { transform: `translate(${x}px,${y}px) rotate(${g}deg)`, opacity: 1, offset: .3, easing: 'ease-in' }, { transform: cai, opacity: 1, offset: .75 }, { transform: `translate(${x * 1.35}px,${y + h * .6}px) rotate(${g * 2.4}deg)`, opacity: 0 }], { duration: 1700 + Math.random() * 900, fill: 'both' }).finished.then(() => p.remove(), () => p.remove());
    }
  };
  let relogioFim;
  const acaba = (texto, espera = 1300) => {
    comemora();
    clearTimeout(relogioFim);
    relogioFim = setTimeout(() => { $('#fim-texto').textContent = texto; fim.hidden = false; }, calmo ? 0 : espera);
  };
  const JOGOS = {};
  const recomeca = () => { clearTimeout(relogioFim); fim.hidden = true; festa.replaceChildren(); escondeDedo(); JOGOS[atual].comeca(); };
  $('#de-novo').addEventListener('click', () => { recomeca(); $('.painel:not([hidden]) button')?.focus({ preventScroll: true }); });

  /* ---------- trocar de história ---------- */
  const abas = $$('.manias [role=tab]');
  let naTela = false;
  const abre = (aba, foco) => {
    if (foco) aba.focus();
    if (aba.dataset.jogo === atual) return;
    JOGOS[atual].sai?.();
    atual = secao.dataset.jogo = aba.dataset.jogo;
    $('#frase').textContent = $('b', aba).textContent;
    abas.forEach(a => {
      const on = a === aba;
      a.setAttribute('aria-selected', on);
      a.tabIndex = on ? 0 : -1;
      document.getElementById(a.getAttribute('aria-controls')).hidden = !on;
    });
    recomeca();
  };
  abas.forEach((a, i) => {
    a.addEventListener('click', () => abre(a));
    a.addEventListener('keydown', e => {
      const p = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (p) { e.preventDefault(); abre(abas[(i + p + abas.length) % abas.length], true); }
    });
  });

  /* ---------- procurar: a chave na geladeira ---------- */
  // s: contorno do item na arte de 720 x 1240; f: o mesmo com a sombra
  const RECORTES = {"leite":{"s":[42,134,210,393],"f":[15,114,235,394]},"suco":{"s":[287,115,413,393],"f":[275,114,439,416]},"ovos":{"s":[461,300,682,393],"f":[460,290,709,417]},"queijo":{"s":[20,630,312,770],"f":[12,604,339,772]},"sorvete":{"s":[373,581,656,770],"f":[368,556,684,772]},"alface":{"s":[60,928,318,1148],"f":[33,904,344,1169]},"tomates":{"s":[381,997,678,1148],"f":[358,976,704,1169]},"chave":{"s":[194,589,477,707],"f":[192,587,479,709]}};
  const ITENS = {
    leite: ['o leite', 'Leite. Vencido, mas leite.'], suco: ['o suco', 'Suco. Só o suco.'], ovos: ['os ovos', 'Ovos. Conferi os seis.'],
    queijo: ['o queijo', 'Queijo. Esse ela não perde.'], sorvete: ['o sorvete', 'Sorvete? É feijão.'],
    alface: ['a alface', 'Alface. Comprada com esperança.'], tomates: ['os tomates', 'Tomate. Nada aqui.']
  };
  const geladeira = $('#geladeira'), falaG = $('#fala-geladeira'), chave = $('#chave'), tentativas = $('#tentativas'), porta = $('#porta');
  let escondida = 'sorvete', conta = 0, achou = false;
  const pct = (v, t) => v / t * 100 + '%';
  for (const [nome, { s, f }] of Object.entries(RECORTES)) {
    if (nome === 'chave') continue;
    const b = document.createElement('button'), img = new Image(), w = s[2] - s[0], h = s[3] - s[1];
    b.type = 'button'; b.className = 'item'; b.dataset.item = nome;
    b.setAttribute('aria-label', `Olhar atrás d${ITENS[nome][0]}`);
    Object.assign(b.style, { left: pct(s[0], 720), top: pct(s[1], 1240), width: pct(w, 720), height: pct(h, 1240) });
    img.alt = ''; img.loading = 'lazy'; img.src = `imagens/jogos/${nome}.webp`;
    Object.assign(img.style, { left: pct(f[0] - s[0], w), top: pct(f[1] - s[1], h), width: pct(f[2] - f[0], w), height: pct(f[3] - f[1], h) });
    b.append(img);
    b.addEventListener('click', () => procura(nome, b));
    $('#itens').append(b);
  }
  const procura = (nome, b) => {
    if (achou) return;
    comecou();
    conta++;
    tentativas.textContent = conta === 1 ? '1 tentativa' : `${conta} tentativas`;
    if (nome !== escondida) {
      falaG.textContent = ITENS[nome][1];
      if (!calmo) b.animate([{ transform: 'none' }, { transform: 'translateY(-11%) rotate(-5deg)', offset: .3 }, { transform: 'translateY(-9%) rotate(5deg)', offset: .55 }, { transform: 'none', offset: .8 }, { transform: 'scale(1.04,.96)', offset: .9 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
      return;
    }
    achou = true;
    falaG.textContent = nome === 'sorvete' ? 'Achou! Atrás do sorvete, que é feijão.' : `Achou! Atrás d${ITENS[nome][0]}.`;
    const s = RECORTES[nome].s, cx = (s[0] + s[2]) / 1440, cy = (s[1] + s[3]) / 2480, lado = cx > .5 ? 1 : -1;
    const A = geladeira.clientWidth, H = geladeira.clientHeight, em = (x, y, k) => `translate(${x * A - chave.clientWidth / 2}px,${y * H - chave.clientHeight / 2}px) scale(${k})`;
    chave.style.left = chave.style.top = 0;
    b.animate([{ transform: 'none' }, { transform: `translate(${lado * 24}%,-22%) rotate(${lado * 15}deg)` }], { duration: calmo ? 0 : 480, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'forwards' });
    chave.animate([{ transform: em(cx, cy, .4), opacity: 0 }, { transform: em(cx, cy - .03, .6), opacity: 1, offset: .3 }, { transform: em(.5, .4, 1.55) + ' rotate(-14deg)', opacity: 1, offset: .75 }, { transform: em(.5, .4, 1.45), opacity: 1 }], { duration: calmo ? 0 : 1100, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
    acaba(conta === 1 ? 'De primeira! Agora imagina um jogo com a mania de quem você ama.' : `Achou em ${conta} tentativas. Agora imagina um jogo com a mania de quem você ama.`, 1700);
  };
  let abrindo;
  const abreGeladeira = () => {
    clearTimeout(abrindo);
    geladeira.classList.add('aberta');
    porta.tabIndex = -1;
    abrindo = setTimeout(() => mostraDedo(geladeira, [[.36, .25]], true), 1500);
  };
  porta.addEventListener('click', abreGeladeira);
  JOGOS.chave = {
    comeca() {
      if (achou) escondida = Object.keys(ITENS).filter(n => n !== escondida)[Math.floor(Math.random() * 6)];
      achou = false; conta = 0;
      tentativas.textContent = '';
      falaG.textContent = 'Joga aqui: acha a chave da Nina.';
      $$('.item', geladeira).forEach(i => i.getAnimations().forEach(a => a.cancel()));
      chave.getAnimations().forEach(a => a.cancel());
      this.chega();
    },
    chega() { clearTimeout(abrindo); if (naTela) abrindo = setTimeout(abreGeladeira, geladeira.classList.contains('aberta') ? 0 : 900); },
    sai() { clearTimeout(abrindo); }
  };

  /* ---------- medir: o pai que já tá chegando ---------- */
  // cada ponto: x e y na arte, e para que lado o carro aponta, em graus
  const RUA = [[165.0,1124.0,90],[165.0,1111.6,90],[165.0,1099.3,90],[165.0,1086.9,90],[165.0,1074.5,90],[165.0,1062.2,89],[165.6,1048.2,81],[170.7,1033.0,68],[180.5,1019.5,53],[194.3,1008.4,38],[211.3,1000.6,22],[230.2,996.5,9],[247.4,996.0,1],[262.3,996.0,0],[277.1,996.0,0],[291.9,996.0,0],[306.8,996.0,0],[321.6,996.0,0],[336.5,996.0,0],[351.3,996.0,0],[366.1,996.0,0],[381.0,996.0,0],[395.8,996.0,0],[410.6,996.0,0],[425.5,996.0,0],[440.3,996.0,0],[455.2,996.0,0],[470.0,996.0,4],[489.4,994.0,15],[507.5,988.0,30],[523.0,978.4,45],[535.0,966.0,60],[542.4,951.5,75],[545.0,936.0,86],[545.0,924.2,90],[545.0,912.4,90],[545.0,900.6,90],[545.0,888.8,90],[545.0,877.1,90],[545.0,865.3,90],[545.0,853.5,90],[545.0,841.7,90],[545.0,829.9,91],[544.4,816.2,99],[539.3,801.0,113],[529.5,787.5,127],[515.7,776.4,143],[498.7,768.6,157],[479.8,764.5,171],[462.6,764.0,179],[447.8,764.0,180],[432.9,764.0,180],[418.1,764.0,180],[403.3,764.0,180],[388.4,764.0,180],[373.6,764.0,180],[358.8,764.0,180],[344.0,764.0,180],[329.1,764.0,180],[314.3,764.0,180],[299.5,764.0,180],[284.7,764.0,180],[269.8,764.0,180],[255.0,764.0,176],[235.6,762.0,165],[217.5,756.0,150],[202.0,746.4,135],[190.0,734.0,120],[182.6,719.5,105],[180.0,704.0,94],[180.0,692.2,90],[180.0,680.3,90],[180.0,668.5,90],[180.0,656.7,90],[180.0,644.9,90],[180.0,633.0,90],[180.0,621.2,90],[180.0,609.4,90],[180.0,597.6,90],[180.0,585.7,90],[180.0,573.9,89],[180.6,560.2,81],[185.7,545.0,68],[195.5,531.5,53],[209.3,520.4,37],[226.3,512.6,23],[245.2,508.5,9],[262.5,508.0,1],[277.5,508.0,0],[292.5,508.0,0],[307.5,508.0,0],[322.5,508.0,0],[337.5,508.0,0],[352.5,508.0,0],[367.5,508.0,0],[382.5,508.0,0],[397.5,508.0,0],[412.5,508.0,0],[427.5,508.0,0],[442.5,508.0,0],[457.5,508.0,1],[474.8,507.5,9],[493.7,503.4,22],[510.7,495.6,37],[524.5,484.5,53],[534.3,471.0,68],[539.4,455.8,81],[540.0,441.9,89],[540.0,429.7,90],[540.0,417.5,90],[540.0,405.3,90],[540.0,393.1,90],[540.0,381.0,90],[540.0,368.8,90],[540.0,356.6,90],[540.0,344.4,90],[540.0,332.2,90],[540.0,320.0,94],[537.4,304.5,105],[530.0,290.0,120],[518.0,277.6,135],[502.5,268.0,150],[484.4,262.0,165],[465.0,260.0,176],[450.0,260.0,180],[435.0,260.0,180],[420.0,260.0,180],[405.0,260.0,180],[390.0,260.0,180],[375.0,260.0,180],[360.0,260.0,180],[345.0,260.0,180],[330.0,260.0,180]];
  const arenaRua = $('#rua'), carro = $('#carro'), falaR = $('#fala-rua'), relogio = $('#relogio-pai'), andar = $('#andar');
  // [segundo, posição na rua, o que ele diz]
  const CENAS = [[0, 0, '“Já tô chegando.” Saindo do banho.'], [.9, .1, 'Procurando o outro sapato.'], [1.8, .27, 'Na portaria.'], [2.9, .6, 'Na esquina. Agora vai.'], [4.2, .16, 'Voltou. Esqueceu a carteira.'], [5.6, .55, 'Parou pra abastecer.'], [7, 1, 'Chegou!']];
  const FIM = CENAS[CENAS.length - 1][0];
  let tempo = 0, ultimo = 0, quadro = 0, sozinho = false, rumo = null;
  const pinta = () => {
    let i = CENAS.findIndex(c => c[0] > tempo);
    if (i < 0) i = CENAS.length - 1;
    const a = CENAS[Math.max(0, i - 1)], b = CENAS[i], k = Math.min(1, (tempo - a[0]) / (b[0] - a[0] || 1)), p = a[1] + (b[1] - a[1]) * (k * k * (3 - 2 * k));
    const n = p * (RUA.length - 1), j = Math.min(RUA.length - 2, Math.floor(n)), f = n - j, A = RUA[j], B = RUA[j + 1], volta = b[1] < a[1];
    // na ré o carro dá meia-volta aos poucos
    const alvo = A[2] + (volta ? 180 : 0), falta = rumo === null ? 0 : ((alvo - rumo + 540) % 360 + 360) % 360 - 180;
    rumo = rumo === null ? alvo : rumo + falta * .22;
    const q = ((Math.round(rumo / 10) % 36) + 36) % 36;
    carro.style.left = (A[0] + (B[0] - A[0]) * f) / 7.2 + '%';
    carro.style.top = (A[1] + (B[1] - A[1]) * f) / 12.4 + '%';
    carro.style.backgroundPosition = `${q % 6 * 20}% ${Math.floor(q / 6) * 20}%`;
    const min = Math.round(100 * tempo / FIM);
    relogio.textContent = `${19 + Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
    const fala = tempo >= FIM ? CENAS[CENAS.length - 1][2] : tempo ? (volta ? b[2] : a[2]) : 'Joga aqui: traz o pai do Léo pra festa.';
    if (falaR.textContent !== fala) falaR.textContent = fala;
  };
  const anda = agora => {
    tempo = Math.min(FIM, tempo + Math.min(.06, (agora - ultimo) / 1000));
    ultimo = agora;
    pinta();
    if (tempo >= FIM) { quadro = 0; sozinho = false; andar.classList.remove('segurando'); acaba('Chegou. Só uma hora e quarenta depois. Quem aí na sua casa é assim?', 1100); return; }
    quadro = requestAnimationFrame(anda);
  };
  const vaiAndar = () => {
    if (quadro || tempo >= FIM) return;
    comecou();
    andar.classList.add('segurando');
    ultimo = performance.now();
    quadro = requestAnimationFrame(anda);
  };
  const para = () => { if (sozinho) return; cancelAnimationFrame(quadro); quadro = 0; andar.classList.remove('segurando'); };
  let porTecla = false;
  andar.addEventListener('pointerdown', e => { if (e.button) return; andar.setPointerCapture(e.pointerId); vaiAndar(); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(ev => andar.addEventListener(ev, para));
  andar.addEventListener('contextmenu', e => e.preventDefault());
  andar.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); porTecla = true; if (!e.repeat) vaiAndar(); } });
  andar.addEventListener('keyup', () => { if (porTecla) { porTecla = false; para(); } });
  // leitor de tela só clica: aí ele anda sozinho
  andar.addEventListener('click', e => { if (e.detail === 0 && !quadro) { sozinho = true; vaiAndar(); } });
  JOGOS.pai = {
    comeca() { tempo = 0; rumo = null; pinta(); this.chega(); },
    chega() { if (naTela) mostraDedo(arenaRua, [[.72, .945]], true); },
    sai() { sozinho = false; para(); }
  };

  /* ---------- revelar: a praia atrás do vidro ---------- */
  const janela = $('#janela'), vidro = $('#vidro'), foto = $('#foto-praia'), falaV = $('#fala-vidro'), limpar = $('#limpar'), limpeza = $('#limpeza');
  const x = vidro.getContext('2d'), COLUNAS = 12, LINHAS = 20, META = .5;
  let limpos = new Set(), aberto = false, antes = null, pingos = [], pingando = 0;
  const embaca = () => {
    const r = janela.getBoundingClientRect();
    if (!r.width || !foto.complete || !foto.naturalWidth) return;
    const d = Math.min(2, devicePixelRatio || 1), L = r.width, A = r.height;
    vidro.width = L * d; vidro.height = A * d;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalCompositeOperation = 'source-over';
    // embaçado: a foto bem pequena, esticada de volta
    const p = document.createElement('canvas'), k = Math.max(L / foto.naturalWidth, A / foto.naturalHeight);
    p.width = 16; p.height = Math.round(16 * A / L);
    const m = p.width / L, w = foto.naturalWidth * k * m, h = foto.naturalHeight * k * m;
    p.getContext('2d').drawImage(foto, (p.width - w) * .46, (p.height - h) / 2, w, h);
    x.imageSmoothingQuality = 'high';
    x.drawImage(p, 0, 0, L, A);
    const g = x.createLinearGradient(0, 0, 0, A);
    g.addColorStop(0, 'rgba(236,243,249,.78)'); g.addColorStop(1, 'rgba(214,228,240,.62)');
    x.fillStyle = g; x.fillRect(0, 0, L, A);
    // gotinhas do vapor, com o brilho em cima e a sombra embaixo
    for (let i = 0; i < 520; i++) {
      const cx = Math.random() * L, cy = Math.random() * A, t = .5 + Math.random() ** 5 * 5.5;
      x.fillStyle = 'rgba(70,105,140,.2)'; x.beginPath(); x.ellipse(cx, cy + t * .22, t, t * 1.12, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(cx, cy, t * .86, t, 0, 0, 7); x.fill();
      if (t > 1.8) { x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(cx - t * .3, cy - t * .4, t * .22, 0, 7); x.fill(); }
    }
    limpos = new Set(); aberto = false; antes = null; pingos = [];
    vidro.classList.remove('aberto');
    limpar.hidden = false;
    limpeza.textContent = '0%';
    falaV.textContent = 'Joga aqui: passa o dedo no vidro.';
  };
  const risca = (ax, ay, bx, by, largo) => {
    x.globalCompositeOperation = 'destination-out';
    x.lineCap = x.lineJoin = 'round';
    // borda macia: dois traços, o de fora só enfraquece o vapor
    for (const [l, a] of [[largo * 1.25, .35], [largo, 1]]) { x.globalAlpha = a; x.lineWidth = l; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx + .01, by); x.stroke(); }
    x.globalAlpha = 1;
  };
  // a água que o dedo juntou escorre
  const escorre = () => {
    pingos = pingos.filter(p => p.resta > 0);
    for (const p of pingos) { const v = p.v * (.6 + Math.random() * .8), nx = p.x + (Math.random() - .5) * .8; risca(p.x, p.y, nx, p.y + v, p.t); p.x = nx; p.y += v; p.resta -= v; }
    pingando = pingos.length && !aberto ? requestAnimationFrame(escorre) : 0;
  };
  const pinga = (px, py) => { if (calmo || pingos.length > 5) return; pingos.push({ x: px, y: py, v: 1 + Math.random() * 1.4, t: 2.5 + Math.random() * 3, resta: 40 + Math.random() * 130 }); if (!pingando) pingando = requestAnimationFrame(escorre); };
  const revela = () => {
    if (aberto) return;
    comecou();
    aberto = true;
    vidro.classList.add('aberto');
    limpar.hidden = true;
    limpeza.textContent = '100%';
    falaV.textContent = 'Rê, separa o biquíni. Sexta a gente desce.';
    acaba('O convite estava atrás do vidro. E a sua história, vira o quê?', 2100);
  };
  const passa = e => {
    if (aberto || (e.pointerType === 'mouse' && !(e.buttons & 1))) { antes = null; return; }
    comecou();
    const r = vidro.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, raio = Math.max(24, r.width * .1), de = antes || { x: px, y: py };
    risca(de.x, de.y, px, py, raio * 2);
    // anota os quadradinhos por onde o dedo passou, inclusive no meio do caminho
    const passos = Math.ceil(Math.hypot(px - de.x, py - de.y) / 10) || 1;
    for (let i = 0; i <= passos; i++) {
      const cx = de.x + (px - de.x) * i / passos, cy = de.y + (py - de.y) * i / passos;
      for (const [ox, oy] of [[0, 0], [-.7, 0], [.7, 0], [0, -.7], [0, .7]]) {
        const c = Math.floor((cx + ox * raio) / r.width * COLUNAS), l = Math.floor((cy + oy * raio) / r.height * LINHAS);
        if (c >= 0 && c < COLUNAS && l >= 0 && l < LINHAS) limpos.add(l * COLUNAS + c);
      }
    }
    if (Math.random() < .08) pinga(px + (Math.random() - .5) * raio, py + raio * .8);
    antes = { x: px, y: py };
    const feito = limpos.size / (COLUNAS * LINHAS) / META;
    limpeza.textContent = Math.min(99, Math.round(feito * 100)) + '%';
    if (feito >= 1) revela();
  };
  vidro.addEventListener('pointerdown', e => { antes = null; vidro.setPointerCapture(e.pointerId); passa(e); });
  vidro.addEventListener('pointermove', passa);
  ['pointerup', 'pointercancel'].forEach(ev => vidro.addEventListener(ev, () => { if (antes) pinga(antes.x, antes.y + 20); antes = null; }));
  limpar.addEventListener('click', revela);
  JOGOS.praia = {
    comeca() { embaca(); this.chega(); },
    chega() { if (naTela) mostraDedo(janela, [[.25, .32], [.7, .36], [.3, .46], [.74, .5]], false, 2800); },
    sai() { cancelAnimationFrame(pingando); pingando = 0; }
  };
  foto.addEventListener('load', () => { if (atual === 'praia') embaca(); });
  let largura = 0;
  addEventListener('resize', () => { if (atual === 'praia' && !aberto && Math.abs(janela.clientWidth - largura) > 2) embaca(); largura = janela.clientWidth; });

  /* o jogo só começa quando o celular aparece na tela */
  new IntersectionObserver(e => {
    const agora = e[0].isIntersecting;
    if (agora === naTela) return;
    naTela = agora;
    if (naTela && !jogou[atual]) JOGOS[atual].chega(); else if (!naTela) { escondeDedo(); JOGOS[atual].sai?.(); }
  }, { threshold: .55 }).observe(vidraca);
  pinta();
})();
