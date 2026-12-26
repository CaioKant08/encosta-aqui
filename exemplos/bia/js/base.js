/* Ferramentas usadas por todas as partes, e o som. */
(function () {
  const $ = id => document.getElementById(id);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const mistura = (a, b, f) => a + (b - a) * f;
  const dois = n => String(n).padStart(2, "0");
  const milhar = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vibra = ms => { try { const u = navigator.userActivation; if (navigator.vibrate && (!u || u.hasBeenActive)) navigator.vibrate(ms); } catch (e) { /* sem vibração */ } };
  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }
  const dataExtenso = d => d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  window.U = { $, lim, mistura, dois, milhar, reduzido, vibra, el, dataExtenso };

  /* ---------- som ---------- */
  const C = window.CONTEUDO, musica = $("musica"), botao = $("som"), aviso = $("som-aviso");
  let ctx = null, relogioAviso = 0, querTocar = false;
  musica.volume = .7;
  function liga() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
    } catch (e) { ctx = null; }
  }
  function mostraAviso(t) {
    aviso.textContent = t;
    aviso.classList.add("ver");
    clearTimeout(relogioAviso);
    relogioAviso = setTimeout(() => aviso.classList.remove("ver"), 2600);
  }
  function pinta() {
    botao.classList.toggle("parado", musica.paused);
    botao.setAttribute("aria-label", musica.paused ? "Tocar a música" : "Pausar a música");
  }
  const SOLTAR = ["pointerup", "touchend", "click", "keydown"];
  function tenta(e) {
    SOLTAR.forEach(n => removeEventListener(n, tenta));
    if (querTocar && musica.paused && !botao.contains(e.target)) tocar();
  }
  function tocar() {
    liga();
    if (!C.musica) return;
    querTocar = true;
    if (!musica.src) musica.src = C.musica.arquivo;
    botao.hidden = false;
    const p = musica.play();
    if (p) p.then(() => mostraAviso("♪ " + C.musica.titulo)).catch(() => {
      // o celular só libera o som quando o dedo sai da tela: tenta de novo nessa hora
      SOLTAR.forEach(n => addEventListener(n, tenta));
    });
  }
  function pausar() { querTocar = false; musica.pause(); }
  musica.addEventListener("play", pinta);
  musica.addEventListener("pause", pinta);
  botao.addEventListener("click", e => { e.stopPropagation(); musica.paused ? tocar() : pausar(); });

  // nota curta, tipo caixinha de música
  function nota(freq, dur, vol) {
    if (!ctx || musica.paused) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + .02);
  }
  // sopro de tecido passando
  function tecido(dur, vol) {
    if (!ctx) return;
    const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = b; f.type = "bandpass"; f.Q.value = .8; g.gain.value = vol;
    f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(3200, t + dur);
    s.connect(f).connect(g).connect(ctx.destination); s.start();
  }
  window.SOM = { tocar, pausar, liga, nota, tecido };
})();
