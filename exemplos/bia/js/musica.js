/* A MÚSICA: a fita vira a onda do som. Cada batida nasce no pregador e corre pela
   fita. O pregador marca o ponto da música: o que já tocou fica do avesso. O volume vem pronto de audio/onda.js (ferramentas/onda.py),
   porque ligar o <audio> ao WebAudio pode deixar a música muda no iPhone. */
(function () {
  const { $, lim, mistura, reduzido, vibra } = U, C = window.CONTEUDO.musica, secao = $("musica-parte"), raiz = document.documentElement;
  if (!C) { secao.remove(); return; }
  const som = $("musica"), onda = $("onda"), svg = $("onda-fita"), pino = $("onda-pino"), LARG = 17, MARGEM = 30;
  $("musica-titulo").textContent = C.titulo;
  if (C.frase) $("musica-frase").textContent = C.frase; else $("musica-frase").remove();

  const O = window.ONDA, dados = O ? Array.from(O.v, l => parseInt(l, 36) / 35) : null;
  const dura = () => isFinite(som.duration) && som.duration > 0 ? som.duration : dados ? dados.length / O.porSegundo : 180;
  // volume num instante; sem o arquivo da onda, uma batida inventada
  function volume(t) {
    if (t < 0) return 0;
    if (!dados) return .35 + .45 * Math.pow(Math.max(0, Math.cos(t * Math.PI * 1.7)), 4);
    const i = t * O.porSegundo, k = Math.floor(i);
    return mistura(dados[k % dados.length], dados[(k + 1) % dados.length], i - k);
  }
  // desenho da música inteira: parte calma, onda baixa; parte cheia, onda alta
  const FATIAS = 40, geral = [];
  for (let i = 0; i < FATIAS; i++) {
    let s = 0, n = 0;
    for (let t = dura() * i / FATIAS; t < dura() * (i + 1) / FATIAS; t += .1) { s += volume(t); n++; }
    geral.push(s / n);
  }
  const maior = Math.max(...geral, .01);

  let W = 0, H = 0, meio = 0, vivo = 0, vVivo = 0, fase = 0, naTela = false, rodando = false, antes = 0, dedo = null, espera = null, belisca = { x: 0, f: 0, v: 0 }, segundo = -1;
  const xDe = t => MARGEM + lim(t / dura(), 0, 1) * (W - MARGEM * 2);
  const agora = () => espera != null ? espera : som.currentTime || 0;
  function mede() {
    W = raiz.clientWidth; H = onda.offsetHeight; meio = H * .56;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    pinta();
  }
  function altura(x, xp, t) {
    const g = (x / W) * FATIAS - .5, i = lim(Math.floor(g), 0, FATIAS - 2), base = mistura(geral[i], geral[i + 1], lim(g - i, 0, 1)) / maior;
    const d = Math.sqrt((x - xp) * (x - xp) + 260), beira = lim(d / 70, .28, 1);
    // parada, a fita só descansa; a barriga é a mesma do varal
    let y = meio + Math.sin(x / W * Math.PI) * 13 * (1 - vivo * .7) + Math.sin(x / 61 + 1) * 3 * (1 - vivo);
    const forca = reduzido ? .75 : .22 + .78 * volume(t - d / 520);
    y -= Math.cos(d / 12.6 - fase) * 37 * (.42 + .58 * base) * forca * beira * vivo;
    const b = (x - belisca.x) / 46;
    return y + belisca.f * Math.exp(-b * b);
  }
  function pinta() {
    const t = agora(), xp = xDe(t), linha = [];
    for (let x = -24; x <= W + 24; x += 3) linha.push([x, altura(x, xp, t)]);
    const cs = FITA.comprimentos(linha), sp = cs[Math.round((xp + 24) / 3)];
    FITA.desenha(svg, linha, { larg: LARG, cs, torce: s => { const f = lim((sp + 20 - s) / 40, 0, 1); return f * f * (3 - 2 * f) * Math.PI; } });
    const inclina = Math.atan((altura(xp + 5, xp, t) - altura(xp - 5, xp, t)) / 10) * .5;
    pino.style.transform = `translate(${xp.toFixed(1)}px,${altura(xp, xp, t).toFixed(1)}px) rotate(${inclina.toFixed(3)}rad)`;
    if (Math.floor(t) !== segundo) {
      segundo = Math.floor(t);
      const m = s => Math.floor(s / 60) + ":" + U.dois(Math.floor(s) % 60);
      $("onda-tempo").textContent = m(t) + " de " + m(dura());
      pino.setAttribute("aria-valuemax", Math.round(dura())); pino.setAttribute("aria-valuenow", segundo);
      pino.setAttribute("aria-valuetext", m(t) + " de " + m(dura()));
    }
  }
  function passo(q) {
    if (!naTela) { rodando = false; return; }
    const dt = Math.min(50, q - antes || 16) / 16.7; antes = q;
    const alvo = som.paused ? 0 : 1;
    vVivo += (alvo - vivo) * .02 * dt; vVivo *= Math.pow(.8, dt); vivo = lim(vivo + vVivo * dt, 0, 1.1);
    fase += .16 * dt;
    belisca.v += -belisca.f * .09 * dt; belisca.v *= Math.pow(.9, dt); belisca.f += belisca.v * dt;
    pinta();
    if (!alvo && vivo < .003 && Math.abs(belisca.f) + Math.abs(belisca.v) < .05 && !dedo) { vivo = 0; belisca.f = 0; pinta(); rodando = false; return; }
    requestAnimationFrame(passo);
  }
  function acorda() {
    if (reduzido) { vivo = som.paused ? 0 : 1; if (naTela) pinta(); return; }
    if (!rodando && naTela) { rodando = true; antes = 0; requestAnimationFrame(passo); }
  }

  /* ---------- mudar o ponto ---------- */
  function vaiPara(t) {
    t = lim(t, 0, dura() - .5);
    espera = t;
    if (som.readyState > 0) som.currentTime = t;
    else som.addEventListener("loadedmetadata", () => { if (espera != null) som.currentTime = espera; }, { once: true });
    acorda(); if (!rodando) pinta();
  }
  som.addEventListener("seeked", () => { if (!dedo) espera = null; });
  const doDedo = e => (e.clientX - onda.getBoundingClientRect().left - MARGEM) / (W - MARGEM * 2) * dura();
  onda.addEventListener("pointerdown", e => {
    if (e.button) return;
    dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, andou: false };
  });
  onda.addEventListener("pointermove", e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    if (!dedo.andou) {
      if (Math.abs(e.clientX - dedo.x) < 7) return;
      dedo.andou = true;
      try { onda.setPointerCapture(e.pointerId); } catch (x) { /* ponteiro já solto */ }
    }
    // enquanto arrasta, só o pregador anda; a música pula quando o dedo solta
    espera = lim(doDedo(e), 0, dura() - .5);
    belisca.x = e.clientX; belisca.f = lim(belisca.f + (e.clientY - dedo.y - belisca.f) * .3, -26, 26); belisca.v = 0;
    acorda(); if (reduzido) pinta();
  });
  function solta(e) {
    if (!dedo || e.pointerId !== dedo.id) return;
    const d = dedo; dedo = null;
    if (e.type === "pointercancel" && !d.andou) return; // era só a página rolando
    if (!d.andou) { belisca.x = e.clientX; belisca.v = 9; vibra(12); }
    vaiPara(d.andou ? espera : doDedo(e));
    if (som.paused) SOM.tocar();
  }
  onda.addEventListener("pointerup", solta);
  onda.addEventListener("pointercancel", solta);
  pino.addEventListener("keydown", e => {
    const passoT = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 20, PageDown: -20 }[e.key];
    if (passoT) vaiPara(agora() + passoT);
    else if (e.key === "Home") vaiPara(0);
    else if (e.key === "Enter" || e.key === " ") som.paused ? SOM.tocar() : SOM.pausar();
    else return;
    e.preventDefault();
  });
  function dica() { $("onda-dica").textContent = som.paused ? "Toca na fita pra ouvir." : "Arrasta pra mudar o ponto."; acorda(); }
  som.addEventListener("play", dica);
  som.addEventListener("pause", dica);
  som.addEventListener("timeupdate", () => { if (naTela && !rodando) pinta(); });
  dica();

  new IntersectionObserver(e => { naTela = e[e.length - 1].isIntersecting; acorda(); }).observe(onda);
  addEventListener("resize", () => { if (raiz.clientWidth !== W || onda.offsetHeight !== H) mede(); });
  document.fonts.ready.then(mede);
  mede();
})();
