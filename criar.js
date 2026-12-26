/* O PEDIDO: uma pergunta por tela, com rascunho salvo no aparelho de quem preenche.
   Nada sai daqui ainda: falta ligar o envio (ver LEIA-ME.md). */
(() => {
  const { C, temPreco, reais, valores, destino } = window.ENCOSTA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cria = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
  const form = $('#pedido'), campo = n => form.elements[n];
  const CHAVE = 'encosta-pedido', FOTOS = C.fotos || { min: 6, max: 10 }, DIAS = C.diasAntes || 15;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  /* ---------- guardar fotos e áudios no navegador ---------- */
  const banco = new Promise(ok => {
    try {
      const p = indexedDB.open('encosta', 1);
      p.onupgradeneeded = () => p.result.createObjectStore('midia');
      p.onsuccess = () => ok(p.result);
      p.onerror = () => ok(null);
    } catch { ok(null); }
  });
  const midia = async (modo, faz) => {
    const b = await banco;
    if (!b) return null;
    return new Promise(ok => {
      const t = b.transaction('midia', modo), r = faz(t.objectStore('midia'));
      t.oncomplete = () => ok(r ? r.result : null);
      t.onerror = t.onabort = () => ok(null);
    });
  };
  const guarda = (k, v) => midia('readwrite', s => s.put(v, k));
  const pega = k => midia('readonly', s => s.get(k));
  const tira = k => midia('readwrite', s => s.delete(k));

  /* ---------- estado ---------- */
  let fotos = [];        // { id, url, nome }
  let rosto = null;      // id da foto do cartão
  const audios = {};     // pergunta -> { blob, url, segundos }
  let atual = 'quem', alcance = 0, doResumo = false;

  const telas = $$('.tela-p').map(e => e.dataset.tela);
  const tela = n => $('#t-' + n);
  const visiveis = () => telas.filter(t => t !== 'pronto');
  const quem = () => campo('nome').value.trim();
  const texto = n => (campo(n).value || '').trim();
  const temResposta = n => !!(texto(n) || audios[n]);

  /* ---------- datas ---------- */
  const local = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const hoje = () => local(new Date());
  const faltam = () => Math.round((new Date(campo('data').value + 'T12:00') - new Date(hoje() + 'T12:00')) / 864e5);
  const apertado = () => !!campo('data').value && faltam() < DIAS;
  const porExtenso = iso => { const [a, m, d] = iso.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };
  campo('data').min = hoje();
  for (let d = 1; d <= 31; d++) campo('dia').add(new Option(d, d));
  MESES.forEach((m, i) => campo('mes').add(new Option(m, i + 1)));
  for (let a = new Date().getFullYear(); a >= 1930; a--) campo('ano').add(new Option(a, a));

  const desde = () => {
    const d = +campo('dia').value, m = +campo('mes').value, a = +campo('ano').value;
    if (!d && !m && !a) return { vazio: true };
    const existe = a && !(d && !m) && (!d || new Date(a, m - 1, d).getMonth() === m - 1) && new Date(a, (m || 1) - 1, d || 1) <= new Date();
    return { ok: !!existe, texto: [d || '', m ? MESES[m - 1] : '', a].filter(Boolean).join(' de ') };
  };

  /* ---------- perguntas: texto, começos prontos e áudio ---------- */
  const relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const MAXIMO = 180;
  const TOCAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
  const PAUSAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" fill="currentColor"/></svg>';
  const MICROFONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15ZM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const recursos = {};
  let gravando = null;

  $$('.resposta').forEach(caixa => {
    const n = caixa.dataset.resposta, curta = 'curta' in caixa.dataset;
    const area = cria('textarea', { id: 'r-' + n, name: n, rows: curta ? 4 : 6, maxLength: 2500 });
    area.setAttribute('aria-labelledby', 'h-' + n);
    area.setAttribute('aria-describedby', `d-${n} dica-${n} e-${n}`);
    const comecos = cria('div', { className: 'comecos' });
    caixa.dataset.comecos.split('|').forEach(c => {
      const b = cria('button', { type: 'button', textContent: curta ? c : c.replace(/[,:]$/, '') });
      b.addEventListener('click', () => {
        const antes = area.value.trim();
        area.value = curta ? c : (antes ? antes + '\n' : '') + c + ' ';
        area.focus();
        area.setSelectionRange(area.value.length, area.value.length);
        area.dispatchEvent(new Event('input', { bubbles: true }));
      });
      comecos.append(b);
    });
    const dica = cria('p', { className: 'recado', id: 'dica-' + n });
    const erro = cria('p', { className: 'erro', id: 'e-' + n, hidden: true });
    caixa.append(comecos, area, dica, erro);
    if (curta) return;

    const som = cria('div', { className: 'som' });
    const gravar = cria('button', { type: 'button', className: 'gravar', innerHTML: MICROFONE + '<span>Gravar áudio</span>' });
    const arquivo = cria('input', { type: 'file', accept: 'audio/*', className: 'so-leitor', id: 'a-' + n });
    const mandar = cria('label', { className: 'ligacao', htmlFor: 'a-' + n, textContent: 'Mandar um áudio pronto' });
    const aviso = cria('p', { className: 'recado' });
    aviso.setAttribute('role', 'status');
    som.append(gravar, arquivo, mandar);
    caixa.insertBefore(som, dica);
    caixa.insertBefore(aviso, dica);

    const desenha = () => {
      $('.audio', som)?.remove();
      const a = audios[n];
      gravar.hidden = mandar.hidden = arquivo.hidden = !!a;
      if (!a) return;
      const toca = cria('button', { type: 'button', innerHTML: TOCAR });
      toca.setAttribute('aria-label', 'Ouvir a gravação');
      const onda = cria('div', { className: 'onda' });
      for (let i = 0; i < 30; i++) { const b = cria('i'); b.style.setProperty('--h', Math.round(28 + 72 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6))) + '%'); onda.append(b); }
      const tempo = cria('span', { textContent: relogio(a.segundos) });
      const fora = cria('button', { type: 'button', className: 'ligacao', textContent: 'Apagar' });
      const player = new Audio(a.url);
      toca.addEventListener('click', () => player.paused ? player.play().catch(() => { aviso.textContent = 'Este navegador não toca esse áudio, mas ele vai junto do pedido.'; }) : player.pause());
      const estado = () => { toca.innerHTML = player.paused ? TOCAR : PAUSAR; toca.setAttribute('aria-label', player.paused ? 'Ouvir a gravação' : 'Pausar'); };
      ['play', 'pause', 'ended'].forEach(ev => player.addEventListener(ev, estado));
      player.addEventListener('timeupdate', () => { tempo.textContent = relogio(player.ended ? a.segundos : player.currentTime); $$('i', onda).forEach((b, i) => b.classList.toggle('foi', i / 30 < player.currentTime / (a.segundos || 1))); });
      a.para = () => player.pause();
      fora.addEventListener('click', () => { player.pause(); URL.revokeObjectURL(a.url); delete audios[n]; tira('audio:' + n); desenha(); salva(); gravar.focus(); });
      som.prepend(cria('div', { className: 'audio' }, toca, onda, tempo, fora));
    };
    const recebe = (blob, segundos) => {
      audios[n] = { blob, segundos, url: URL.createObjectURL(blob) };
      guarda('audio:' + n, { blob, segundos });
      aviso.textContent = '';
      erro.hidden = true;
      desenha(); salva();
      $('.audio button', som).focus({ preventScroll: true });
    };
    arquivo.addEventListener('change', () => {
      const f = arquivo.files[0];
      arquivo.value = '';
      if (!f) return;
      if (!/^(audio|video)\//.test(f.type) && !/\.(mp3|m4a|ogg|opus|wav|aac)$/i.test(f.name)) { aviso.textContent = 'Esse arquivo não é um áudio.'; return; }
      const url = URL.createObjectURL(f), t = new Audio(url);
      const pronto = s => { URL.revokeObjectURL(url); recebe(f, Number.isFinite(s) ? s : 0); };
      t.onloadedmetadata = () => pronto(t.duration);
      t.onerror = () => pronto(0);
    });

    const semMicrofone = () => { aviso.textContent = 'Sem acesso ao microfone. Libere no navegador, mande um áudio pronto ou escreva.'; };
    gravar.addEventListener('click', async () => {
      if (gravando) { gravando.para(); return; }
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { semMicrofone(); return; }
      let fluxo;
      gravar.disabled = true;
      try { fluxo = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { semMicrofone(); return; } finally { gravar.disabled = false; }
      const aparelho = new MediaRecorder(fluxo), partes = [], inicio = Date.now();
      let descarta = false;
      aviso.textContent = '';
      const rotulo = $('span', gravar);
      const passou = () => (Date.now() - inicio) / 1000;
      const tique = setInterval(() => { rotulo.textContent = `Parar ${relogio(passou())}`; if (passou() >= MAXIMO) aparelho.stop(); }, 250);
      rotulo.textContent = 'Parar 0:00';
      gravar.classList.add('ativo');
      mandar.hidden = true;
      gravando = { para: (joga = false) => { descarta = joga; if (aparelho.state !== 'inactive') aparelho.stop(); } };
      aparelho.ondataavailable = e => partes.push(e.data);
      aparelho.onstop = () => {
        const s = passou();
        clearInterval(tique);
        fluxo.getTracks().forEach(t => t.stop());
        gravando = null;
        gravar.classList.remove('ativo');
        rotulo.textContent = 'Gravar áudio';
        mandar.hidden = false;
        if (descarta) return;
        if (s < 1) { aviso.textContent = 'Ficou curto demais. Tenta de novo.'; return; }
        recebe(new Blob(partes, { type: aparelho.mimeType }), s);
      };
      aparelho.start();
    });
    recursos[n] = desenha;
  });

  const DICAS = {
    risada: 'Tá curto. Onde foi? O que aconteceu depois?',
    mania: 'Tá curto. Quando isso acontece?',
    objeto: 'Por que lembra?',
    carta: ''
  };
  const dica = n => {
    const t = texto(n), e = $('#dica-' + n);
    if (e && DICAS[n] !== undefined) e.textContent = t && t.length < 45 && !audios[n] ? DICAS[n] : '';
  };

  /* ---------- fotos ---------- */
  $('#d-fotos').textContent = `De ${FOTOS.min} a ${FOTOS.max}. Pode ser do celular mesmo. Evite print de tela.`;
  const grade = $('#fotos-grade');
  const desenhaFotos = () => {
    if (!fotos.some(f => f.id === rosto)) rosto = fotos[0]?.id || null;
    grade.replaceChildren(...fotos.map((f, i) => {
      const img = cria('img', { src: f.url, alt: '' });
      const nome = cria('span', { className: 'sem-previa', textContent: f.nome, hidden: true });
      img.onerror = () => { img.hidden = true; nome.hidden = false; };
      const escolhe = cria('button', { type: 'button', className: 'escolhe' }, img, nome);
      escolhe.setAttribute('aria-pressed', f.id === rosto);
      escolhe.setAttribute('aria-label', `Usar a foto ${i + 1} no cartão`);
      escolhe.addEventListener('click', () => { rosto = f.id; desenhaFotos(); salva(); $$('.escolhe', grade)[i].focus({ preventScroll: true }); });
      const fora = cria('button', { type: 'button', className: 'fora', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' });
      fora.setAttribute('aria-label', `Tirar a foto ${i + 1}`);
      fora.addEventListener('click', () => { URL.revokeObjectURL(f.url); fotos = fotos.filter(x => x !== f); tira('foto:' + f.id); desenhaFotos(); salva(); ($$('.fora', grade)[Math.min(i, fotos.length - 1)] || $('#arquivos')).focus(); });
      const li = cria('li', {}, escolhe, fora);
      if (f.id === rosto) li.append(cria('span', { className: 'no-cartao', textContent: 'No cartão' }));
      return li;
    }));
    $('#com-fotos').hidden = !fotos.length;
    const n = fotos.length, falta = FOTOS.min - n;
    $('#conta-fotos').textContent = !n ? '' : falta > 0 ? `${n} ${n > 1 ? 'fotos' : 'foto'}. ${falta > 1 ? 'Faltam' : 'Falta'} ${falta}.` : n >= FOTOS.max ? `${n} fotos. Completou.` : `${n} fotos. Cabem mais ${FOTOS.max - n}.`;
    if (falta <= 0) $('#e-fotos').hidden = true;
    desenhaCartao();
  };
  const recebeFotos = async lista => {
    const imagens = [...lista].filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    const cabem = imagens.slice(0, FOTOS.max - fotos.length), e = $('#e-fotos');
    const sobra = imagens.length - cabem.length, outros = lista.length - imagens.length;
    e.textContent = sobra ? `Cabem ${FOTOS.max} fotos. ${sobra} ${sobra > 1 ? 'ficaram' : 'ficou'} de fora.` : outros ? 'Só entram fotos. O resto ficou de fora.' : '';
    e.hidden = !e.textContent;
    for (const f of cabem) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      fotos.push({ id, nome: f.name || 'foto', url: URL.createObjectURL(f) });
      await guarda('foto:' + id, f);
    }
    const aviso = e.textContent;
    desenhaFotos();
    if (aviso) { e.textContent = aviso; e.hidden = false; }
    salva();
  };
  $('#arquivos').addEventListener('change', e => { const l = [...e.target.files]; e.target.value = ''; recebeFotos(l); });
  const soltar = $('#soltar');
  ['dragover', 'dragleave', 'drop'].forEach(ev => soltar.addEventListener(ev, e => {
    e.preventDefault();
    soltar.classList.toggle('por-cima', ev === 'dragover');
    if (ev === 'drop') recebeFotos(e.dataTransfer.files);
  }));

  /* ---------- cartão ao vivo ---------- */
  const esboco = $('#esboco');
  function desenhaCartao() {
    const n = quem(), b = $('[data-nome-cartao]', esboco), f = fotos.find(x => x.id === rosto), onde = $('.esboco-foto', esboco);
    b.textContent = n || 'Nome';
    b.classList.toggle('vago', !n);
    esboco.style.setProperty('--letras', Math.max(4, Math.max(...(n || 'Nome').split(/\s+/).map(p => p.length))));
    const ja = $('img', onde);
    if (!f) ja?.remove();
    else if (!ja) { const i = cria('img', { src: f.url, alt: '' }); i.onerror = () => i.remove(); onde.append(i); }
    else if (ja.src !== f.url) ja.src = f.url;
  }

  /* ---------- textos que mudam com as respostas ---------- */
  const COMECO = { Namorada: 'Desde quando vocês estão juntos?', Namorado: 'Desde quando vocês estão juntos?', Mãe: 'Quando você nasceu?', Pai: 'Quando você nasceu?', Avó: 'Quando você nasceu?', Avô: 'Quando você nasceu?', Irmã: 'Quando o mais novo de vocês nasceu?', Irmão: 'Quando o mais novo de vocês nasceu?' };
  const atualiza = () => {
    const n = quem();
    $$('[data-quem]').forEach(e => { e.dataset.padrao ??= e.textContent; e.textContent = n || e.dataset.padrao; });
    $('#l-desde').textContent = COMECO[campo('relacao').value] || 'Desde quando vocês se conhecem?';
    $('#recado-data').textContent = !campo('data').value || faltam() < 0 ? '' : apertado() ? `Está em cima: pedimos ${DIAS} dias. Pode preencher, e no fim a gente confirma se dá tempo.` : 'Dá tempo.';
    $('#com-musica').hidden = campo('quemMusica').value === 'nos';
    Object.keys(DICAS).forEach(dica);
    desenhaCartao();
    rotulos();
  };
  const seguir = $('#seguir'), voltar = $('#voltar');
  function rotulos() {
    const caixa = $(`[data-resposta="${atual}"][data-opcional]`);
    seguir.textContent = doResumo ? 'Voltar ao resumo' : caixa && !temResposta(atual) ? 'Pular esta' : atual === 'voce' ? 'Ver o resumo' : 'Continuar';
  }

  /* ---------- salvar ---------- */
  let avisoSalvo, podeGuardar = true;
  function salva() {
    const d = Object.fromEntries([...new FormData(form)].filter(([, v]) => typeof v === 'string'));
    delete d.aceite;
    try { localStorage.setItem(CHAVE, JSON.stringify({ ...d, _fotos: fotos.map(({ id, nome }) => ({ id, nome })), _rosto: rosto, _alcance: alcance })); } catch { podeGuardar = false; }
    atualiza();
    clearTimeout(avisoSalvo);
    avisoSalvo = setTimeout(() => { $('#salvo').textContent = podeGuardar ? 'Salvo neste aparelho' : ''; }, 500);
  }
  const poe = d => Object.entries(d).forEach(([k, v]) => { if (k[0] !== '_' && campo(k)) campo(k).value = v; });
  const restaura = async () => {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { /* rascunho estragado: começa do zero */ }
    poe(d);
    alcance = d._alcance || 0;
    rosto = d._rosto || null;
    for (const f of d._fotos || []) { const b = await pega('foto:' + f.id); if (b) fotos.push({ ...f, url: URL.createObjectURL(b) }); }
    for (const n of Object.keys(recursos)) { const a = await pega('audio:' + n); if (a) { audios[n] = { ...a, url: URL.createObjectURL(a.blob) }; recursos[n](); } }
  };
  const apaga = async () => {
    Object.values(audios).forEach(a => a.para?.());
    try { localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ }
    await midia('readwrite', s => s.clear());
    fotos = []; rosto = null; alcance = 0;
    Object.keys(audios).forEach(k => delete audios[k]);
    form.reset();
    Object.values(recursos).forEach(f => f());
    desenhaFotos(); atualiza();
    $('#salvo').textContent = '';
  };

  /* ---------- conferir cada tela ---------- */
  const digitos = n => campo(n).value.replace(/\D/g, '');
  // cada item: [está certo?, id do erro, elemento que recebe o foco, texto]
  const REGRAS = {
    quem: () => { const d = desde(); return [[quem(), 'nome', campo('nome')], [campo('relacao').value, 'relacao', campo('relacao')[0]], [d.vazio || d.ok, 'desde', campo('ano')]]; },
    ocasiao: () => [[campo('data').value && faltam() >= 0, 'data', campo('data')]],
    modelo: () => [[campo('modelo').value, 'modelo', $('.modelo:not([hidden]) input')]],
    risada: () => [[temResposta('risada'), 'risada', campo('risada'), 'Escreva ou grave uma história. É dela que sai o quiz.']],
    mania: () => [[temResposta('mania'), 'mania', campo('mania'), 'Conte pelo menos uma mania, escrita ou gravada.']],
    limites: () => [[texto('limites'), 'limites', campo('limites'), 'Se pode tudo, toque em “Nada, pode tudo.”']],
    fotos: () => [[fotos.length >= FOTOS.min, 'fotos', $('#arquivos'), `Faltam fotos: são pelo menos ${FOTOS.min}.`]],
    musica: () => [[campo('quemMusica').value === 'nos' || texto('musica'), 'musica', campo('musica')]],
    voce: () => [[texto('assina'), 'assina', campo('assina')], [/^\d{10,11}$/.test(digitos('zap')), 'zap', campo('zap')], [digitos('cep').length === 8, 'cep', campo('cep')]]
  };
  const falhas = n => (REGRAS[n]?.() || []).filter(r => !r[0]);
  const confere = n => {
    (REGRAS[n]?.() || []).forEach(([ok, id, alvo, msg]) => {
      const e = $('#e-' + id);
      if (msg && !ok) e.textContent = msg;
      e.hidden = !!ok;
      if (alvo?.matches('input:not([type=radio]):not([type=file]),textarea,select')) ok ? alvo.removeAttribute('aria-invalid') : alvo.setAttribute('aria-invalid', 'true');
    });
    const f = falhas(n)[0];
    if (f) { f[2]?.focus({ preventScroll: true }); $('#e-' + f[1]).scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return !f;
  };

  /* ---------- resumo ---------- */
  const montaResumo = () => {
    const falado = n => [texto(n), audios[n] && `Áudio de ${relogio(audios[n].segundos)}`].filter(Boolean).join('\n');
    const d = desde();
    const linhas = [
      ['quem', 'Pra quem', `${quem()}, ${campo('relacao').value === 'Outra' ? 'outra pessoa' : campo('relacao').value.toLowerCase()}`],
      ['quem', $('#l-desde').textContent.replace(/\?$/, ''), d.ok ? d.texto : ''],
      ['ocasiao', 'Entrega', campo('data').value && `${campo('ocasiao').value}, ${porExtenso(campo('data').value)}`],
      ['modelo', 'Modelo', campo('modelo').value],
      ['risada', 'A história', falado('risada')],
      ['mania', 'O que só essa pessoa faz', falado('mania')],
      ['objeto', 'O que lembra', falado('objeto')],
      ['carta', 'O que você nunca disse', falado('carta')],
      ['carta', 'Tom da carta', campo('tom').value],
      ['limites', 'Não pode aparecer', texto('limites')],
      ['fotos', 'Fotos', fotos.length ? `${fotos.length} fotos` : ''],
      ['musica', 'Música', campo('quemMusica').value === 'nos' ? 'Escolham por mim' : texto('musica')],
      ['voce', 'Assina', texto('assina')],
      ['voce', 'WhatsApp e CEP', [campo('zap').value, campo('cep').value].filter(Boolean).join('\n')]
    ];
    $('#resumo').replaceChildren(...linhas.map(([t, nome, valor]) => {
      const dd = cria('dd', { textContent: valor || 'Em branco' });
      if (!valor) dd.className = 'branco';
      if (t === 'fotos' && fotos.length) dd.append(cria('span', { className: 'miudas' }, ...fotos.map(f => { const i = cria('img', { src: f.url, alt: '' }); i.onerror = () => i.remove(); return i; })));
      const muda = cria('button', { type: 'button', className: 'ligacao', textContent: 'Mudar' });
      muda.setAttribute('aria-label', 'Mudar: ' + nome);
      muda.addEventListener('click', () => { doResumo = true; vai(t); });
      return cria('div', {}, cria('dt', { textContent: nome }), dd, muda);
    }));
    const cedo = apertado();
    $('#aperto').hidden = !cedo;
    $('#aperto').textContent = cedo ? `Faltam ${faltam()} dias e pedimos ${DIAS}. Antes de pagar, confirme com a gente se dá tempo.` : '';
    $('#pagar').textContent = cedo ? 'Confirmar o prazo no WhatsApp' : temPreco ? `Pagar ${reais(valores.metade)} no Pix` : 'Pagar no Pix';
  };

  /* ---------- andar entre as telas ---------- */
  const NOMES = { pessoa: 'Pessoa', modelo: 'Modelo', historia: 'História', midia: 'Fotos e música', pedido: 'Pedido' };
  const LADO = { risada: 'risada', mania: 'mania', objeto: 'objeto', carta: 'carta', resumo: 'resumo' };
  const mostra = (n, foco = true) => {
    const indo = telas.indexOf(n) >= telas.indexOf(atual);
    if (n !== atual) { gravando?.para(false); Object.values(audios).forEach(a => a.para?.()); }
    atual = n;
    const i = telas.indexOf(n), lista = visiveis(), final = n === 'pronto', etapa = tela(n).dataset.etapa;
    if (!final) alcance = Math.max(alcance, i);
    telas.forEach(t => { tela(t).hidden = t !== n; });
    document.body.dataset.em = n;
    document.body.dataset.rumo = indo ? 'ida' : 'volta';
    const lado = LADO[n] || 'cartao';
    $$('[data-lado]').forEach(e => { e.hidden = e.dataset.lado !== lado; });
    $('#lado').hidden = tela(n).classList.contains('larga');
    $('#barra').hidden = final || n === 'resumo';
    voltar.hidden = i === 0 || doResumo;
    $('#linha').style.setProperty('--feito', final ? 1 : i / (lista.length - 1));
    $('#linha').classList.toggle('laco', final);
    const irmas = lista.filter(t => tela(t).dataset.etapa === etapa);
    $('#etapa-atual').textContent = final ? 'Tudo pronto' : irmas.length > 1 ? `${NOMES[etapa]}, ${irmas.indexOf(n) + 1} de ${irmas.length}` : NOMES[etapa];
    $$('.etapas button').forEach(b => {
      const primeira = lista.find(t => tela(t).dataset.etapa === b.dataset.etapa);
      b.disabled = final || lista.indexOf(primeira) > alcance;
      b.dataset.etapa === etapa ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
    });
    if (n === 'resumo') { doResumo = false; montaResumo(); }
    if (final) $('#zap-final').textContent = campo('zap').value;
    $$('.erro').forEach(e => { e.hidden = true; });
    $$('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
    atualiza();
    document.title = `${$('h1', tela(n)).textContent} | Encosta Aqui`;
    if (foco) { scrollTo({ top: 0, behavior: 'instant' }); $('h1', tela(n)).focus({ preventScroll: true }); }
  };
  const vai = n => { if (location.hash === '#' + n) mostra(n); else location.hash = n; };
  // primeira tela ainda incompleta antes do destino
  const barreira = n => visiveis().slice(0, telas.indexOf(n)).find(t => falhas(t).length);
  const pelaHash = foco => {
    const n = location.hash.slice(1);
    if (!telas.includes(n)) { mostra('quem', foco); return; }
    const antes = n === 'pronto' ? barreira('resumo') : barreira(n);
    if (antes && antes !== n) { history.replaceState(null, '', '#' + antes); mostra(antes, foco); return; }
    mostra(n, foco);
  };
  addEventListener('hashchange', () => pelaHash(true));

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (atual === 'pronto') return;
    if (atual === 'resumo') {
      const falta = barreira('resumo');
      if (falta) { doResumo = true; vai(falta); setTimeout(() => confere(falta), 60); return; }
      if (apertado()) {
        location.href = destino('whatsapp', `Oi! Montei um presente para ${quem()} e a entrega é em ${porExtenso(campo('data').value)}. Dá tempo?`);
        return;
      }
      const ok = $('#aceite').checked;
      $('#e-aceite').hidden = ok;
      if (!ok) { $('#aceite').focus(); return; }
      salva();
      location.href = destino('pix');
      return;
    }
    if (!confere(atual)) return;
    vai(doResumo ? 'resumo' : telas[telas.indexOf(atual) + 1]);
    salva();
  });
  voltar.addEventListener('click', () => vai(telas[telas.indexOf(atual) - 1]));
  $$('.etapas button').forEach(b => b.addEventListener('click', () => { doResumo = false; vai(visiveis().find(t => tela(t).dataset.etapa === b.dataset.etapa)); }));

  /* ---------- digitação ---------- */
  const mascara = { zap: d => d.length > 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7, 11)}` : d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d, cep: d => d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5, 8)}` : d };
  form.addEventListener('input', e => {
    const c = e.target;
    if (c.type === 'file') return;
    if (mascara[c.name] && c.selectionStart === c.value.length) c.value = mascara[c.name](c.value.replace(/\D/g, '').slice(0, c.name === 'zap' ? 11 : 8));
    c.removeAttribute('aria-invalid');
    if (c.id === 'aceite') { $('#e-aceite').hidden = true; return; }
    // o erro some assim que o problema é resolvido, sem acusar enquanto a pessoa digita
    (REGRAS[atual]?.() || []).forEach(([ok, id]) => { if (ok) $('#e-' + id).hidden = true; });
    salva();
  });

  /* apagar pede confirmação no próprio botão */
  const apagar = $('#apagar');
  let certeza;
  apagar.addEventListener('click', async () => {
    if (!certeza) { apagar.textContent = 'Toque de novo para apagar tudo'; certeza = setTimeout(() => { certeza = null; apagar.textContent = 'Apagar tudo e recomeçar'; }, 4000); return; }
    clearTimeout(certeza); certeza = null; apagar.textContent = 'Apagar tudo e recomeçar';
    await apaga(); vai('quem');
  });
  $('#outro').addEventListener('click', async () => { await apaga(); vai('quem'); });

  /* ---------- modelos que ainda não existem ---------- */
  $$('.modelo').forEach(m => {
    if ((C.modelosProntos || []).includes(m.dataset.modelo)) return;
    if (!C.rascunho) { m.hidden = true; $('input', m).disabled = true; return; }
    $('.capinha', m).append(cria('span', { className: 'marcacao', textContent: 'Modelo a criar' }));
  });

  /* ---------- rascunho: história inventada para testar ---------- */
  const exemplo = async () => {
    await apaga();
    // o aniversário da Bia é 8 de outubro; se faltar pouco, vai o do ano que vem
    const hoje = new Date(), d = new Date(hoje.getFullYear(), 9, 8);
    if (d - hoje < 40 * 864e5) d.setFullYear(d.getFullYear() + 1);
    poe({
      nome: 'Bia', relacao: 'Amiga', dia: '20', mes: '8', ano: '2022', ocasiao: 'Aniversário', data: local(d), modelo: 'Fita',
      risada: 'A gente perdeu o último ônibus cheia de sacola. A Bia jurou que parava um táxi no braço. Deu quarenta minutos, nenhum parou, e eu liguei pedindo carona. Ela conta essa história como se tivesse dado certo.',
      mania: 'Para no meio da frase pra ver quem entrou. Começa a rir antes de contar a piada. Tem uma gaveta cheia de cachecol e só usa um. Pede o café e come só o chantilly.',
      objeto: 'O café onde a gente se conheceu, num sábado às quatro e vinte. Foram dez minutos olhando pro celular e quatro horas conversando, até o moço subir as cadeiras nas mesas.',
      carta: 'Um dia eu cheguei na casa dela sem conseguir falar. Passei duas vezes na frente antes de tocar a campainha. Ela não perguntou nada, só fez café e sentou na escada comigo. Eu nunca agradeci.',
      tom: 'Meio a meio', limites: 'Por que eu estava chorando no dia da escada.', sobreFotos: 'A da pipoca foi num filme que ela jurou que era leve. Dormi três dias de luz acesa.',
      quemMusica: 'cliente', musica: 'Sweet You, Loyalty Freak Music', porque: 'Tocou no carro, no dia da carona. Ela pediu pra aumentar.',
      assina: 'Lu', zap: '(27) 90000-0000', cep: '29000-000'
    });
    const nomes = ['09-retrato', '01-cafe', '02-prova', '03-taxi', '04-aniversario', '05-filme', '06-show', '07-escada', '08-banco'];
    const blobs = await Promise.all(nomes.map(async n => new File([await (await fetch(`exemplos/bia/fotos/${n}.jpg`)).blob()], n + '.jpg', { type: 'image/jpeg' })));
    await recebeFotos(blobs);
    alcance = telas.indexOf('resumo');
    mostra(atual, false); salva();
    $('#aviso-rascunho').textContent = 'Exemplo preenchido. Pode ir avançando.';
  };
  if (C.rascunho) { $('#rascunho').hidden = false; $('#preencher').addEventListener('click', exemplo); }

  desenhaFotos();
  restaura().then(() => { desenhaFotos(); pelaHash(false); });
})();
