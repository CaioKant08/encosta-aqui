/* O PEDIDO: uma pergunta por tela, com rascunho salvo no aparelho de quem preenche.
   Nada sai daqui ainda: falta ligar o envio (ver LEIA-ME.md). */
(() => {
  const { C, destino, campos } = window.ENCOSTA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cria = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
  const form = $('#pedido'), campo = n => form.elements[n];
  const CHAVE = 'encosta-pedido', FOTOS = C.fotos || { min: 6, max: 10 }, DIAS = C.diasAntes || 15;
  const MESES = campos.MESES, calmo = matchMedia('(prefers-reduced-motion: reduce)');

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
  let fotos = [];        // { id, url, nome, texto }
  let aberta = null;     // id da foto que está recebendo texto
  let rosto = null;      // id da foto do cartão
  const audios = {};     // pergunta -> { blob, url, segundos }
  let atual = 'quem', alcance = 0, doResumo = false;

  const telas = $$('.tela-p').map(e => e.dataset.tela);
  const tela = n => $('#t-' + n);
  // quem escreve a própria carta não passa pela tela do tom
  const minhaCarta = () => campo('quemCarta').value === 'cliente';
  const visiveis = () => telas.filter(t => t !== 'pronto' && !(t === 'tom' && minhaCarta()));
  const antesDe = n => visiveis().filter(t => telas.indexOf(t) < telas.indexOf(n));
  const depoisDe = n => telas.filter(t => t === 'pronto' || visiveis().includes(t)).find(t => telas.indexOf(t) > telas.indexOf(n));
  const quem = () => campo('nome').value.trim();
  const texto = n => (campo(n).value || '').trim();
  const iniciais = n => ($(`[data-resposta="${n}"][data-ideal]`)?.dataset.comecos || '').split('|').filter(Boolean);
  // o começo gerado pelo botão não conta como resposta
  const escrito = n => iniciais(n).reduce((t, c) => t.replace(c, ''), texto(n)).trim();
  const temResposta = n => !!(escrito(n) || audios[n]);

  /* ---------- datas ---------- */
  const local = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const hoje = () => local(new Date());
  const faltam = () => Math.round((new Date(campo('data').value + 'T12:00') - new Date(hoje() + 'T12:00')) / 864e5);
  const apertado = () => !!campo('data').value && faltam() < DIAS;
  const porExtenso = iso => { const [a, m, d] = iso.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };
  for (let d = 1; d <= 31; d++) campo('dia').add(new Option(d, d));
  MESES.forEach((m, i) => campo('mes').add(new Option(m, i + 1)));
  for (let a = new Date().getFullYear(); a >= 1930; a--) campo('ano').add(new Option(a, a));

  const desde = () => {
    const d = +campo('dia').value, m = +campo('mes').value, a = +campo('ano').value;
    if (!d && !m && !a) return { vazio: true };
    const existe = a && !(d && !m) && (!d || new Date(a, m - 1, d).getMonth() === m - 1) && new Date(a, (m || 1) - 1, d || 1) <= new Date();
    return { ok: !!existe, texto: [d || '', m ? MESES[m - 1] : '', a].filter(Boolean).join(' de ') };
  };

  /* ---------- lista e calendário ---------- */
  const mostraCampo = (id, valor) => { const b = $('#b-' + id); $('span', b).textContent = valor || b.dataset.vazio; b.classList.toggle('vazio', !valor); };
  const mostraCampos = () => {
    ['relacao', 'ocasiao'].forEach(n => mostraCampo(n, campo(n).value && campo(n).selectedOptions[0].textContent));
    mostraCampo('data', campo('data').value && porExtenso(campo('data').value));
    mostraCampo('desde', desde().texto);
  };
  $$('[data-lista]').forEach(b => b.addEventListener('click', () => campos.abreLista(b, campo(b.dataset.lista), $('#l-' + b.dataset.lista).textContent)));
  const partes = iso => { const [a, m, d] = iso.split('-').map(Number); return { a, m: m - 1, d }; };
  const meioDia = (soma = 0) => { const d = new Date(); return campos.dia(d.getFullYear(), d.getMonth(), d.getDate() + soma); };
  $('#b-data').addEventListener('click', e => campos.abreCalendario(e.currentTarget, {
    titulo: 'Dia em que você vai entregar', min: meioDia(), max: meioDia(730), inicio: meioDia(DIAS),
    valor: campo('data').value ? partes(campo('data').value) : null,
    apertado: d => d < meioDia(DIAS),
    grava: ({ a, m, d }) => { campo('data').value = local(campos.dia(a, m, d)); campos.avisa(campo('data')); }
  }));
  $('#b-desde').addEventListener('click', e => {
    const v = {};
    if (campo('ano').value) { v.a = +campo('ano').value; if (campo('mes').value) { v.m = campo('mes').value - 1; if (campo('dia').value) v.d = +campo('dia').value; } }
    campos.abreCalendario(e.currentTarget, {
      titulo: $('#l-desde').textContent, parcial: true, min: campos.dia(1930, 0, 1), max: meioDia(), valor: v,
      grava: ({ a, m, d }) => { campo('ano').value = a || ''; campo('mes').value = m === undefined ? '' : m + 1; campo('dia').value = d || ''; campos.avisa(campo('ano')); }
    });
  });
  /* escolheu uma data comemorativa e ainda não marcou o dia: já vem preenchido */
  const FESTAS = { 'Dia das Mães': a => segundoDomingo(a, 4), 'Dia dos Namorados': a => campos.dia(a, 5, 12), 'Dia dos Pais': a => segundoDomingo(a, 7) };
  const segundoDomingo = (a, m) => campos.dia(a, m, 8 + (7 - campos.dia(a, m, 1).getDay()) % 7);
  let sugerida = '';
  campo('ocasiao').addEventListener('input', () => {
    if (campo('data').value && campo('data').value !== sugerida) return;
    const f = FESTAS[campo('ocasiao').value], a = new Date().getFullYear();
    sugerida = f ? local(f(a) < meioDia() ? f(a + 1) : f(a)) : '';
    campo('data').value = sugerida;
  });

  /* ---------- perguntas: texto, começo pronto e áudio ---------- */
  const relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const MAXIMO = 180;
  const TOCAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
  const PAUSAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" fill="currentColor"/></svg>';
  const MICROFONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15ZM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const DADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="3.500" width="17" height="17" rx="4.500" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor"><circle cx="8.300" cy="8.300" r="1.600"/><circle cx="15.700" cy="8.300" r="1.600"/><circle cx="12" cy="12" r="1.600"/><circle cx="8.300" cy="15.700" r="1.600"/><circle cx="15.700" cy="15.700" r="1.600"/></g></svg>';
  const recursos = {};
  let gravando = null;

  $$('.resposta').forEach(caixa => {
    const n = caixa.dataset.resposta, curta = 'curta' in caixa.dataset;
    const area = cria('textarea', { id: 'r-' + n, name: n, rows: curta ? 4 : 6, maxLength: 2500 });
    area.setAttribute('aria-labelledby', 'h-' + n);
    area.setAttribute('aria-describedby', `d-${n} dica-${n} e-${n}`);
    const erro = cria('p', { className: 'erro', id: 'e-' + n, hidden: true });
    if (curta) {
      const nada = cria('button', { type: 'button', className: 'ferramenta', textContent: caixa.dataset.comecos });
      nada.addEventListener('click', () => { area.value = caixa.dataset.comecos; campos.avisa(area); });
      area.setAttribute('aria-describedby', `d-${n} e-${n}`);
      caixa.append(area, cria('div', { className: 'som' }, nada), erro);
      return;
    }
    area.placeholder = 'Escreva do seu jeito. Se travar, a gente gera um começo e você termina.';
    const medidor = cria('div', { className: 'medidor', id: 'dica-' + n, innerHTML: '<div class="trilha" aria-hidden="true"><i></i></div><svg aria-hidden="true"><use/></svg><p aria-live="polite"></p>' });

    /* começo sorteado: troca o anterior enquanto ninguém escreveu por cima */
    const gerar = cria('button', { type: 'button', className: 'ferramenta gerar', innerHTML: DADO + '<span>Gerar um começo</span>' });
    let sacola = [], ultimo = '';
    gerar.addEventListener('click', () => {
      if (!sacola.length) sacola = iniciais(n).filter(c => c + ' ' !== ultimo).sort(() => Math.random() - .5);
      let antes = area.value;
      if (ultimo && antes.endsWith(ultimo)) antes = antes.slice(0, -ultimo.length);
      ultimo = sacola.pop() + ' ';
      area.value = (antes.trim() ? antes.trimEnd() + '\n' : '') + ultimo;
      $('span', gerar).textContent = 'Gerar outro';
      if (!calmo.matches) $('svg', gerar).animate({ rotate: ['0deg', '360deg'] }, { duration: 450, easing: 'cubic-bezier(.2,.8,.3,1)' });
      campos.avisa(area);
      // no celular o teclado só abre quando a pessoa toca no texto, para poder sortear de novo
      if (matchMedia('(hover: hover)').matches) { area.focus({ preventScroll: true }); area.setSelectionRange(area.value.length, area.value.length); }
    });

    const som = cria('div', { className: 'som' }, gerar);
    const gravar = cria('button', { type: 'button', className: 'ferramenta gravar', innerHTML: MICROFONE + '<span>Gravar áudio</span>' });
    const arquivo = cria('input', { type: 'file', accept: 'audio/*', className: 'so-leitor', id: 'a-' + n });
    const mandar = cria('label', { className: 'ligacao', htmlFor: 'a-' + n, textContent: 'Mandar um áudio pronto' });
    const aviso = cria('p', { className: 'recado' });
    aviso.setAttribute('role', 'status');
    som.append(gravar, arquivo, mandar);
    caixa.append(area, medidor, som, aviso, erro);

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
      som.append(cria('div', { className: 'audio' }, toca, onda, tempo, fora));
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

  /* ---------- barrinha de detalhes: do vermelho ao verde ---------- */
  const FALAS = {
    risada: [
      'Quanto mais detalhe, mais o presente tem a cara de vocês.',
      'Beleza... A nossa equipe vai tirar leite de pedra 🤣 Onde foi? Quem estava junto?',
      'Já deu pra imaginar a cena. Cada detalhe a mais vira uma pergunta melhor no quiz.',
      'Tá quase! Conta como terminou e {nome} vai rir tudo de novo.',
      'Agora sim. {Nome} vai ler isso e lembrar até da roupa do dia.'
    ],
    mania: [
      'Mania boa é a que todo mundo reconhece na hora.',
      'Só isso? Ninguém é tão normal assim 🤣 Em que hora isso acontece?',
      'Tá pegando fogo. Quanto mais específico, mais {nome} vai se reconhecer.',
      'Falta pouco! Mais uma mania e já dá pra passar vergonha com carinho.',
      'Perfeito. {Nome} vai negar tudo, e todo mundo vai concordar com você.'
    ],
    objeto: [
      'É daqui que sai a brincadeira que só o site dessa pessoa vai ter.',
      'Tá misterioso demais 🤣 Por que isso lembra {nome}?',
      'Tem coisa boa aí. Com a história por trás, a brincadeira fica única.',
      'Quase no ponto! Um detalhe que só vocês sabem e fecha.',
      'Pronto. Disso aí sai uma brincadeira que não existe em outro presente.'
    ],
    carta: [
      'Escreve torto mesmo. A gente arruma e você aprova.',
      'Uma linha? Até bilhete de geladeira tem mais 🤣 Lembra de um dia específico.',
      'Tá bonito. Com um momento de verdade, a carta para de parecer cartão pronto.',
      'Quase lá! Conta o que você sentiu e {nome} vai guardar isso pra sempre.',
      'Essa carta vai ser lida mais de uma vez. Separa o lenço.'
    ]
  };
  const ROSTOS = ['e-quase', 'e-ri', 'e-lingua', 'e-quase', 'e-amei'];
  // quanto a resposta já rende, de 0 a 1. Uns 40 segundos de áudio valem uma resposta completa
  const rende = n => {
    const ideal = +$(`[data-resposta="${n}"]`).dataset.ideal, a = audios[n];
    return Math.min(1, escrito(n).length / ideal + (a ? (a.segundos ? a.segundos / 40 : 1) : 0));
  };
  const CORES = [[200, 55, 45], [240, 170, 30], [52, 146, 84]];
  const corDe = r => { const p = r * 2, i = Math.min(1, Math.floor(p)), f = p - i; return `rgb(${CORES[i].map((c, k) => Math.round(c + (CORES[i + 1][k] - c) * f)).join(' ')})`; };
  const mede = n => {
    const e = $('#dica-' + n), r = rende(n), nivel = !r ? 0 : r < .3 ? 1 : r < .7 ? 2 : r < 1 ? 3 : 4;
    const quemE = quem() || 'essa pessoa';
    const fala = FALAS[n][nivel].replace('{nome}', quemE).replace('{Nome}', quemE[0].toUpperCase() + quemE.slice(1));
    e.style.setProperty('--quanto', r ? Math.max(.05, r) : 0);
    e.style.setProperty('--cor', corDe(r));
    if ($('p', e).textContent === fala) return;
    $('p', e).textContent = fala;
    const subiu = e.dataset.nivel !== undefined && +e.dataset.nivel !== nivel;
    e.dataset.nivel = nivel;
    $('use', e).setAttribute('href', '#' + ROSTOS[nivel]);
    if (subiu && !calmo.matches) { $('svg', e).animate({ scale: [.5, 1.18, 1], rotate: ['-14deg', '6deg', '0deg'] }, { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }); $('p', e).animate({ opacity: [0, 1] }, 260); }
  };

  /* ---------- tom da carta: cor e emojis só depois do clique ---------- */
  const CHUVA = { ri: ['e-ri', 'e-lingua', 'e-ri', 'e-ri', 'e-lingua'], amor: ['e-coracao', 'e-choro', 'e-coracao', 'e-gota', 'e-coracao'], meio: ['e-ri', 'e-coracao', 'e-lingua', 'e-choro'] };
  const MEXE = {
    ri: [{ rotate: ['0deg', '-2deg', '2deg', '-1.6deg', '1.2deg', '0deg'], translate: ['0 0', '0 -5px', '0 0', '0 -3px', '0 0', '0 0'] }, 620],
    amor: [{ scale: [1, 1.035, .995, 1.025, 1] }, 820],
    meio: [{ rotate: ['0deg', '-1.8deg', '1.8deg', '0deg'], scale: [1, 1.02, 1.02, 1] }, 700]
  };
  $$('.tom').forEach(t => {
    const face = $('.tom-face', t), jeito = t.dataset.chuva;
    t.addEventListener('pointerdown', e => { const r = face.getBoundingClientRect(); t.style.setProperty('--x', e.clientX - r.left + 'px'); t.style.setProperty('--y', e.clientY - r.top + 'px'); });
    $('input', t).addEventListener('click', () => {
      if (calmo.matches) return;
      face.animate(...MEXE[jeito]);
      $('.chuva', t)?.remove();
      const chuva = cria('span', { className: 'chuva' }), largura = Math.min(face.offsetWidth, 340), tudo = [];
      chuva.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 16; i++) {
        const tipo = CHUVA[jeito][i % CHUVA[jeito].length], lado = i % 2 ? 1 : -1, acaso = Math.random();
        const boia = tipo === 'e-coracao', cai = tipo === 'e-gota', tam = (boia ? 20 : 28) + acaso * 16;
        const x = lado * (.12 + Math.random() * .42) * largura, alto = 90 + Math.random() * 90, gira = lado * (20 + acaso * 50);
        const e = cria('span', { innerHTML: `<svg><use href="#${tipo}"/></svg>` });
        e.style.width = e.style.height = tam + 'px';
        chuva.append(e);
        const quadros = cai
          ? [{ transform: `translate(${x * .5}px,-20px) scale(.3)`, opacity: 0 }, { transform: `translate(${x * .6}px,0) scale(1)`, opacity: 1, offset: .25 }, { transform: `translate(${x * .6}px,${alto}px) scale(.8)`, opacity: 0, easing: 'ease-in' }]
          : boia
            ? [{ transform: 'translate(0,10px) scale(.2)', opacity: 0 }, { transform: `translate(${x * .5}px,${-alto * .4}px) scale(1) rotate(${lado * 12}deg)`, opacity: 1, offset: .3 }, { transform: `translate(${x * .85}px,${-alto * .8}px) scale(1.05) rotate(${-lado * 12}deg)`, opacity: 1, offset: .65 }, { transform: `translate(${x * .7}px,${-alto * 1.25}px) scale(.9)`, opacity: 0 }]
            : [{ transform: 'translate(0,10px) scale(.2)', opacity: 0, easing: 'cubic-bezier(.15,.7,.4,1)' }, { transform: `translate(${x * .55}px,${-alto}px) scale(1.05) rotate(${gira * .5}deg)`, opacity: 1, offset: .42, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: `translate(${x}px,${30 + alto * .3}px) scale(.9) rotate(${gira * 1.6}deg)`, opacity: 0 }];
        tudo.push(e.animate(quadros, { duration: (boia ? 1700 : 1150) + acaso * 450, delay: i * 38, fill: 'both', easing: 'ease-out' }).finished.catch(() => {}));
      }
      t.append(chuva);
      Promise.all(tudo).then(() => chuva.remove());
    });
  });

  /* ---------- fotos ---------- */
  $('#d-fotos').textContent = `De ${FOTOS.min} a ${FOTOS.max}. Pode ser do celular mesmo. Evite print de tela.`;
  const grade = $('#fotos-grade');
  const poeImagem = (img, semPrevia, f) => {
    img.hidden = false; semPrevia.hidden = true; semPrevia.textContent = f.nome;
    img.onerror = () => { img.hidden = true; semPrevia.hidden = false; };
    if (img.src !== f.url) img.src = f.url;
  };
  const VAZIA = 'O que você escrever aparece aqui.';
  /* a ficha: a foto aberta, o número dela e o texto que fica preso a ela */
  const desenhaFicha = () => {
    const i = fotos.findIndex(f => f.id === aberta), f = fotos[i];
    if (!f) return;
    poeImagem($('#foto-atual'), $('#foto-sem-previa'), f);
    $('#qual-foto').textContent = `${i + 1}/${fotos.length}`;
    $('#legenda-atual').textContent = f.texto || VAZIA;
    $('#legenda-atual').classList.toggle('vago', !f.texto);
    if ($('#sobre-foto').value !== (f.texto || '')) $('#sobre-foto').value = f.texto || '';
    const noCartao = f.id === rosto;
    $('#usar-cartao').setAttribute('aria-pressed', noCartao);
    $('#usar-cartao span').textContent = noCartao ? 'Essa vai no cartão' : 'Usar no cartão';
    $$('li', grade).forEach((li, k) => {
      const g = fotos[k];
      li.classList.toggle('no-ar', g.id === rosto);
      $('.escolhe', li).setAttribute('aria-pressed', g.id === aberta);
      $('.mini', li).textContent = g.texto || '';
    });
  };
  const abreFoto = (id, anima = true) => {
    const mudou = id !== aberta;
    aberta = id;
    desenhaFicha();
    if (mudou && anima && !calmo.matches) $('.revelada').animate({ opacity: [.3, 1], transform: ['rotate(-3deg) scale(.96)', 'rotate(-1.200deg)'] }, { duration: 260, easing: 'cubic-bezier(.2,.9,.25,1)' });
  };
  const passaFoto = s => abreFoto(fotos[(fotos.findIndex(f => f.id === aberta) + s + fotos.length) % fotos.length].id);
  $('#foto-antes').addEventListener('click', () => passaFoto(-1));
  $('#foto-depois').addEventListener('click', () => passaFoto(1));
  $('#sobre-foto').addEventListener('input', e => { const f = fotos.find(x => x.id === aberta); if (f) { f.texto = e.target.value; desenhaFicha(); } });
  $('#usar-cartao').addEventListener('click', () => { rosto = aberta; desenhaFicha(); salva(); });

  const desenhaFotos = () => {
    if (!fotos.some(f => f.id === rosto)) rosto = fotos[0]?.id || null;
    if (!fotos.some(f => f.id === aberta)) aberta = fotos[0]?.id || null;
    grade.replaceChildren(...fotos.map((f, i) => {
      const img = cria('img', { alt: '' }), nome = cria('span', { className: 'sem-previa' });
      poeImagem(img, nome, f);
      const escolhe = cria('button', { type: 'button', className: 'escolhe' }, img, nome, cria('span', { className: 'no-cartao', textContent: 'No cartão' }));
      escolhe.setAttribute('aria-label', `Escrever sobre a foto ${i + 1}`);
      escolhe.addEventListener('click', () => {
        abreFoto(f.id);
        const r = $('.ficha').getBoundingClientRect();
        if (r.top < 0) $('.ficha').scrollIntoView({ block: 'start', behavior: calmo.matches ? 'auto' : 'smooth' });
      });
      const fora = cria('button', { type: 'button', className: 'fora', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' });
      fora.setAttribute('aria-label', `Tirar a foto ${i + 1}`);
      fora.addEventListener('click', () => { URL.revokeObjectURL(f.url); fotos = fotos.filter(x => x !== f); tira('foto:' + f.id); desenhaFotos(); salva(); ($$('.fora', grade)[Math.min(i, fotos.length - 1)] || $('#arquivos')).focus(); });
      return cria('li', {}, escolhe, fora, cria('span', { className: 'mini' }));
    }));
    desenhaFicha();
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
    mostraCampos();
    mostraCarta();
    Object.keys(FALAS).forEach(mede);
    desenhaCartao();
    rotulos();
    progresso();
  };
  const seguir = $('#seguir'), voltar = $('#voltar');
  function mostraCarta() {
    const v = campo('quemCarta').value;
    $('#carta-nos').hidden = v !== 'nos'; $('#carta-minha').hidden = v !== 'cliente';
    const t = texto('cartaPronta').length;
    $('#conta-carta').textContent = t ? `${t} letras. Cabem até 4.000.` : 'Do tamanho que você quiser, até 4.000 letras.';
    if (atual === 'carta') mostraLado();
  }
  function rotulos() {
    const caixa = $(`[data-resposta="${atual}"][data-opcional]`);
    seguir.textContent = doResumo ? 'Voltar ao resumo' : caixa && !temResposta(atual) && (atual !== 'carta' || campo('quemCarta').value === 'nos') ? 'Pular esta' : atual === 'voce' ? 'Ver o resumo' : 'Continuar';
  }

  /* ---------- salvar ---------- */
  let avisoSalvo, podeGuardar = true;
  function salva() {
    const d = Object.fromEntries([...new FormData(form)].filter(([, v]) => typeof v === 'string'));
    delete d.aceite;
    try { localStorage.setItem(CHAVE, JSON.stringify({ ...d, _fotos: fotos.map(({ id, nome, texto }) => ({ id, nome, texto })), _rosto: rosto, _alcance: alcance })); } catch { podeGuardar = false; }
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
    quem: () => { const d = desde(); return [[quem(), 'nome', campo('nome')], [campo('relacao').value, 'relacao', $('#b-relacao')], [d.vazio || d.ok, 'desde', $('#b-desde')]]; },
    ocasiao: () => [[campo('ocasiao').value, 'ocasiao', $('#b-ocasiao')], [campo('data').value && faltam() >= 0, 'data', $('#b-data')]],
    modelo: () => [[campo('modelo').value, 'modelo', $('.modelo:not([hidden]) input')]],
    risada: () => [[temResposta('risada'), 'risada', campo('risada'), 'Escreva ou grave uma história. É dela que sai o quiz.']],
    mania: () => [[temResposta('mania'), 'mania', campo('mania'), 'Conte pelo menos uma mania, escrita ou gravada.']],
    carta: () => [[campo('quemCarta').value, 'quemCarta', $('.autores input')], [!minhaCarta() || texto('cartaPronta'), 'cartaPronta', campo('cartaPronta')]],
    tom: () => [[minhaCarta() || campo('tom').value, 'tom', $('.tom input')]],
    limites: () => [[texto('limites'), 'limites', campo('limites'), 'Se pode tudo, toque em “Nada, pode tudo”.']],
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
      if (alvo?.matches('input:not([type=radio]):not([type=file]),textarea,.seletor')) ok ? alvo.removeAttribute('aria-invalid') : alvo.setAttribute('aria-invalid', 'true');
    });
    const f = falhas(n)[0];
    if (f) { f[2]?.focus({ preventScroll: true }); $('#e-' + f[1]).scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return !f;
  };

  /* ---------- resumo ---------- */
  const montaResumo = () => {
    const falado = n => [escrito(n) && texto(n), audios[n] && `Áudio de ${relogio(audios[n].segundos)}`].filter(Boolean).join('\n');
    const d = desde();
    const linhas = [
      ['quem', 'Pra quem', `${quem()}, ${campo('relacao').value === 'Outra' ? 'outra pessoa' : campo('relacao').value.toLowerCase()}`],
      ['quem', $('#l-desde').textContent.replace(/\?$/, ''), d.ok ? d.texto : ''],
      ['ocasiao', 'Entrega', campo('data').value && `${campo('ocasiao').value}, ${porExtenso(campo('data').value)}`],
      ['modelo', 'Modelo', campo('modelo').value],
      ['risada', 'A história', falado('risada')],
      ['mania', 'O que só essa pessoa faz', falado('mania')],
      ['objeto', 'O que lembra', falado('objeto')],
      ...minhaCarta() ? [['carta', 'Sua carta', texto('cartaPronta')]] : [['carta', 'O que você nunca disse', falado('carta')], ['tom', 'Tom da carta', campo('tom').value]],
      ['limites', 'Não pode aparecer', texto('limites')],
      ['fotos', 'Fotos', fotos.length ? [`${fotos.length} fotos`, ...fotos.map((f, i) => f.texto?.trim() && `Foto ${i + 1}: ${f.texto.trim()}`).filter(Boolean)].join('\n') : ''],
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
    const n = quem(), tom = { 'Mais engraçada': 'engraçada', 'Meio a meio': 'engraçada e emocionante', 'Mais emocionante': 'emocionante' }[campo('tom').value];
    $('#leva').replaceChildren(...[
      `Cartão impresso com a foto e o nome de ${n}`,
      'Aproximação e QR code',
      `Site só sobre ${n}${['Fita', 'Filme', 'Notinha'].includes(campo('modelo').value) ? `, modelo ${campo('modelo').value}` : ''}`,
      `${fotos.length} fotos e a música de vocês`,
      'Quiz e brincadeira feitos da história',
      minhaCarta() ? 'A sua carta, como você escreveu' : `Carta ${tom || 'escrita com o que você contou'}`,
      'Prévia e uma rodada de ajustes',
      '6 meses no ar'
    ].map(t => cria('li', { textContent: t })));
    const cedo = apertado();
    $('#aperto').hidden = !cedo;
    $('#aperto').textContent = cedo ? `Faltam ${faltam()} dias e pedimos ${DIAS}. Antes de pagar, confirme com a gente se dá tempo.` : '';
    $('#pagar').textContent = cedo ? 'Confirmar o prazo no WhatsApp' : 'Pagar no Pix';
  };

  /* ---------- progresso: conta o que já foi feito, inclusive dentro da tela ---------- */
  const PESO = { quem: 12, ocasiao: 10, modelo: 18, risada: 7, mania: 6, objeto: 4, carta: 4, tom: 3, limites: 3, fotos: 13, musica: 8, voce: 12 };
  const media = (...l) => l.filter(Boolean).length / l.length;
  const metadeDa = {
    quem: () => media(quem(), campo('relacao').value, desde().ok), ocasiao: () => media(campo('ocasiao').value, campo('data').value),
    carta: () => minhaCarta() ? media(1, texto('cartaPronta')) : campo('quemCarta').value ? .3 + .7 * rende('carta') : 0,
    modelo: () => media(campo('modelo').value), tom: () => media(campo('tom').value), limites: () => media(texto('limites')),
    fotos: () => Math.min(1, fotos.length / FOTOS.min), musica: () => media(campo('quemMusica').value === 'nos' || texto('musica')),
    voce: () => media(texto('assina'), digitos('zap').length > 9, digitos('cep').length === 8)
  };
  function progresso() {
    const lista = visiveis(), final = atual === 'pronto' || alcance >= telas.indexOf('resumo');
    const chegou = lista.find(t => telas.indexOf(t) >= alcance) || lista[lista.length - 1];
    const antes = lista.filter(t => telas.indexOf(t) < alcance).reduce((s, t) => s + (PESO[t] || 0), 0);
    const p = final ? 100 : Math.max(4, Math.round(antes + (PESO[chegou] || 0) * .9 * (metadeDa[chegou] || (() => rende(chegou)))()));
    $('#linha').style.setProperty('--feito', p / 100);
    $('#etapa-atual').textContent = atual === 'pronto' ? 'Tudo pronto' : final ? 'Falta só conferir' : p >= 80 ? `Quase lá, ${p}%` : `${p}% pronto`;
  }

  /* ---------- andar entre as telas ---------- */

  const LADO = { risada: 'risada', mania: 'mania', objeto: 'objeto', carta: 'carta', resumo: 'resumo' };
  function mostraLado() {
    const lado = atual === 'carta' && campo('quemCarta').value !== 'nos' ? 'cartao' : LADO[atual] || 'cartao';
    $$('[data-lado]').forEach(e => { e.hidden = e.dataset.lado !== lado; });
  }
  const mostra = (n, foco = true) => {
    const indo = telas.indexOf(n) >= telas.indexOf(atual);
    if (n !== atual) { gravando?.para(false); Object.values(audios).forEach(a => a.para?.()); }
    atual = n;
    const i = telas.indexOf(n), lista = visiveis(), final = n === 'pronto', etapa = tela(n).dataset.etapa;
    if (!final) alcance = Math.max(alcance, i);
    telas.forEach(t => { tela(t).hidden = t !== n; });
    document.body.dataset.em = n;
    document.body.dataset.rumo = indo ? 'ida' : 'volta';
    mostraLado();
    $('#lado').hidden = tela(n).classList.contains('larga');
    $('#barra').hidden = final || n === 'resumo';
    voltar.hidden = i === 0 || doResumo;
    $('#linha').classList.toggle('laco', final);
    $$('.etapas button').forEach(b => {
      const primeira = lista.find(t => tela(t).dataset.etapa === b.dataset.etapa);
      b.disabled = final || telas.indexOf(primeira) > alcance;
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
  const barreira = n => antesDe(n).find(t => falhas(t).length);
  const pelaHash = foco => {
    const n = location.hash.slice(1);
    if (!telas.includes(n)) { mostra('quem', foco); return; }
    if (n === 'tom' && minhaCarta()) { history.replaceState(null, '', '#carta'); mostra('carta', foco); return; }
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
    vai(doResumo ? 'resumo' : depoisDe(atual));
    salva();
  });
  voltar.addEventListener('click', () => vai(antesDe(atual).pop()));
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
      quemCarta: 'nos', tom: 'Meio a meio', limites: 'Por que eu estava chorando no dia da escada.', 
      quemMusica: 'cliente', musica: 'Sweet You, Loyalty Freak Music', porque: 'Tocou no carro, no dia da carona. Ela pediu pra aumentar.',
      assina: 'Lu', zap: '(27) 90000-0000', cep: '29000-000'
    });
    const nomes = ['09-retrato', '01-cafe', '02-prova', '03-taxi', '04-aniversario', '05-filme', '06-show', '07-escada', '08-banco'];
    const blobs = await Promise.all(nomes.map(async n => new File([await (await fetch(`exemplos/bia/fotos/${n}.jpg`)).blob()], n + '.jpg', { type: 'image/jpeg' })));
    await recebeFotos(blobs);
    const LEGENDAS = { '03-taxi.jpg': 'Quarenta minutos esperando táxi.', '05-filme.jpg': 'Ela jurou que o filme era leve. Dormi três dias de luz acesa.' };
    fotos.forEach(f => { f.texto = LEGENDAS[f.nome]; });
    desenhaFotos();
    alcance = telas.indexOf('resumo');
    mostra(atual, false); salva();
    $('#aviso-rascunho').textContent = 'Exemplo preenchido. Pode ir avançando.';
  };
  if (C.rascunho) { $('#rascunho').hidden = false; $('#preencher').addEventListener('click', exemplo); }

  desenhaFotos();
  restaura().then(() => { desenhaFotos(); pelaHash(false); });
})();
