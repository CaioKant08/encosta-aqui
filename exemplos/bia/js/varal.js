/* O VARAL: a fita estica de um lado ao outro e as fotos ficam penduradas nela.
   As fotos rolam de lado com a rolagem normal do celular; aqui entram o peso
   (a fita cede embaixo de cada uma) e o balanço. */
(function () {
  const { $, lim, el, vibra, reduzido } = U, C = window.CONTEUDO;
  const secao = $("varal"), trilho = $("trilho"), svg = $("varal-fita");
  const EXTENSO = ["", "uma", "duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze"], qtd = C.fotos.length;
  $("varal-titulo").textContent = C.fotosTitulo.replace("{nome}", C.nome).replace(qtd === 1 ? "{n} fotos" : "{n}", qtd === 1 ? "uma foto" : EXTENSO[qtd] || qtd);
  // só vira a foto que tem história; as outras só balançam
  const comHistoria = C.fotos.filter(f => f.verso).length;
  let W = 0, H = 0, linha = 0, mostrado = false, rodando = false, antes = 0, velocidade = 0;
  const vistas = new Set();

  const cartas = C.fotos.map((f, i) => {
    const b = el(f.verso ? "button" : "div", "foto" + (f.verso ? " tem-verso" : "")), vira = el("span", "vira"), frente = el("span", "lado frente"), tras = el("span", "lado tras");
    b.style.setProperty("--r", f.r);
    if (f.verso) { b.type = "button"; b.setAttribute("aria-label", nomeDe(f) + " Virar."); }
    const img = new Image();
    img.src = f.src; img.alt = f.verso || f.leg ? "" : "Foto"; img.draggable = false;
    if (i > 2) img.loading = "lazy";
    const quadro = el("span", "quadro");
    quadro.appendChild(img);
    frente.append(quadro, el("span", "leg", f.leg || ""));
    vira.append(frente);
    if (f.verso) { frente.append(el("i", "dobra")); tras.append(el("span", "verso", f.verso)); vira.append(tras); }
    b.append(vira, el("i", "pregador"));
    b.addEventListener("click", () => { if (arrastou) return; f.verso ? virar(i) : balanca(i); });
    b.addEventListener("focus", () => { if (b.matches(":focus-visible")) centraliza(i); });
    trilho.appendChild(b);
    return { b, f, x: 0, peso: 0, vPeso: 0, dy: 0, vDy: 0, ang: 0, vAng: 0, solta: 0, presa: false, nota: [523, 587, 659, 784, 880, 784, 988, 1047][i % 8] };
  });
  function nomeDe(f) { return f.leg ? "Foto: " + f.leg + "." : "Foto."; }
  function balanca(i) {
    cartas[i].vAng += (i % 2 ? 1 : -1) * .02;
    vibra(8); SOM.nota(cartas[i].nota, .7, .06);
    acorda();
  }
  function virar(i) {
    const c = cartas[i], v = c.b.classList.toggle("virada");
    c.b.setAttribute("aria-label", v ? nomeDe(c.f) + " " + c.f.verso + " Desvirar." : nomeDe(c.f) + " Virar.");
    c.vAng += (i % 2 ? 1 : -1) * .012;
    vibra(12);
    SOM.nota(c.nota, .7, .09);
    if (v) { vistas.add(i); conta(); centraliza(i); }
    acorda();
  }
  function conta() {
    const n = vistas.size, t = comHistoria;
    $("varal-dica").textContent = n ? "" : (qtd > 1 ? "Arrasta pro lado. " : "") + (!t ? "" : t === qtd ? "Toca na foto pra ler atrás." : "A de pontinha dobrada tem história atrás.");
    $("varal-conta").textContent = !n ? "" : n === t ? "Você leu todas as histórias." : n + " de " + t + " histórias lidas";
  }
  function centraliza(i) {
    const b = cartas[i].b;
    trilho.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - W / 2, behavior: reduzido ? "auto" : "smooth" });
  }

  function mede() {
    W = document.documentElement.clientWidth; H = secao.offsetHeight;
    linha = $("varal-titulo").offsetTop + $("varal-titulo").offsetHeight + lim((H - 600) * .16 + 12, 12, 54);
    secao.style.setProperty("--linha", linha + "px");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    pinta();
  }
  // altura da fita em cada ponto da tela
  function y(x) {
    const t = lim(x / W, 0, 1), barriga = Math.min(26, W * .05);
    let v = linha + barriga * 4 * t * (1 - t);
    for (const c of cartas) if (c.peso > .001 || c.peso < -.001) {
      const d = (x - c.x) / 95;
      if (d > -3 && d < 3) v += c.peso * 15 * Math.exp(-d * d);
    }
    return v;
  }
  function pinta() {
    const s = trilho.scrollLeft;
    for (const c of cartas) c.x = c.b.offsetLeft + c.b.offsetWidth / 2 - s;
    if (!mostrado) return;
    for (const c of cartas) {
      c.b.style.visibility = c.solta ? "visible" : "hidden";
      if (c.x < -W || c.x > W * 2) continue;
      c.b.style.transform = "translate3d(0," + (y(c.x) + c.dy).toFixed(1) + "px,0) rotate(" + c.ang.toFixed(4) + "rad)";
    }
    const p = [];
    for (let x = -20; x <= W + 20; x += 10) p.push([x, y(x)]);
    FITA.desenha(svg, p, { larg: LARG });
  }
  const LARG = 24;
  function passo() {
    if (!rodando) return;
    const s = trilho.scrollLeft;
    velocidade = velocidade * .7 + (s - antes) * .3; antes = s;
    let energia = Math.abs(velocidade);
    const alvo = lim(-velocidade * .008, -.13, .13);
    cartas.forEach((c, i) => {
      if (c.solta) {
        c.vDy += (0 - c.dy) * .035; c.vDy *= .84; c.dy += c.vDy;
        if (!c.presa && c.dy > -14) { c.presa = true; c.vPeso = .16; c.vAng += i % 2 ? .02 : -.02; }
        if (c.presa) { c.vPeso += (1 - c.peso) * .12; c.vPeso *= .86; c.peso += c.vPeso; }
      }
      const k = .028 + (i % 3) * .004;
      c.vAng += (alvo - c.ang) * k; c.vAng *= .935; c.ang += c.vAng;
      energia += Math.abs(c.vAng) * 60 + Math.abs(c.vPeso) * 4 + Math.abs(c.vDy) + (c.solta ? Math.abs(1 - c.peso) + Math.abs(c.ang) * 8 : 0);
    });
    pinta();
    if (energia < .06) { rodando = false; return; }
    requestAnimationFrame(passo);
  }
  function acorda() {
    if (reduzido) { pinta(); return; }
    if (!rodando && mostrado) { rodando = true; antes = trilho.scrollLeft; requestAnimationFrame(passo); }
  }
  trilho.addEventListener("scroll", acorda, { passive: true });

  // com mouse, arrastar também funciona
  let mouse = null, arrastou = false;
  trilho.addEventListener("pointerdown", e => {
    arrastou = false;
    if (e.pointerType === "mouse" && e.button === 0) mouse = { x: e.clientX, s: trilho.scrollLeft };
  });
  addEventListener("pointermove", e => {
    if (!mouse) return;
    const d = e.clientX - mouse.x;
    if (Math.abs(d) > 6) { arrastou = true; trilho.classList.add("arrasta"); }
    if (arrastou) trilho.scrollLeft = mouse.s - d;
  });
  addEventListener("pointerup", () => { if (mouse) { mouse = null; trilho.classList.remove("arrasta"); } });

  // chamado pela capa quando a fita chega na posição do varal
  function estreia() {
    mostrado = true;
    svg.style.visibility = "visible";
    cartas.forEach((c, i) => {
      if (reduzido) { c.solta = 1; c.presa = true; c.peso = 1; return; }
      c.dy = -H * .8;
      setTimeout(() => { c.solta = 1; acorda(); if (i < 3) SOM.nota(c.nota, .8, .07); }, 120 + Math.min(i, 3) * 170);
    });
    pinta(); acorda();
  }
  addEventListener("resize", mede);
  document.fonts.ready.then(mede);
  mede(); conta();
  window.VARAL = { y, estreia, mede, LARG, topo: () => secao.getBoundingClientRect().top };
})();
