/* AS BRINCADEIRAS da página de vendas: procurar, medir e revelar.
   Cada uma sai de uma resposta do pedido. As pessoas são inventadas. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- trocar de pessoa ---------- */
  const abas = $$('.falas-reais [role=tab]');
  const abre = (aba, foco) => {
    abas.forEach(a => {
      const on = a === aba;
      a.setAttribute('aria-selected', on);
      a.tabIndex = on ? 0 : -1;
      document.getElementById(a.getAttribute('aria-controls')).hidden = !on;
    });
    if (foco) aba.focus();
    if (aba.id === 'aba-praia') prepara();
  };
  abas.forEach((a, i) => {
    a.addEventListener('click', () => abre(a));
    a.addEventListener('keydown', e => {
      const p = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (p) { e.preventDefault(); abre(abas[(i + p + abas.length) % abas.length], true); }
    });
  });

  /* ---------- procurar: a chave na geladeira ---------- */
  const geladeira = $('#geladeira'), falaG = $('#fala-geladeira'), deNovoG = $('#esconder');
  const INICIO_G = falaG.textContent;
  $$('[data-item]', geladeira).forEach(item => {
    const mexe = () => {
      if (geladeira.classList.contains('achou')) return;
      falaG.textContent = item.dataset.item;
      if ('certo' in item.dataset) { geladeira.classList.add('achou'); deNovoG.hidden = false; return; }
      if (!calmo) item.animate([{ transform: 'none' }, { transform: 'translateX(-7px) rotate(-3deg)' }, { transform: 'translateX(6px) rotate(3deg)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    };
    item.addEventListener('click', mexe);
    item.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mexe(); } });
  });
  deNovoG.addEventListener('click', () => { geladeira.classList.remove('achou'); falaG.textContent = INICIO_G; deNovoG.hidden = true; $('[data-item]', geladeira).focus({ preventScroll: true }); });

  /* ---------- medir: o pai que já tá chegando ---------- */
  const rua = $('#rua'), feito = $('#rua-feita'), ponto = $('#ponto'), falaR = $('#fala-rua'), andar = $('#andar');
  const total = rua.getTotalLength(), INICIO_R = falaR.textContent;
  // [segundo, posição na rua, o que ele diz]
  const CENAS = [[0, 0, 'Saindo do banho.'], [.9, .14, 'Procurando o outro sapato.'], [1.8, .3, 'Na portaria.'], [2.7, .62, 'Na esquina. Agora vai.'], [3.6, .16, 'Voltou. Esqueceu a carteira.'], [4.6, .5, 'Parou pra abastecer.'], [5.8, 1, 'Chegou. Só uma hora e quarenta depois.']];
  const FIM = CENAS[CENAS.length - 1][0];
  let tempo = 0, ultimo = 0, quadro = 0, sozinho = false;
  const pinta = () => {
    let i = CENAS.findIndex(c => c[0] > tempo);
    if (i < 0) i = CENAS.length - 1;
    const a = CENAS[Math.max(0, i - 1)], b = CENAS[i], k = Math.min(1, (tempo - a[0]) / (b[0] - a[0] || 1)), p = a[1] + (b[1] - a[1]) * (k * k * (3 - 2 * k));
    const { x, y } = rua.getPointAtLength(total * p);
    ponto.setAttribute('transform', `translate(${x} ${y})`);
    feito.style.strokeDasharray = `${total * p} ${total}`;
    const fala = tempo >= FIM ? CENAS[CENAS.length - 1][2] : tempo ? (b[1] < a[1] ? b[2] : a[2]) : INICIO_R;
    if (falaR.textContent !== fala) falaR.textContent = fala;
  };
  const anda = agora => {
    tempo = Math.min(FIM, tempo + (agora - ultimo) / 1000);
    ultimo = agora;
    pinta();
    if (tempo >= FIM) { quadro = 0; sozinho = false; andar.textContent = 'Chamar de novo'; andar.classList.remove('segurando'); return; }
    quadro = requestAnimationFrame(anda);
  };
  const comeca = () => {
    if (quadro) return;
    if (tempo >= FIM) { tempo = 0; andar.textContent = 'Segura pra ele andar'; pinta(); }
    andar.classList.add('segurando');
    ultimo = performance.now();
    quadro = requestAnimationFrame(anda);
  };
  const para = () => { if (sozinho) return; cancelAnimationFrame(quadro); quadro = 0; andar.classList.remove('segurando'); };
  let porTecla = false;
  andar.addEventListener('pointerdown', e => { if (e.button) return; andar.setPointerCapture(e.pointerId); comeca(); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(ev => andar.addEventListener(ev, para));
  andar.addEventListener('contextmenu', e => e.preventDefault());
  andar.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); porTecla = true; if (!e.repeat) comeca(); } });
  andar.addEventListener('keyup', () => { if (porTecla) { porTecla = false; para(); } });
  // leitor de tela só clica: aí ele anda sozinho
  andar.addEventListener('click', e => { if (e.detail === 0 && !quadro) { sozinho = true; comeca(); } });
  pinta();

  /* ---------- revelar: a praia atrás do vidro ---------- */
  const vidro = $('#vidro'), foto = $('#foto-praia'), falaV = $('#fala-vidro'), limpar = $('#limpar');
  const x = vidro.getContext('2d'), INICIO_V = falaV.textContent, COLUNAS = 12, LINHAS = 15;
  let limpos = new Set(), aberto = false, antes = null, largura = 0;
  function prepara(forca) {
    const r = vidro.getBoundingClientRect();
    if (!r.width || !foto.complete || !foto.naturalWidth || (!forca && Math.abs(r.width - largura) < 2)) return;
    largura = r.width;
    const d = Math.min(2, devicePixelRatio || 1);
    vidro.width = r.width * d; vidro.height = r.height * d;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.globalCompositeOperation = 'source-over';
    // embaçado: a foto bem pequena, esticada de volta
    const p = document.createElement('canvas'), escala = Math.max(r.width / foto.naturalWidth, r.height / foto.naturalHeight);
    p.width = 14; p.height = Math.round(14 * r.height / r.width);
    const k = p.width / r.width, w = foto.naturalWidth * escala * k, h = foto.naturalHeight * escala * k;
    p.getContext('2d').drawImage(foto, (p.width - w) / 2, (p.height - h) / 2, w, h);
    x.imageSmoothingQuality = 'high';
    x.drawImage(p, 0, 0, r.width, r.height);
    x.fillStyle = 'rgba(226,234,244,.62)';
    x.fillRect(0, 0, r.width, r.height);
    limpos = new Set(); aberto = false; antes = null;
    vidro.classList.remove('aberto');
    limpar.textContent = 'Limpar tudo';
    falaV.textContent = INICIO_V;
  }
  const revela = () => {
    aberto = true;
    vidro.classList.add('aberto');
    falaV.textContent = 'Rê, separa o biquíni. Sexta a gente desce.';
    limpar.textContent = 'Embaçar de novo';
  };
  const passa = e => {
    if (aberto || (e.pointerType === 'mouse' && !(e.buttons & 1))) { antes = null; return; }
    const r = vidro.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, raio = Math.max(24, r.width * .085);
    x.globalCompositeOperation = 'destination-out';
    x.lineWidth = raio * 2; x.lineCap = x.lineJoin = 'round';
    x.beginPath(); x.moveTo(antes ? antes.x : px, antes ? antes.y : py); x.lineTo(px + .01, py); x.stroke();
    // anota os quadradinhos por onde o dedo passou, inclusive no meio do caminho
    const de = antes || { x: px, y: py }, passos = Math.ceil(Math.hypot(px - de.x, py - de.y) / 10) || 1;
    for (let i = 0; i <= passos; i++) {
      const cx = de.x + (px - de.x) * i / passos, cy = de.y + (py - de.y) * i / passos;
      for (const [ox, oy] of [[0, 0], [-.7, 0], [.7, 0], [0, -.7], [0, .7]]) {
        const c = Math.floor((cx + ox * raio) / r.width * COLUNAS), l = Math.floor((cy + oy * raio) / r.height * LINHAS);
        if (c >= 0 && c < COLUNAS && l >= 0 && l < LINHAS) limpos.add(l * COLUNAS + c);
      }
    }
    antes = { x: px, y: py };
    if (limpos.size > COLUNAS * LINHAS * .5) revela();
  };
  vidro.addEventListener('pointerdown', e => { antes = null; passa(e); });
  vidro.addEventListener('pointermove', passa);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => vidro.addEventListener(ev, () => { antes = null; }));
  limpar.addEventListener('click', () => aberto ? prepara(true) : revela());
  foto.addEventListener('load', () => prepara());
  addEventListener('resize', () => prepara());
})();
