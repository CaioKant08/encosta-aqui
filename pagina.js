(() => {
  const { C, temPreco } = window.ENCOSTA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ondas de áudio ---------- */
  $$('[data-onda]').forEach(o => {
    for (let i = 0; i < +o.dataset.onda; i++) {
      const b = document.createElement('i');
      b.style.setProperty('--h', Math.round(28 + 72 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6))) + '%');
      o.append(b);
    }
  });

  /* ---------- avaliações ---------- */
  const lista = $('#depoimentos');
  const depoimento = a => {
    const f = document.createElement('figure');
    f.className = 'depoimento';
    const q = document.createElement('blockquote');
    q.textContent = a.texto;
    const c = document.createElement('figcaption');
    c.textContent = a.ocasiao ? `${a.nome}, ${a.ocasiao}` : a.nome;
    f.append(q, c);
    return f;
  };
  const avaliacoes = C.avaliacoes || [];
  if (avaliacoes.length) lista.append(...avaliacoes.map(depoimento));
  else if (C.rascunho) {
    // sem depoimento inventado: só mostra onde a avaliação real vai entrar
    const f = depoimento({ texto: 'Aqui entra o que o cliente escreveu, com as palavras dele.', nome: 'Nome', ocasiao: 'ocasião' });
    f.classList.add('vazio');
    lista.append(f);
  } else lista.hidden = true;

  /* ---------- rodapé ---------- */
  if (C.responsavel) $('#responsavel').textContent = C.responsavel;
  else if (!C.rascunho) $('#responsavel').hidden = true;

  /* ---------- fotos: usa a da pasta se existir; senão fica a de exemplo ---------- */
  const carrega = src => new Promise(ok => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
  const carregaVideo = src => new Promise(ok => {
    const v = document.createElement('video');
    v.onloadedmetadata = () => ok(v);
    v.onerror = () => ok(null);
    Object.assign(v, { muted: true, playsInline: true, controls: true, preload: 'metadata', src });
  });
  const procura = async nome => {
    if (nome === 'avaliacoes/reacao') {
      const v = await carregaVideo(`imagens/${nome}.mp4`);
      if (v) return v;
    }
    for (const ext of ['png', 'jpg', 'webp']) {
      const i = await carrega(`imagens/${nome}.${ext}`);
      if (i) return i;
    }
    return null;
  };
  const espacos = $$('[data-espaco]');
  const preenche = async e => {
    const img = await procura(e.dataset.espaco);
    if (img) {
      if (img.tagName === 'IMG') img.alt = e.dataset.nome;
      else img.setAttribute('aria-label', e.dataset.nome);
      e.classList.add('cheio');
      $('img', e).replaceWith(img);
      return true;
    }
    if (C.rascunho) {
      const m = document.createElement('span');
      m.className = 'marcacao';
      m.textContent = 'Foto de exemplo';
      e.append(m);
    } else if (/^(embalagem|avaliacoes)/.test(e.dataset.espaco)) {
      e.hidden = true; // no ar, só aparece produto e cliente de verdade
    }
    return false;
  };

  Promise.all(espacos.map(preenche)).then(r => {
    if (!C.rascunho) {
      document.body.classList.add('limpo');
      const temProva = avaliacoes.length || $('.mural .cheio');
      if (!temProva) $('#avaliacoes').hidden = true;
      posiciona();
      return;
    }
    const imagens = r.filter(x => !x).length;
    const textos = [!temPreco && 'preço', !C.whatsapp && 'WhatsApp', !C.instagram && 'Instagram', !C.responsavel && 'responsável'].filter(Boolean);
    $('#faltam').textContent = `Rascunho: faltam ${imagens} imagens${textos.length ? ' e ' + textos.length + ' dados' : ''}.`;
    $('#rascunho').hidden = false;
    posiciona();
  });

  const alternar = $('#alternar-marcas');
  alternar.addEventListener('click', () => {
    const limpo = document.body.classList.toggle('limpo');
    alternar.setAttribute('aria-pressed', limpo);
    alternar.textContent = limpo ? 'Mostrar marcações' : 'Esconder marcações';
  });

  /* ---------- demonstração ---------- */
  const trilho = $('#trilho'), palco = $('#palco'), cartao = $('#cartao');
  const visores = $$('.visor'), ULTIMO = 5;
  let passo = 0, relogio;

  const mostra = n => visores.forEach(v => {
    const on = +v.dataset.tela === n;
    v.classList.toggle('ativo', on);
    v.inert = !on;
  });
  const vaiPara = n => {
    if (n === passo) return;
    const veioDoCartao = passo === 0 && n === 1 && !calmo;
    passo = n;
    palco.dataset.passo = n;
    clearTimeout(relogio);
    palco.classList.toggle('tocando', veioDoCartao);
    if (veioDoCartao) relogio = setTimeout(() => { mostra(1); palco.classList.remove('tocando'); }, 1150);
    else mostra(n);
    $$('.partes button').forEach(b => +b.dataset.ir === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  };
  mostra(0);

  /* rolando, a demonstração anda uma tela por vez: um gesto forte não pula as do meio */
  let alvo = 0, espera = null;
  const anda = () => {
    if (espera || travado || passo === alvo) return;
    const saiu = passo === 0;
    vaiPara(passo + Math.sign(alvo - passo));
    espera = setTimeout(() => { espera = null; anda(); }, calmo ? 0 : saiu ? 1500 : 650);
  };

  const percurso = () => trilho.offsetHeight - palco.offsetHeight;
  /* clicar numa aba vai direto: a rolagem não passa pelas telas do meio */
  let travado = false, destrava;
  const solto = () => { clearTimeout(destrava); if (travado) { travado = false; posiciona(); } };
  const rolaAte = n => {
    travado = true;
    alvo = n;
    clearTimeout(destrava);
    destrava = setTimeout(solto, 1500);
    vaiPara(n);
    scrollTo({ top: trilho.offsetTop + percurso() * n / ULTIMO, behavior: calmo ? 'auto' : 'smooth' });
  };
  addEventListener('scrollend', solto);
  ['wheel', 'touchstart'].forEach(ev => addEventListener(ev, solto, { passive: true }));
  $$('[data-ir]').forEach(b => b.addEventListener('click', () => rolaAte(+b.dataset.ir)));
  $('#encostar').addEventListener('click', () => rolaAte(1));

  const fixo = $('#fixo');
  function posiciona() {
    const t = trilho.getBoundingClientRect(), p = percurso();
    if (!travado && p > 0) { alvo = Math.max(0, Math.min(ULTIMO, Math.round(-t.top / p * ULTIMO))); anda(); }
    // some na oferta e daí para baixo: lá já existem o botão e o formulário
    const visivel = t.bottom < innerHeight * .4 && $('#preco').getBoundingClientRect().top > innerHeight * .9;
    fixo.classList.toggle('visivel', visivel);
    fixo.inert = !visivel;
  }
  let pedidoDeQuadro = false;
  const agenda = () => {
    if (pedidoDeQuadro) return;
    pedidoDeQuadro = true;
    requestAnimationFrame(() => { pedidoDeQuadro = false; posiciona(); });
  };
  addEventListener('scroll', agenda, { passive: true });
  addEventListener('resize', agenda);
  posiciona();

  /* cartão: toque ou clique encosta; no mouse também dá para arrastar */
  let inicio = null, arrastou = false;
  cartao.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button) return;
    inicio = { x: e.clientX, y: e.clientY };
    arrastou = false;
    cartao.setPointerCapture(e.pointerId);
  });
  cartao.addEventListener('pointermove', e => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
    if (Math.hypot(dx, dy) > 6) arrastou = true;
    if (!arrastou) return;
    cartao.classList.add('arrastando');
    cartao.style.setProperty('--dx', dx + 'px');
    cartao.style.setProperty('--dy', Math.max(-70, dy) + 'px'); // não sobe mais que isso: o punho da foto acaba
  });
  const solta = () => {
    if (!inicio) return;
    inicio = null;
    // conta como encostado quando a ponta do cartão entra no celular
    const encostou = arrastou && cartao.getBoundingClientRect().left < $('#fone').getBoundingClientRect().right - 40;
    cartao.classList.remove('arrastando');
    cartao.style.removeProperty('--dx');
    cartao.style.removeProperty('--dy');
    if (encostou) rolaAte(1);
  };
  cartao.addEventListener('pointerup', solta);
  cartao.addEventListener('pointercancel', solta);
  cartao.addEventListener('click', () => { if (!arrastou) rolaAte(1); arrastou = false; });

  /* quiz de exemplo: acertou, vai para a carta */
  $$('.quiz button').forEach(b => b.addEventListener('click', () => {
    const certa = 'certa' in b.dataset;
    $('.quiz .print').src = `imagens/prints/${b.dataset.print}.webp`;
    $('.quiz em').textContent = certa ? 'Isso. Coitado do moço das cadeiras.' : 'Não foi essa. Tenta outra.';
    if (certa) setTimeout(() => { if (passo === 4) rolaAte(5); }, 1900);
  }));

  /* ---------- dúvidas: abrir uma fecha a outra ---------- */
  // o name="duvidas" do HTML já faz isso; aqui cobre navegador antigo
  const duvidas = $$('.perguntas details');
  duvidas.forEach(d => d.addEventListener('toggle', () => {
    if (d.open) duvidas.forEach(o => { if (o !== d) o.open = false; });
  }));

  /* ---------- começar o pedido: o nome segue para o criar.html ---------- */
  const CHAVE = 'encosta-pedido', nome = $('#nome'), esboco = $('#esboco');
  const lido = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } };
  const cartaoComNome = () => {
    const n = nome.value.trim() || 'Bia';
    $('[data-nome-cartao]', esboco).textContent = n;
    $('img', esboco).hidden = !!nome.value.trim();
    esboco.style.setProperty('--letras', Math.max(4, ...n.split(/\s+/).map(p => p.length)));
  };
  nome.addEventListener('input', cartaoComNome);
  $('#formulario').addEventListener('submit', e => {
    e.preventDefault();
    const n = nome.value.trim();
    try { if (n) localStorage.setItem(CHAVE, JSON.stringify({ ...lido(), nome: n })); } catch { /* sem armazenamento: o nome é pedido de novo */ }
    location.href = 'criar.html';
  });
  const retoma = () => {
    const d = lido();
    if (d.nome) { nome.value = d.nome; $('#enviar').textContent = d._alcance ? 'Continuar o presente' : 'Montar o presente'; }
    cartaoComNome();
  };
  addEventListener('pageshow', retoma);
})();
