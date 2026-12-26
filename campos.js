/* LISTA E CALENDÁRIO com a cara do site, no lugar dos do navegador.
   Os campos de verdade (select e input) continuam no HTML, escondidos: é deles que o criar.js lê.
   No computador abre embaixo do campo; no celular sobe do pé da tela. */
window.ENCOSTA.campos = (() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cria = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const SETA = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ANTES = SETA('m14.500 6-6 6 6 6'), DEPOIS = SETA('m9.500 6 6 6-6 6'), FECHAR = SETA('m7 7 10 10M17 7 7 17');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), estreita = matchMedia('(max-width: 640px)');

  /* ---------- a caixa que abre ---------- */
  const caixa = cria('dialog', { className: 'caixa' });
  document.body.append(caixa);
  let dono = null, teclas = null;
  // folga: mede onde a caixa ficaria se a página pudesse rolar à vontade
  const coloca = folga => {
    if (!dono) return;
    if (estreita.matches) { caixa.removeAttribute('style'); return; }
    // o campo pode estar no meio do pulinho do clique: mede pelo centro, no tamanho cheio
    const q = dono.getBoundingClientRect(), L = dono.offsetWidth, A = dono.offsetHeight;
    const r = { left: q.left + (q.width - L) / 2, width: L, top: q.top + (q.height - A) / 2, bottom: q.top + (q.height + A) / 2 };
    const lista = caixa.classList.contains('de-lista');
    caixa.style.width = lista ? r.width + 'px' : '';
    const h = caixa.offsetHeight, embaixo = innerHeight - r.bottom > h + 16 || r.top < h + 16;
    caixa.style.left = Math.max(8, Math.min(r.left, innerWidth - caixa.offsetWidth - 8)) + scrollX + 'px';
    caixa.style.top = Math.max(8, embaixo ? Math.min(r.bottom + 8, folga ? Infinity : innerHeight - h - 8) : r.top - h - 8) + scrollY + 'px';
    caixa.style.transformOrigin = embaixo ? '20% 0' : '20% 100%';
  };
  const abre = (botao, tipo, nome) => {
    dono = botao;
    caixa.className = 'caixa ' + tipo;
    caixa.setAttribute('aria-label', nome);
    botao.setAttribute('aria-expanded', 'true');
    if (estreita.matches) document.documentElement.classList.add('parada');
    caixa.showModal();
    coloca(true);
    if (!estreita.matches) {
      const sobra = parseFloat(caixa.style.top) - scrollY + caixa.offsetHeight + 12 - innerHeight;
      if (sobra > 0) scrollBy({ top: sobra, behavior: 'instant' });
      coloca();
    }
  };
  let fechando = false;
  const fecha = async (espera = 0) => {
    if (fechando || !caixa.open) return;
    fechando = true;
    if (espera) await new Promise(ok => setTimeout(ok, espera));
    if (!calmo.matches) await caixa.animate(estreita.matches ? { transform: ['none', 'translateY(100%)'] } : { opacity: [1, 0], transform: ['none', 'scale(.98)'] }, { duration: estreita.matches ? 200 : 120, easing: 'ease-in' }).finished.catch(() => {});
    caixa.close();
    fechando = false;
  };
  caixa.addEventListener('close', () => {
    document.documentElement.classList.remove('parada');
    dono?.setAttribute('aria-expanded', 'false');
    dono?.focus({ preventScroll: true });
    dono = teclas = null;
  });
  caixa.addEventListener('cancel', e => { e.preventDefault(); fecha(); });
  caixa.addEventListener('click', e => { if (e.target === caixa) fecha(); });
  caixa.addEventListener('keydown', e => teclas?.(e));
  addEventListener('resize', () => coloca());
  const topo = titulo => {
    const x = cria('button', { type: 'button', className: 'fechar', innerHTML: FECHAR });
    x.setAttribute('aria-label', 'Fechar');
    x.addEventListener('click', () => fecha());
    return cria('div', { className: 'caixa-topo' }, cria('p', { textContent: titulo }), x);
  };
  const avisa = campo => campo.dispatchEvent(new Event('input', { bubbles: true }));

  /* ---------- lista ---------- */
  const abreLista = (botao, select, titulo) => {
    const opcao = o => {
      const b = cria('button', { type: 'button', textContent: o.textContent });
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', o.selected);
      b.tabIndex = -1;
      b.addEventListener('click', () => {
        opcoes.forEach(x => x.setAttribute('aria-selected', x === b));
        select.value = o.value;
        avisa(select);
        fecha(calmo.matches ? 0 : 200);
      });
      return b;
    };
    const lista = cria('div', { className: 'lista' });
    lista.setAttribute('role', 'listbox');
    lista.setAttribute('aria-label', titulo);
    [...select.children].forEach(f => {
      if (f.tagName !== 'OPTGROUP') { if (f.value) lista.append(opcao(f)); return; }
      const g = cria('div', { className: 'grupo' }, cria('p', { textContent: f.label }), ...[...f.children].map(opcao));
      g.setAttribute('role', 'group');
      g.setAttribute('aria-label', f.label);
      lista.append(g);
    });
    const opcoes = $$('[role=option]', lista);
    caixa.replaceChildren(topo(titulo), lista);
    teclas = e => {
      const i = opcoes.indexOf(document.activeElement);
      const p = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: opcoes.length - 1 }[e.key];
      if (p !== undefined) { e.preventDefault(); opcoes[(p + opcoes.length) % opcoes.length].focus(); return; }
      if (e.key.length === 1 && e.key !== ' ') opcoes.find((o, k) => k > i && o.textContent.toLowerCase().startsWith(e.key.toLowerCase()))?.focus();
    };
    abre(botao, 'de-lista', titulo);
    (opcoes.find(o => o.getAttribute('aria-selected') === 'true') || opcoes[0]).focus({ preventScroll: true });
  };

  /* ---------- calendário ---------- */
  const dia = (a, m, d) => new Date(a, m, d, 12);
  const mesmo = (x, y) => x && y && x.toDateString() === y.toDateString();
  /* o: { titulo, min, max, valor: {a, m, d}, parcial, apertado(data), grava({a, m, d}) }
     parcial: começa pelo ano e aceita parar no ano ou no mês */
  const abreCalendario = (botao, o) => {
    const v = o.valor || {}, POR_PAGINA = 20;
    const agora = dia(...(h => [h.getFullYear(), h.getMonth(), h.getDate()])(new Date()));
    const comeco = v.a ? dia(v.a, v.m ?? 0, v.d ?? 1) : o.inicio || agora;
    let a = comeco.getFullYear(), m = comeco.getMonth();
    let nivel = !o.parcial || v.d ? 'dia' : v.m !== undefined ? 'mes' : 'ano';
    let ultimoAno = o.max.getFullYear() - Math.floor((o.max.getFullYear() - a) / POR_PAGINA) * POR_PAGINA;

    const antes = cria('button', { type: 'button', className: 'vira-pagina', innerHTML: ANTES });
    const depois = cria('button', { type: 'button', className: 'vira-pagina', innerHTML: DEPOIS });
    const nome = cria('button', { type: 'button', className: 'nome-mes' });
    nome.setAttribute('aria-live', 'polite');
    const corpo = cria('div', { className: 'corpo' });
    const pe = cria('div', { className: 'pe' });

    const botaoDe = (texto, rotulo, ligado, marcado, faz) => {
      const b = cria('button', { type: 'button', textContent: texto, disabled: !ligado });
      b.setAttribute('aria-label', rotulo);
      b.setAttribute('aria-pressed', !!marcado);
      b.tabIndex = -1;
      b.addEventListener('click', () => faz(b));
      return b;
    };
    const escolhe = (r, b) => {
      if (b) { $$('[aria-pressed=true]', corpo).forEach(x => x.setAttribute('aria-pressed', false)); b.setAttribute('aria-pressed', true); }
      o.grava(r);
      fecha(b && !calmo.matches ? 200 : 0);
    };
    const muda = (n, sentido) => { nivel = n; desenha(sentido); };
    const passa = s => {
      if (nivel === 'dia') { const d = dia(a, m + s, 1); a = d.getFullYear(); m = d.getMonth(); }
      else if (nivel === 'mes') a += s;
      else ultimoAno += s * POR_PAGINA;
      desenha(s);
    };
    const limite = s => {
      if (nivel === 'dia') return s < 0 ? dia(a, m, 0) < o.min : dia(a, m + 1, 1) > o.max;
      if (nivel === 'mes') return s < 0 ? a <= o.min.getFullYear() : a >= o.max.getFullYear();
      return s < 0 ? ultimoAno - POR_PAGINA < o.min.getFullYear() : ultimoAno >= o.max.getFullYear();
    };

    function desenha(sentido = 0, foca = true) {
      const grade = cria('div', { className: 'grade g-' + nivel });
      if (nivel === 'ano') {
        nome.textContent = `${ultimoAno - POR_PAGINA + 1} a ${ultimoAno}`;
        for (let x = ultimoAno - POR_PAGINA + 1; x <= ultimoAno; x++) grade.append(botaoDe(x, x, x >= o.min.getFullYear() && x <= o.max.getFullYear(), x === v.a, () => { a = x; muda('mes', 1); }));
      } else if (nivel === 'mes') {
        nome.textContent = a;
        MESES.forEach((n, x) => grade.append(botaoDe(n.slice(0, 3), `${n} de ${a}`, dia(a, x + 1, 0) >= o.min && dia(a, x, 1) <= o.max, a === v.a && x === v.m, () => { m = x; muda('dia', 1); })));
      } else {
        nome.textContent = `${MESES[m]} de ${a}`;
        const sem = cria('div', { className: 'semana' }, ...SEMANA.map(s => cria('span', { textContent: s.slice(0, 3) })));
        sem.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < dia(a, m, 1).getDay(); i++) grade.append(cria('i'));
        for (let x = 1; x <= dia(a, m + 1, 0).getDate(); x++) {
          const d = dia(a, m, x), perto = d >= o.min && o.apertado?.(d);
          const b = botaoDe(x, `${SEMANA[d.getDay()]}, ${x} de ${MESES[m]} de ${a}${perto ? ', prazo apertado' : ''}`, d >= o.min && d <= o.max, a === v.a && m === v.m && x === v.d, el => escolhe({ a, m, d: x }, el));
          b.classList.toggle('perto', !!perto);
          if (mesmo(d, agora)) b.setAttribute('aria-current', 'date');
          grade.append(b);
        }
        corpo.replaceChildren(sem, grade);
      }
      if (nivel !== 'dia') corpo.replaceChildren(grade);
      if (sentido && !calmo.matches) grade.animate({ opacity: [0, 1], transform: [`translateX(${sentido * 14}px)`, 'none'] }, { duration: 200, easing: 'cubic-bezier(.2,.9,.25,1)' });

      antes.disabled = limite(-1);
      depois.disabled = limite(1);
      const de = { dia: 'Mês', mes: 'Ano', ano: 'Página' }[nivel];
      antes.setAttribute('aria-label', `${de} anterior`);
      depois.setAttribute('aria-label', `${de === 'Página' ? 'Próxima' : 'Próximo'} ${de.toLowerCase()}`);
      nome.disabled = nivel === 'ano';

      pe.replaceChildren();
      const link = (t, f) => { const b = cria('button', { type: 'button', className: 'ligacao', textContent: t }); b.addEventListener('click', f); return b; };
      if (o.parcial && nivel === 'ano') pe.append(cria('span', { textContent: 'Comece pelo ano.' }));
      if (o.parcial && nivel === 'mes') pe.append(link('Só lembro o ano', () => escolhe({ a })));
      if (o.parcial && nivel === 'dia') pe.append(link('Só lembro o mês', () => escolhe({ a, m })));
      if (o.parcial && v.a) pe.append(link('Limpar', () => escolhe({})));
      if (o.apertado && nivel === 'dia') pe.append(cria('span', { className: 'explica-perto', textContent: 'prazo apertado, confirme com a gente' }));

      const livres = $$('.grade button:not(:disabled)', corpo);
      const alvo = $$('[aria-pressed=true]:not(:disabled)', corpo)[0] || (sentido < 0 ? livres.at(-1) : livres[0]);
      if (alvo) { alvo.tabIndex = 0; if (foca) alvo.focus({ preventScroll: true }); }
    }

    antes.addEventListener('click', () => { passa(-1); (antes.disabled ? depois : antes).focus(); });
    depois.addEventListener('click', () => { passa(1); (depois.disabled ? antes : depois).focus(); });
    nome.addEventListener('click', () => {
      if (nivel === 'mes') ultimoAno = o.max.getFullYear() - Math.floor((o.max.getFullYear() - a) / POR_PAGINA) * POR_PAGINA;
      muda(nivel === 'dia' ? 'mes' : 'ano', 0);
    });
    teclas = e => {
      const col = { dia: 7, mes: 3, ano: 4 }[nivel];
      const p = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -col, ArrowDown: col }[e.key];
      const pag = { PageUp: -1, PageDown: 1 }[e.key];
      if (pag) { e.preventDefault(); if (!limite(pag)) passa(pag); return; }
      if (!p || !document.activeElement.closest('.grade')) return;
      e.preventDefault();
      const todos = $$('.grade button', corpo), i = todos.indexOf(document.activeElement) + p;
      if (todos[i]) { if (!todos[i].disabled) { document.activeElement.tabIndex = -1; todos[i].tabIndex = 0; todos[i].focus(); } return; }
      if (!limite(Math.sign(p))) passa(Math.sign(p));
    };
    caixa.replaceChildren(topo(o.titulo), cria('div', { className: 'folheia' }, antes, nome, depois), corpo, pe);
    desenha(0, false);
    abre(botao, 'de-calendario', o.titulo);
    ($$('.grade [tabindex="0"]', corpo)[0] || nome).focus({ preventScroll: true });
  };

  return { abreLista, abreCalendario, avisa, dia, MESES };
})();
