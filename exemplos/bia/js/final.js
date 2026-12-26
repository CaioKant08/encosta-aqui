/* O FINAL: a capa ao contrário. O papel de presente fecha por cima de tudo, a fita
   chega dos dois lados e se amarra de novo, conforme a página rola. */
(function () {
  const { $, lim, mistura, reduzido, vibra, el } = U, C = window.CONTEUDO, F = C.final, secao = $("final"), raiz = document.documentElement;
  const aviso = C.exemplo ? el("p", "aviso", "Site de exemplo. A história é inventada e as fotos são de banco de imagens.") : null;
  if (!F) { // sem despedida, o aviso ainda precisa existir em algum lugar
    secao.replaceChildren(...(aviso ? [aviso] : []));
    secao.className = "so-aviso"; secao.removeAttribute("aria-labelledby");
    if (!aviso) secao.remove();
    return;
  }
  const tela = $("final-tela"), svg = $("final-fita"), cima = tela.querySelector(".papel-cima"), baixo = tela.querySelector(".papel-baixo"), pe = $("final-pe");
  const g = c => svg.querySelector("." + c), laco = LACO.novo(svg), frase = $("final-frase");
  frase.textContent = F.frase;
  if (F.assina) $("final-assina").textContent = F.assina; else $("final-assina").remove();
  if (C.exemplo && C.linkVendas) {
    const a = el("a", "", "Quero dar um");
    a.id = "quero"; a.href = C.linkVendas;
    $("final-botoes").prepend(a);
  }
  if (aviso) pe.appendChild(aviso);
  $("de-novo").addEventListener("click", () => location.reload());

  // sem "sticky" confiável (celular antigo) ou com movimento reduzido, a parte já chega pronta
  const parada = reduzido || !(window.CSS && CSS.supports && CSS.supports("overflow", "clip"));
  if (parada) secao.classList.add("parada");

  let W = 0, H = 0, yf = 0, e = 1, p = 0, v = 0, naTela = false, rodando = false, amarrou = false, pontas = [], mola = 0, vMola = 0;
  const suave = f => f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2, parte = (a, b) => lim((p - a) / (b - a), 0, 1);
  function mede() {
    W = raiz.clientWidth; H = tela.offsetHeight; e = lim(Math.min(W / 340, H / 520), .7, 1.35);
    yf = Math.round(Math.min(H * .53, H - pe.offsetHeight - 96 * e));
    tela.style.setProperty("--corte", yf + "px"); tela.style.setProperty("--laco", (84 * e).toFixed(0) + "px");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    // a frase usa o maior tamanho que couber no papel de cima
    let t = Math.min(W * .108, 62);
    const ass = $("final-assina"), estilo = getComputedStyle(cima), cabe = yf - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom) - (ass ? ass.offsetHeight + 14 : 0);
    frase.style.fontSize = t + "px";
    while (t > 16 && (frase.offsetHeight > cabe || frase.scrollWidth > frase.clientWidth + 1)) { t -= 1; frase.style.fontSize = t + "px"; }
    const livre = Math.min(H * .23, H - pe.offsetHeight - yf - 14);
    pontas = [[-1, .76], [1, 1]].map(([lado, k]) => {
      const c = livre * k, q = FITA.curva([[W / 2 + lado * 9 * e, yf + 10], [W / 2 + lado * 19 * e, yf + c * .34], [W / 2 + lado * 17 * e, yf + c * .7], [W / 2 + lado * 27 * e, yf + c]], 5);
      return { q, cs: FITA.comprimentos(q) };
    });
    p = alvo(); pinta();
  }
  function alvo() {
    if (parada) return 1;
    const r = secao.getBoundingClientRect(), curso = r.height - H;
    return lim(-r.top / (curso - 6), 0, 1);
  }
  function pinta() {
    const fecha = suave(parte(.02, .46)), f = parte(.36, .6), larg = 30 * e;
    cima.style.transform = `translateY(${(-101 * (1 - fecha)).toFixed(2)}%)`;
    baixo.style.transform = `translateY(${(101 * (1 - fecha)).toFixed(2)}%)`;
    cima.style.boxShadow = baixo.style.boxShadow = fecha > 0 && fecha < 1 ? "" : "none"; // fora da tela, a sombra não pode vazar
    // as duas metades da fita chegam das beiradas e se encontram no meio
    const ande = suave(f) * (W / 2 + 40), encontrou = f >= 1;
    [["faixa-e", -1], ["faixa-d", 1]].forEach(([c, lado]) => {
      const pts = [];
      for (let k = 0; k <= 16; k++) { const x = -20 * (1 - k / 16) + k / 16 * (W / 2 + 20); pts.push([lado < 0 ? x : W - x, yf + Math.sin(k / 16 * Math.PI) * 14 * Math.sin(Math.PI * f)]); }
      FITA.desenha(g(c), pts, { larg, ate: ande, ponta: !encontrou });
    });
    const cai = parte(.58, .8), a1 = suave(parte(.62, .84)), a2 = suave(parte(.7, .95)), no = parte(.56, .7);
    pontas.forEach((c, i) => {
      const total = c.cs[c.cs.length - 1];
      FITA.desenha(g(i ? "ponta-b" : "ponta-a"), c.q, { larg: 24 * e, cs: c.cs, ate: total * cai, ponta: true, torce: s => { const k = s / total; return k < .3 ? k * 1.2 : .36 + Math.PI * lim((k - .3) / .42, 0, 1); } });
    });
    laco.g.style.visibility = no > 0 ? "visible" : "hidden";
    laco.poe(W / 2, yf, e * (1 + mola), 0, a1, a2, Math.max(.01, no));
  }
  function passo() {
    if (!naTela) { rodando = false; return; }
    const d = alvo() - p;
    p += lim(d * .14, -.03, .02);
    if (Math.abs(d) < .0012) p = alvo();
    if (p > .95 && !amarrou) { amarrou = true; vMola = .035; vibra(30); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => SOM.nota(f, 1.1, .1), i * 110)); }
    if (p < .6) amarrou = false;
    vMola += -mola * .12; vMola *= .86; mola += vMola;
    pinta();
    if (Math.abs(d) >= .0012 || Math.abs(mola) + Math.abs(vMola) > .001) requestAnimationFrame(passo); else { mola = vMola = 0; rodando = false; }
  }
  function acorda() { if (!rodando && naTela && !parada) { rodando = true; requestAnimationFrame(passo); } }
  const terminar = () => { if (!parada && alvo() < .98) scrollTo({ top: raiz.scrollHeight, behavior: "smooth" }); };

  // tocar no papel termina de amarrar
  tela.addEventListener("click", ev => { if (!ev.target.closest("button, a")) terminar(); });
  secao.addEventListener("focusin", ev => { if (ev.target.matches(":focus-visible")) terminar(); });
  new IntersectionObserver(x => { naTela = x[x.length - 1].isIntersecting; acorda(); }).observe(secao);
  addEventListener("scroll", acorda, { passive: true });
  addEventListener("resize", () => { if (raiz.clientWidth !== W || tela.offsetHeight !== H) mede(); });
  document.fonts.ready.then(mede);
  mede();
})();
