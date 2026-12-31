(() => {
  const { C, temPreco } = window.ENCOSTA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  // sem avaliação de verdade, a seção nem aparece
  if (avaliacoes.length) { lista.append(...avaliacoes.map(depoimento)); $('#avaliacoes').hidden = false; }
  else $('#avaliacoes').remove();

  /* ---------- sites de exemplo ---------- */
  const vitrine = $('#exemplos'), abas = $$('[role=tab]', vitrine);
  const mostraSite = aba => {
    const k = aba.dataset.exemplo;
    vitrine.dataset.exemplo = k;
    abas.forEach(a => { a.setAttribute('aria-selected', a === aba); a.tabIndex = a === aba ? 0 : -1; });
    $$('[data-painel]', vitrine).forEach(p => { p.hidden = p.dataset.painel !== k; if (!p.hidden) p.scrollLeft = 0; });
    $$('[data-do]', vitrine).forEach(l => { l.hidden = l.dataset.do !== k; });
  };
  abas.forEach((a, i) => {
    a.addEventListener('click', () => mostraSite(a));
    a.addEventListener('keydown', e => {
      const p = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!p) return;
      e.preventDefault();
      const n = abas[(i + p + abas.length) % abas.length];
      n.focus(); mostraSite(n);
    });
  });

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
      m.textContent = 'Falta a foto real';
      e.append(m);
    } else if (/^avaliacoes/.test(e.dataset.espaco)) {
      e.hidden = true; // no ar, só aparece cliente de verdade
    }
    return false;
  };

  Promise.all(espacos.map(preenche)).then(r => {
    if (!C.rascunho) {
      document.body.classList.add('limpo');
      posiciona();
      return;
    }
    const imagens = r.filter(x => !x).length;
    const textos = [!temPreco && 'preço', !C.whatsapp && 'WhatsApp', !C.instagram && 'Instagram', !C.responsavel && 'responsável'].filter(Boolean);
    $('#faltam').textContent = `Rascunho: faltam ${imagens} fotos${textos.length ? ' e ' + textos.length + ' dados' : ''}.`;
    $('#rascunho').hidden = false;
    posiciona();
  });

  const alternar = $('#alternar-marcas');
  alternar.addEventListener('click', () => {
    const limpo = document.body.classList.toggle('limpo');
    alternar.setAttribute('aria-pressed', limpo);
    alternar.textContent = limpo ? 'Mostrar marcações' : 'Esconder marcações';
  });

  /* ---------- cartão em 3D: a foto fica no lugar até a cena carregar (ou se ela não puder abrir) ---------- */
  const abre = $('#topo'), encostar = $('#encostar');
  const temCena = () => { try { const c = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } };
  const ligaCena = async () => {
    if (!temCena()) return;
    try {
      const { monta } = await import('./cena3d.js');
      const cena = await monta($('#cena'), { calmo, aoAbrir: () => encostar.classList.remove('some'), aoFechar: () => encostar.classList.add('some') });
      abre.classList.add('viva');
      if (calmo) return;
      encostar.hidden = false;
      encostar.addEventListener('click', cena.encosta);
      setTimeout(cena.encosta, 700);
    } catch (e) { console.warn('A cena 3D não abriu, ficou a foto.', e); }
  };
  if (document.readyState === 'complete') ligaCena(); else addEventListener('load', ligaCena);

  /* ---------- barra de comprar ---------- */
  const fixo = $('#fixo');
  function posiciona() {
    // some na oferta e daí para baixo: lá já existem o botão e o formulário
    const visivel = abre.getBoundingClientRect().bottom < innerHeight * .2 && $('#preco').getBoundingClientRect().top > innerHeight * .9;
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
