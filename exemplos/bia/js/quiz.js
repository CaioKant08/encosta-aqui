/* O QUIZ: um nó na fita para cada pergunta. Acertou, o nó abre numa volta e a fita
   estica. Errou, ele aperta e treme. Solto o último, a fita cai e aponta pra carta.
   Nada aqui tranca a página: quem só rolar chega na carta do mesmo jeito. */
(function () {
  const { $, lim, mistura, reduzido, vibra, el } = U, C = window.CONTEUDO.quiz, secao = $("quiz"), raiz = document.documentElement;
  if (!C || !C.perguntas || !C.perguntas.length) { secao.remove(); return; }
  const svg = $("quiz-fita"), caixa = $("quiz-perguntas"), LARG = 20, NS = "http://www.w3.org/2000/svg";
  $("quiz-titulo").textContent = C.titulo;
  const gFita = svg.appendChild(document.createElementNS(NS, "g")), gNos = svg.appendChild(document.createElementNS(NS, "g"));

  let atual = 0, W = 0, H = 0, ALT = 0, altura = 0, meio = 0, naTela = false, rodando = false, queda = 0, caiu = false, folga = 1, vFolga = 0;
  const nos = C.perguntas.map(() => {
    const laco = LACO.novo(gNos);
    return { laco, x: 0, abre: 0, abrindo: false, aperto: 0, vAperto: 0, treme: 0, r: 0, c: 0, puxa: 0 };
  });

  /* ---------- perguntas, todas na mesma casa da grade para a página não pular ---------- */
  const paineis = C.perguntas.map((q, i) => {
    const d = el("div", "pergunta"), h = el("h3", "", q.p), lista = el("div", "opcoes"), fala = el("p", "fala");
    h.id = "quiz-p" + i; h.tabIndex = -1;
    lista.setAttribute("role", "group"); lista.setAttribute("aria-labelledby", h.id);
    fala.setAttribute("aria-live", "polite");
    const bs = q.opcoes.map((o, k) => {
      const b = el("button", "opcao");
      b.type = "button";
      b.appendChild(el("span", "", o));
      b.addEventListener("click", () => responde(i, k));
      lista.appendChild(b);
      return b;
    });
    const texto = el("span"), segue = el("button", "adiante", i < C.perguntas.length - 1 ? "Próximo nó" : "Soltar a fita");
    segue.type = "button"; segue.hidden = true;
    segue.addEventListener("click", () => mostra(i + 1));
    fala.append(texto);
    d.append(h, lista, fala, segue);
    caixa.appendChild(d);
    return { d, h, bs, texto, segue };
  });
  const fim = el("div", "pergunta fim"), fimTexto = el("h3", "", nos.length > 1 ? "Pronto, soltou tudo." : "Pronto, soltou.");
  fimTexto.tabIndex = -1;
  fim.appendChild(fimTexto);
  if (window.CONTEUDO.carta) {
    fim.appendChild(el("p", "", "O que estava amarrado aqui é uma carta. Ela está logo embaixo."));
    const b = el("button", "adiante", "Ler a carta");
    b.type = "button";
    b.addEventListener("click", () => {
      $("carta").scrollIntoView({ behavior: reduzido ? "auto" : "smooth" });
      $("carta-para").focus({ preventScroll: true });
    });
    fim.appendChild(b);
  }
  caixa.appendChild(fim);
  paineis.push({ d: fim, h: fimTexto });
  const visivel = i => paineis.forEach((p, k) => p.d.classList.toggle("vez", k === i));
  visivel(0);

  function responde(i, k) {
    if (i !== atual || nos[i].abrindo) return;
    const q = C.perguntas[i], p = paineis[i], n = nos[i];
    if (k !== q.certa) {
      p.texto.textContent = (q.errou && q.errou[k]) || "Essa não. Tenta outra.";
      p.bs[k].classList.add("nao"); p.bs[k].setAttribute("aria-disabled", "true");
      n.aperto = Math.min(1, n.aperto + .25); n.vAperto = .16; n.treme = reduzido ? 0 : 1;
      vibra([18, 40, 18]); SOM.nota(196, .35, .1);
    } else {
      p.texto.textContent = q.acertou || "Isso.";
      p.bs.forEach((b, j) => { b.classList.toggle("nao", j !== k); b.setAttribute("aria-disabled", "true"); });
      p.bs[k].classList.add("sim");
      p.segue.hidden = false;
      n.abrindo = true; if (reduzido) n.abre = 1;
      vFolga = -.05;
      vibra(26); SOM.tecido(.5, .1); [523, 659, 784].forEach((f, j) => setTimeout(() => SOM.nota(f * (1 + i * .122), .8, .09), 260 + j * 90));
    }
    if (reduzido) pinta(); else acorda();
    // em tela baixa a fala nasce embaixo da dobra: traz ela, sem perder a fita de vista
    const sobra = (p.segue.hidden ? p.texto.parentNode : p.segue).getBoundingClientRect().bottom + 14 - innerHeight;
    if (sobra > 0) scrollBy({ top: Math.min(sobra, svg.getBoundingClientRect().top + meio - 50), behavior: reduzido ? "auto" : "smooth" });
  }
  function mostra(i) {
    atual = i; visivel(i);
    paineis[i].h.focus({ preventScroll: true });
    if (i === nos.length) { queda = reduzido ? 1 : .0001; vibra(30); SOM.tecido(1, .14); }
    if (reduzido) pinta(); else acorda();
    // se a pergunta nova ficou acima da tela, traz a parte da fita de volta
    const t = svg.getBoundingClientRect().top;
    if (t < -30 || t > innerHeight * .5) scrollBy({ top: t - 24, behavior: reduzido ? "auto" : "smooth" });
  }

  /* ---------- desenho ---------- */
  function mede() {
    const topo = $("quiz-titulo").offsetTop + $("quiz-titulo").offsetHeight;
    altura = secao.offsetHeight; W = raiz.clientWidth; H = altura - topo; ALT = caixa.offsetTop - topo; meio = ALT * .6;
    svg.style.top = topo + "px"; svg.style.height = H + "px"; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const l = Math.min(W, 760);
    nos.forEach((n, i) => { n.x = W / 2 + l * ((i + .5) / nos.length - .5); });
    pinta();
  }
  function pinta() {
    const esc = lim(W / 390, .86, 1.25), pts = [], centros = [];
    const baixo = x => { // peso: cada nó puxa a fita, e ela estica conforme eles soltam
      let y = meio + Math.sin(x / W * Math.PI) * 12 * folga;
      nos.forEach(n => { const d = (x - n.x) / 60; y += (1 - n.abre) * 7 * folga * Math.exp(-d * d); });
      return y;
    };
    let x0 = -30;
    nos.forEach((n, i) => {
      const f = n.abre, tr = Math.sin(n.treme * 38) * n.treme * 5 * esc;
      // nó fechado é uma volta pequena; soltando, ela cresce e depois some na fita esticada
      const r = (f < .38 ? mistura(12.5 - n.aperto * 2.5 + n.puxa * 3, 27, suave(f / .38)) : mistura(27, 0, suave((f - .38) / .62))) * esc, c = mistura(3.4, 9, lim(f / .5, 0, 1)) * esc;
      const x = n.x + tr, ini = x - Math.PI * c, fimX = x + Math.PI * c;
      for (let k = x0; k < ini - 5; k += 9) pts.push([k, baixo(k)]);
      const yb = baixo(x);
      for (let k = 0; k <= 40; k++) { const t = k / 40 * Math.PI * 2, px = ini + c * t + r * Math.sin(t); pts.push([px, baixo(px) - r * (1 - Math.cos(t))]); }
      centros.push([x, yb]);
      x0 = fimX + 6;
    });
    for (let k = x0; k <= W + 36; k += 9) pts.push([k, baixo(k)]);
    let ponta = false;
    if (queda > 0) { // pontos espaçados por igual, para a fita não embolar no caminho
      const c = FITA.comprimentos(pts), fim = c[c.length - 1], certos = [];
      for (let i = 0, j = 0; i <= 130; i++) {
        const s = fim * i / 130;
        while (j < pts.length - 2 && c[j + 1] < s) j++;
        const f = lim((s - c[j]) / (c[j + 1] - c[j] || 1), 0, 1);
        certos.push([mistura(pts[j][0], pts[j + 1][0], f), mistura(pts[j][1], pts[j + 1][1], f)]);
      }
      pts.splice(0, pts.length, ...certos);
      // cada ponto solta um pouco depois do vizinho e vai pro caminho que desce
      const alvo = deitada(pts.length);
      pts.forEach((p, i) => {
        const f = suave(lim(queda * 1.55 - i / pts.length * .55, 0, 1)), mexe = Math.sin(i * .22 + queda * 9) * 16 * Math.sin(Math.PI * f);
        p[0] = mistura(p[0], alvo[i][0], f) + mexe; p[1] = mistura(p[1], alvo[i][1], f * f);
      });
      ponta = queda > .3;
    }
    const cs = FITA.comprimentos(pts), sn = centros.map(c => { let m = 0, d = 1e9; pts.forEach((p, i) => { const e = Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]); if (e < d) { d = e; m = cs[i]; } }); return m; });
    const tudo = cs[cs.length - 1];
    FITA.desenha(gFita, pts, { larg: LARG * esc, cs, ponta, torce: s => {
      if (queda > 0) return Math.PI * 2 * suave(lim((s / tudo - 1 + .75 * queda) / .4, 0, 1));
      let a = 0; // perto do nó a fita se aperta
      nos.forEach((n, i) => { const d = (s - sn[i]) / 34; a = Math.max(a, (1 - n.abre) * 1.05 * Math.exp(-d * d)); });
      return a;
    } });
    nos.forEach((n, i) => {
      const v = 1 - lim(n.abre / .3, 0, 1);
      n.laco.g.style.visibility = v > .01 ? "visible" : "hidden";
      if (v > .01) n.laco.poe(centros[i][0], centros[i][1] - 4 * esc, esc * (i === atual ? .86 : .74) * (1 - n.aperto * .12), Math.sin(n.treme * 38) * n.treme * 13 + (i % 2 ? 7 : -5), .0, .0, v);
    });
  }
  const suave = f => f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
  // onde a fita repousa depois de cair: desce pelo lado direito e aponta pra carta
  function deitada(n) {
    const xd = Math.min(W - 34, W / 2 + 330), volta = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (.5 - i / 5); return [W / 2 + Math.cos(a) * 25, meio - 14 + Math.sin(a) * 25]; });
    const q = FITA.curva([[-34, meio - 22], [W * .2, meio + 1], [W / 2 - 34, meio + 10], ...volta, [W / 2 + 32, meio + 15], [W / 2 + (xd - W / 2) * .55, meio + 34], [xd - 6, ALT + 40], [xd + 6, mistura(ALT, H, .4)], [xd - 14, mistura(ALT, H, .7)], [xd - 2, H - 26]], 4);
    return Array.from({ length: n }, (_, i) => q[Math.round(i / (n - 1) * (q.length - 1))]);
  }
  function passo() {
    if (!naTela) { rodando = false; return; }
    let e = 0;
    nos.forEach(n => {
      if (n.abrindo && n.abre < 1) { n.abre = Math.min(1, n.abre + .0145); e = 1; }
      if (n.treme) { n.treme *= .93; if (n.treme < .02) n.treme = 0; e = 1; }
      if (n.puxa) { n.puxa = Math.max(0, n.puxa - .03); e = 1; }
    });
    const quer = 1 - nos.filter(n => n.abrindo).length / nos.length * .8;
    vFolga += (quer - folga) * .05; vFolga *= .88; folga += vFolga;
    if (Math.abs(quer - folga) + Math.abs(vFolga) > .002) e = 1;
    if (queda && queda < 1) { queda = Math.min(1, queda + .0125); e = 1; }
    pinta();
    if (e) requestAnimationFrame(passo); else rodando = false;
  }
  function acorda() { if (!rodando && naTela) { rodando = true; requestAnimationFrame(passo); } }

  new IntersectionObserver(e => { naTela = e[e.length - 1].isIntersecting; acorda(); }).observe(secao);
  addEventListener("resize", () => { if (raiz.clientWidth !== W || secao.offsetHeight !== altura) mede(); });
  document.fonts.ready.then(mede);
  mede();
})();
