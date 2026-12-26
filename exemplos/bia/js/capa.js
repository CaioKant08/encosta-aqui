/* A CAPA: puxar a ponta da fita desfaz o laço, o papel abre e a mesma fita
   desce até virar o varal das fotos. */
(function () {
  const { $, lim, mistura, reduzido, vibra } = U, C = window.CONTEUDO, capa = $("capa");
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);
  $("capa-pra").textContent = "Pra";
  $("capa-nome").textContent = C.nome + ",";
  $("capa-de").textContent = C.de;
  document.title = "Pra " + C.nome;

  let W = 0, H = 0, yf = 0, e = 1, puxada = 0, abrindo = false, t0Abre = 0, dedo = null, solto = false;
  // cada ponta é uma corrente de pontos presa no nó
  const N = 13;
  const ponta = (dx, comp, g) => ({ dx, comp, extra: 0, g: $(g), p: [], livre: false });
  const pontas = [ponta(-1, .2, "capa-ponta-a"), ponta(1, .27, "capa-ponta-b")];
  function mede() {
    W = capa.clientWidth; H = capa.clientHeight; yf = H * .56; e = lim(W / 340, .9, 1.35);
    // o nome ocupa a largura da tela, seja curto ou comprido
    const nome = $("capa-nome");
    nome.style.fontSize = "100px";
    nome.style.fontSize = Math.min(100 * (W - 40) / nome.offsetWidth, H * .23, 240).toFixed(1) + "px";
    $("capa-fita").setAttribute("viewBox", "0 0 " + W + " " + H);
    capa.style.setProperty("--corte", yf + "px"); capa.style.setProperty("--laco", (82 * e).toFixed(0) + "px");
    // a ponta maior para antes do texto, mesmo em tela baixa
    pontas[1].comp = Math.min(.27, (H - yf - 138) / H); pontas[0].comp = pontas[1].comp * .74;
    pontas.forEach(c => {
      c.p = [];
      for (let i = 0; i < N; i++) { const f = i / (N - 1), x = W / 2 + c.dx * (10 + f * 62) * e, y = yf + 12 + f * H * c.comp; c.p.push([x, y, x, y]); }
    });
    desenha();
  }
  function fisica() {
    pontas.forEach((c, k) => {
      const passoC = (H * c.comp + c.extra) / (N - 1);
      c.p.forEach((q, i) => {
        if (!i && !c.livre) return;
        const vx = (q[0] - q[2]) * .93, vy = (q[1] - q[3]) * .93;
        q[2] = q[0]; q[3] = q[1];
        q[0] += vx + (c.livre ? c.dx * .25 : c.dx * .035 * (1 - i / N)); q[1] += vy + (c.livre ? 1.5 : .5);
      });
      for (let r = 0; r < 14; r++) {
        if (!c.livre) { c.p[0][0] = W / 2 + c.dx * 10 * e; c.p[0][1] = yf + 12; }
        if (k === 1 && dedo && !c.livre) { c.p[N - 1][0] = dedo.tx; c.p[N - 1][1] = dedo.ty; }
        for (let i = 1; i < N; i++) {
          const a = c.p[i - 1], b = c.p[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, f = (d - passoC) / d / 2;
          a[0] += dx * f; a[1] += dy * f; b[0] -= dx * f; b[1] -= dy * f;
        }
      }
    });
  }
  function desenha() {
    pontas.forEach((c, k) => {
      const q = FITA.curva(c.p, 7), total = FITA.comprimentos(q).pop();
      FITA.desenha(c.g, q, { larg: 24 * e, ponta: true, torce: s => { const f = s / total; return f < .3 ? f * 1.2 : .36 + Math.PI * (k ? 1 : .92) * lim((f - .3) / .42, 0, 1); } });
    });
    if (!abrindo) FITA.desenha($("capa-faixa"), [[-20, yf], [W / 2, yf], [W + 20, yf]], { larg: 30 * e });
    const k = 1 - puxada, aperta = 1 + puxada * .06;
    $("laco").setAttribute("transform", `translate(${W / 2} ${yf}) scale(${e})`);
    $("alca-e").setAttribute("transform", `rotate(${(-puxada * 18).toFixed(1)}) scale(${(.08 + k * .92).toFixed(3)} ${(.25 + k * .75).toFixed(3)})`);
    $("alca-d").setAttribute("transform", `rotate(${(puxada * 26).toFixed(1)}) scale(${(.05 + k * .95).toFixed(3)} ${(.2 + k * .8).toFixed(3)})`);
    $("no").setAttribute("transform", `scale(${aperta}) rotate(${(-4 + puxada * 14).toFixed(1)})`);
  }
  let proximoPuxao = 0;
  function quadro(t) {
    if (!capa.isConnected) return;
    // de vez em quando a ponta dá um puxãozinho, pra convidar
    if (!dedo && !abrindo && !reduzido) {
      if (!proximoPuxao) proximoPuxao = t + 1400;
      if (t > proximoPuxao) { const q = pontas[1].p[N - 1]; q[2] = q[0] - 5; q[3] = q[1] - 11; proximoPuxao = t + 3600; }
      puxada = Math.max(0, puxada - .06);
      pontas[1].extra = puxada * H * .16;
    }
    fisica(); desenha();
    if (abrindo) abre(t);
    if (capa.isConnected) requestAnimationFrame(quadro);
  }
  const suave = f => f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
  const mola = f => 1 - Math.exp(-6 * f) * Math.cos(f * 13);
  function abre(t) {
    if (!t0Abre) t0Abre = t;
    const s = (t - t0Abre) / 1000;
    puxada = Math.max(puxada, lim(s / .34, 0, 1));
    pontas[1].extra = puxada * H * .16;
    if (s > .3 && !solto) {
      solto = true; $("laco").style.opacity = 0; pontas.forEach(c => { c.livre = true; }); vibra(25); SOM.tecido(.7, .16);
      capa.classList.add("abrindo"); document.body.classList.remove("fechado");
      VARAL.mede(); CONTADOR.mede();
    }
    // a faixa sai do meio da tela e vai até a linha do varal
    const f = lim((s - .42) / .95, 0, 1), g = lim((s - .42) / 1.25, 0, 1), topo = VARAL.topo(), p = [];
    for (let x = -20; x <= W + 20; x += 10) {
      const fim = VARAL.y(x) + topo, onda = Math.sin(x / W * Math.PI) * Math.sin(g * Math.PI * 3) * 34 * (1 - g);
      p.push([x, mistura(yf, fim, suave(f)) + (f > 0 ? onda : 0)]);
    }
    FITA.desenha($("capa-faixa"), p, { larg: mistura(30 * e, VARAL.LARG, mola(f)) });
    if (g >= 1) { VARAL.estreia(); capa.remove(); document.body.classList.add("aberto"); $("varal-titulo").focus({ preventScroll: true }); }
  }
  function abrir() {
    if (abrindo) return;
    abrindo = true; dedo = null;
    SOM.tocar();
    if (reduzido) {
      capa.classList.add("some"); document.body.classList.remove("fechado"); document.body.classList.add("aberto");
      VARAL.mede(); CONTADOR.mede(); VARAL.estreia();
      setTimeout(() => capa.remove(), 300);
    }
  }

  capa.addEventListener("pointerdown", ev => {
    if (abrindo || ev.button) return;
    const q = pontas[1].p[N - 1];
    dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, x0: q[0], y0: q[1], tx: q[0], ty: q[1], andou: 0 };
    try { capa.setPointerCapture(ev.pointerId); } catch (x) { /* ponteiro já solto */ }
  });
  capa.addEventListener("pointermove", ev => {
    if (!dedo || ev.pointerId !== dedo.id) return;
    const dx = ev.clientX - dedo.x, dy = ev.clientY - dedo.y;
    dedo.andou = Math.max(dedo.andou, Math.hypot(dx, dy));
    dedo.tx = dedo.x0 + dx; dedo.ty = dedo.y0 + dy;
    const longe = Math.hypot(dedo.tx - W / 2, dedo.ty - yf) - H * pontas[1].comp;
    puxada = lim(longe / (H * .16), 0, 1);
    pontas[1].extra = Math.max(0, longe);
    if (puxada >= 1) abrir();
  });
  const larga = ev => { if (dedo && ev.pointerId === dedo.id) { const toque = dedo.andou < 8; dedo = null; if (toque && ev.type === "pointerup") abrir(); } };
  capa.addEventListener("pointerup", larga);
  capa.addEventListener("pointercancel", larga);
  $("capa-abrir").addEventListener("click", abrir);

  addEventListener("resize", () => { if (capa.isConnected && !abrindo) mede(); });
  document.fonts.ready.then(() => { if (!abrindo) mede(); });
  mede();
  $("varal-titulo").tabIndex = -1;
  requestAnimationFrame(quadro);
})();
