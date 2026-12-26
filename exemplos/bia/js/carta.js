/* A CARTA: chega dobrada e amarrada. Conforme a página sobe, o laço solta, a dobra
   abre e a fita vai pro alto do papel, onde passa por dois cortes e fica segurando
   a folha. Depois disso nada mais se mexe: é hora de ler. */
(function () {
  const { $, lim, mistura, reduzido, el } = U, C = window.CONTEUDO.carta, secao = $("carta"), raiz = document.documentElement;
  if (!C || !(C.texto && C.texto.length)) { secao.remove(); return; }
  const folha = $("carta-folha"), cima = folha.querySelector(".carta-cima"), baixo = folha.querySelector(".carta-baixo"), dentro = folha.querySelector(".carta-dentro");
  const svg = $("carta-fita"), faixa = svg.querySelector(".faixa"), laco = LACO.novo(svg), costas = folha.querySelector(".carta-costas"), cortes = $("carta-cortes");
  if (C.para) $("carta-para").textContent = C.para; else { $("carta-para").textContent = "Carta"; $("carta-para").className = "so-leitor"; }
  const paragrafos = [].concat(C.texto).map(t => el("p", "", t));
  const assina = C.assina ? el("p", "carta-assina", C.assina) : null;

  let W = 0, H = 0, topo = 0, altCima = 0, altBaixo = 0, aba = 0, p = 0, naTela = false, rodando = false;
  const suave = f => f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;

  // em cima ficam o nome e os primeiros parágrafos, até meia tela; o resto vai na dobra
  function divide() {
    cima.append(...paragrafos);
    dentro.replaceChildren(...(assina ? [assina] : []));
    for (let i = paragrafos.length - 1; i > 0 && cima.offsetHeight > innerHeight * .5; i--) dentro.prepend(paragrafos[i]);
  }
  function mede() {
    W = raiz.clientWidth;
    divide();
    altCima = cima.offsetHeight; altBaixo = baixo.offsetHeight; topo = folha.offsetTop;
    // dobrada, a aba cobre a parte de cima e deixa o nome aparecendo
    aba = Math.min(altBaixo, Math.max(90, altCima - $("carta-para").offsetTop - $("carta-para").offsetHeight - 22));
    costas.style.height = aba + "px";
    // carta curta ganha chão embaixo, para dar tempo de abrir e ler antes do final chegar
    secao.style.paddingBottom = Math.round(Math.max(innerHeight * .24, innerHeight * .94 - altCima - altBaixo)) + "px";
    H = secao.offsetHeight;
    folha.style.perspectiveOrigin = "50% " + altCima + "px";
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    cortes.style.top = topo + "px";
    pinta();
  }
  function alvo() {
    if (reduzido) return 1;
    return lim((innerHeight * .56 - folha.getBoundingClientRect().top) / (innerHeight * .4), 0, 1);
  }
  function pinta() {
    const solta = lim(p / .34, 0, 1), dobra = suave(lim((p - .24) / .7, 0, 1)), sobe = suave(lim((p - .3) / .5, 0, 1));
    baixo.style.transform = dobra >= 1 ? "none" : `rotateX(${(180 * (1 - dobra)).toFixed(2)}deg)`;
    // passada a metade do giro, o resto do papel desenrola pra baixo
    const vis = dobra < .5 ? aba : mistura(aba, altBaixo, (dobra - .5) * 2);
    dentro.style.clipPath = dobra >= 1 ? "none" : `inset(0 0 ${(altBaixo - vis).toFixed(1)}px 0)`;
    baixo.style.setProperty("--sombra", (.2 * Math.sin(Math.PI * dobra) + .02 * (1 - dobra)).toFixed(3));
    const y0 = topo + altCima - aba * .5, y = mistura(y0, topo + 27, sobe), larg = mistura(24, 20, sobe), pts = [];
    // ao soltar, a faixa bambeia um pouco e depois estica
    for (let x = -24; x <= W + 24; x += 12) pts.push([x, y + Math.sin(x / W * Math.PI) * (Math.sin(sobe * Math.PI) * 22 + 2)]);
    FITA.desenha(faixa, pts, { larg });
    laco.g.style.opacity = lim((1 - solta) * 4, 0, 1).toFixed(2);
    laco.poe(W / 2, y0 + 2, .78, 0, 1 - solta, 1 - solta, mistura(1, .7, solta));
    cortes.style.opacity = lim((p - .86) / .12, 0, 1).toFixed(2);
  }
  function passo() {
    if (!naTela) { rodando = false; return; }
    const quer = Math.max(p, alvo()), d = quer - p; // depois de aberta, não fecha de novo
    p += lim(d * .1, 0, .018);
    if (quer >= 1 && p > .996) p = 1;
    if (d > .0015 || p === 1) pinta();
    if (d > .0015) requestAnimationFrame(passo); else rodando = false;
  }
  function acorda() { if (!rodando && naTela && p < 1) { rodando = true; requestAnimationFrame(passo); } }

  // quem não rola também abre: tocar na carta dobrada leva ela pro lugar de leitura
  folha.addEventListener("click", () => { if (p < .9) scrollBy({ top: folha.getBoundingClientRect().top - innerHeight * .2, behavior: "smooth" }); });
  // enquanto o papel passa atrás do botão de som, o botão encolhe pra margem e não cobre o texto
  function margem() {
    const r = folha.getBoundingClientRect();
    document.body.classList.toggle("lendo", W < 720 && r.top < innerHeight - 20 && r.bottom > innerHeight - 70);
  }
  addEventListener("scroll", margem, { passive: true });
  new IntersectionObserver(e => { naTela = e[e.length - 1].isIntersecting; acorda(); }).observe(secao);
  addEventListener("scroll", acorda, { passive: true });
  addEventListener("resize", () => { if (raiz.clientWidth !== W) mede(); else acorda(); });
  document.fonts.ready.then(mede);
  if (reduzido) p = 1;
  mede();
})();
