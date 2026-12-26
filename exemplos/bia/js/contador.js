/* O CONTADOR: o Sol e a Lua giram sobre o arco da fita, na hora do relógio de quem
   abriu. Arrastar pra trás gira o céu até o dia em que as duas se conheceram. */
(function () {
  const { $, lim, mistura, dois, milhar, reduzido, vibra, dataExtenso } = U, C = window.CONTEUDO;
  const DIA = 864e5, SINODICO = 29.530588853 * DIA;
  /* A data pode vir com hora, só dia, só mês ou só ano (ver conteudo.js). Sem a data
     completa, começa no primeiro dia possível e só promete o que com certeza passou. */
  const [, aa, mm, dd, hh, mi] = /^(\d{4})(?:-(\d\d))?(?:-(\d\d))?(?:T(\d\d):(\d\d))?/.exec(C.conhecemos);
  const PRECISAO = hh ? "hora" : dd ? "dia" : mm ? "mes" : "ano";
  const inicio = new Date(+aa, mm ? mm - 1 : 0, +(dd || 1), hh ? +hh : 6, hh ? +mi : 45).getTime();
  const tarde = Math.min(Date.now(), PRECISAO === "mes" ? new Date(+aa, +mm, 0, 6, 45).getTime() : PRECISAO === "ano" ? new Date(+aa, 11, 31, 6, 45).getTime() : inicio);
  const arco = $("arco"), raiz = document.documentElement;
  const horaDe = t => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };

  /* ---------- o que contar ---------- */
  const manhas = t => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4 - 6 * 36e5) / DIA);
  const cheias = t => Math.floor((t - Date.UTC(2000, 0, 21, 4, 40)) / SINODICO);
  function festas(t, de) {
    const a = new Date(de).getFullYear(), b = new Date(t).getFullYear();
    let n = 0;
    for (let k = a; k <= b; k++) { const d = new Date(k, C.aniversario[0] - 1, C.aniversario[1]).getTime(); if (d > de && d <= t) n++; }
    return n;
  }
  // conta, singular, plural, arredondamento quando só se sabe o mês e quando só se sabe o ano
  const TODOS = [
    [(t, de) => manhas(t) - manhas(de), "vez que o Sol nasceu", "vezes o Sol nasceu", 10, 100],
    [(t, de) => cheias(t) - cheias(de), "Lua cheia no céu", "Luas cheias no céu", 1, 1],
    [C.aniversario ? festas : () => 0, "aniversário seu", "aniversários seus", 1, 1],
    [(t, de) => Math.floor((t - de) / 800), "batida do seu coração", "batidas do seu coração", 1e6, 1e7]
  ];
  // devolve [número, certeza]: se o começo exato mudaria a conta, vale o menor número possível
  function quanto(m, t) {
    const menos = Math.max(0, m[0](t, tarde)), mais = Math.max(0, m[0](t, inicio));
    if (menos === mais) return [menos, true];
    const passo = m[PRECISAO === "mes" ? 3 : 4];
    return [menos >= passo * 2 ? Math.floor(menos / passo) * passo : menos, false];
  }
  const MODOS = TODOS.filter(m => quanto(m, Date.now())[0] > 0);
  let modo = 0;
  if (C.contadorTitulo) $("contador-titulo").textContent = C.contadorTitulo;
  if (MODOS.length < 2) $("conta-trocar").textContent = "";
  const antes = U.el("span"); antes.id = "conta-antes"; $("conta").prepend(antes);

  /* ---------- o relógio mostra só o que dá para saber ---------- */
  const casas = { hora: ["horas", "minutos", "segundos"], dia: ["anos", "meses", "dias"], mes: ["anos", "meses"], ano: ["anos"] }[PRECISAO].map(n => {
    const p = U.el("p"), b = U.el("b"), r = U.el("span", "", n);
    p.append(b, r); return { p, b, r };
  });
  $("relogio").replaceChildren(...casas.map(c => c.p));
  const UM = { anos: "ano", meses: "mês", dias: "dia" };
  function marca(t) {
    let v;
    if (PRECISAO === "hora") {
      const s = Math.max(0, Math.floor((t - inicio) / 1000));
      v = [milhar(Math.floor(s / 3600)), dois(Math.floor(s / 60) % 60), dois(s % 60)];
    } else {
      const a = new Date(inicio), b = new Date(Math.max(t, inicio));
      if (PRECISAO === "ano") v = [b.getFullYear() - a.getFullYear()];
      else {
        let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(), d = 0;
        if (PRECISAO === "dia") {
          if (b.getDate() < a.getDate()) m--;
          const ult = new Date(a.getFullYear(), a.getMonth() + m + 1, 0).getDate();
          const desde = new Date(a.getFullYear(), a.getMonth() + m, Math.min(a.getDate(), ult));
          d = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - desde) / DIA);
        }
        v = [Math.floor(m / 12), m % 12, d].slice(0, casas.length);
      }
    }
    // "0 anos" não diz nada: some, mas guarda o lugar
    if (PRECISAO === "mes" || PRECISAO === "ano") $("relogio").style.visibility = v.some(Boolean) ? "" : "hidden";
    casas.forEach((c, i) => {
      const x = String(v[i]);
      if (c.b.textContent === x) return;
      c.b.textContent = x;
      if (PRECISAO !== "hora") { const n = casas.length === 1 ? "anos" : ["anos", "meses", "dias"][i]; c.r.textContent = v[i] === 1 ? UM[n] : n; c.p.hidden = !v[i] && i < v.length - 1; }
    });
  }

  /* ---------- cores do céu por hora: alto, meio, horizonte, morro, estrelas ---------- */
  const CEU = [
    [0, "#0b1138", "#18215a", "#2d3a7c", "#0f3a38", 1],
    [4.6, "#141a4e", "#33306f", "#7b4a80", "#123f3b", .8],
    [5.8, "#2f3f8c", "#a34d78", "#f0906a", "#175246", .2],
    [7, "#2b6db0", "#4f88b8", "#f3c98f", "#1b6350", 0],
    [9, "#1b6cb3", "#2a7dbf", "#83c4e6", "#1d6d50", 0],
    [15.5, "#1d6bb0", "#2f7dbb", "#97cbe2", "#1d6a4c", 0],
    [17.2, "#3d5fa3", "#b8566a", "#fbb765", "#1c5c47", 0],
    [18.3, "#352b70", "#8f3b72", "#f07a55", "#164a40", .25],
    [19.6, "#151b50", "#2f2c6b", "#66427d", "#103d3a", .8],
    [24, "#0b1138", "#18215a", "#2d3a7c", "#0f3a38", 1]
  ].map(l => l.map(v => typeof v === "string" ? [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)) : v));
  function corDaHora(h) {
    let i = 0;
    while (i < CEU.length - 2 && h >= CEU[i + 1][0]) i++;
    const a = CEU[i], b = CEU[i + 1], f = (h - a[0]) / (b[0] - a[0]);
    return a.map((v, k) => Array.isArray(v) ? "rgb(" + v.map((n, j) => Math.round(mistura(n, b[k][j], f))).join() + ")" : mistura(v, b[k], f));
  }
  // a névoa entre as fotos e o céu: clara de dia, cor de fim de tarde à noite
  const NEVOA = [[255, 234, 176, 1, 255, 206, 122, 1], [255, 243, 211, 1, 250, 158, 98, 1], [255, 246, 224, .78, 212, 96, 104, .92], [255, 246, 224, .34, 132, 66, 122, .5], [255, 246, 224, 0, 90, 50, 120, 0]];
  let nevoaAntes = -1;
  function nevoa(f) {
    if (Math.abs(f - nevoaAntes) < .02) return;
    nevoaAntes = f;
    NEVOA.forEach((n, i) => $("passagem").style.setProperty("--n" + i, "rgba(" + [0, 1, 2].map(j => Math.round(mistura(n[j], n[j + 4], f))).join() + "," + mistura(n[3], n[7], f).toFixed(3) + ")"));
  }
  (function estrelas() {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, p = [];
    for (let i = 0; i < 90; i++) { const t = .6 + r() * 1.3; p.push(`<circle cx="${(r() * 100).toFixed(1)}%" cy="${(r() * 78).toFixed(1)}%" r="${t.toFixed(1)}" opacity="${(.4 + r() * .6).toFixed(2)}"/>`); }
    $("estrelas").innerHTML = '<svg width="100%" height="100%" fill="#fff6e0">' + p.join("") + "</svg>";
  })();

  /* ---------- medidas e o caminho da fita ---------- */
  const longa = $("fita-longa"), LARG = 24;
  let W = 0, vh = 0, R = 0, RY = 0, cx = 0, yh = 0, base = 0, caminho = [], cs = [], total = 0, sArco = 0, sFim = 0, maxY = [], ate = 0, visivel = false;
  function mede() {
    W = raiz.clientWidth; vh = innerHeight;
    R = Math.min(W * .405, 210, vh * .29); RY = Math.min(R * 1.28, vh * .29);
    raiz.style.setProperty("--raio", R.toFixed(1) + "px"); raiz.style.setProperty("--subida", RY.toFixed(1) + "px");
    base = $("passagem").offsetTop;
    const alt = $("site").offsetHeight - base;
    longa.style.top = base + "px";
    longa.style.height = alt + "px";
    longa.setAttribute("viewBox", "0 0 " + W + " " + alt);
    cx = W / 2;
    yh = $("contador").offsetTop + arco.offsetTop + arco.offsetHeight - base; // linha do horizonte
    const P = $("passagem").offsetHeight, l = Math.min(W, 560), dir = W + 60, esq = -70;
    // entra pela direita, dá uma volta no ar, sai pela esquerda e reaparece atrás do morro
    const solto = FITA.curva([
      [dir, P * .02], [cx + l * .3, P * .13], [cx - l * .1, P * .3], [cx - l * .3, P * .42], [cx - l * .17, P * .55],
      [cx + l * .06, P * .51], [cx + l * .06, P * .37], [cx - l * .1, P * .35], [cx - l * .2, P * .49],
      [cx - l * .05, P * .66], [cx + l * .24, P * .7], [cx + l * .34, P * .79], [cx + l * .12, P * .87], [cx - l * .25, P * .86], [esq, P * .92]
    ], 9);
    const volta = FITA.curva([[esq, P * .92], [esq - 40, yh * .9], [esq, yh + 60], [cx - R, yh + 70]], 14).slice(1);
    const meia = [];
    for (let i = 0; i <= 60; i++) { const a = Math.PI * i / 60; meia.push([cx - R * Math.cos(a), yh - RY * Math.sin(a)]); }
    caminho = solto.concat(volta, meia, [[cx + R, yh + 20], [cx + R, yh + 60]]);
    cs = FITA.comprimentos(caminho);
    sArco = cs[solto.length + volta.length - 1]; sFim = cs[solto.length - 1]; total = cs[cs.length - 1];
    let m = -1e9;
    maxY = caminho.map(p => m = Math.max(m, p[1]));
    ate = 0;
    acorda(); atualiza(true);
  }
  // torce só no trecho solto: no arco a fita fica esticada
  const torce = s => {
    if (s >= sFim) return 0;
    const f = s / sFim;
    return (1 - Math.cos(f * Math.PI * 2 * 1)) * .5 * Math.PI * 2 * Math.sin(f * Math.PI) + f * Math.PI * 4;
  };
  function alvoFita() {
    const yTela = -longa.getBoundingClientRect().top + vh * .68;
    if (yTela >= yh - RY * .4) return total;
    let i = 0;
    while (i < maxY.length - 1 && maxY[i] <= yTela && cs[i] < sFim) i++;
    return cs[i];
  }
  let rodando = false;
  function passo() {
    const alvo = alvoFita(), d = alvo - ate;
    ate += reduzido ? d : lim(d * .13, -90, 60);
    if (Math.abs(d) < .6) ate = alvo;
    FITA.desenha(longa, caminho, { larg: LARG, torce, cs, ate, ponta: ate < total });
    $("roda").style.opacity = lim((ate - sArco) / (total - sArco) * 1.6 - .5, 0, 1).toFixed(3);
    if (ate !== alvo) requestAnimationFrame(passo); else rodando = false;
  }
  function acorda() {
    const r = longa.getBoundingClientRect();
    visivel = r.top < vh && r.bottom > 0;
    if (visivel && !rodando) { rodando = true; requestAnimationFrame(passo); }
  }
  addEventListener("scroll", () => { acorda(); }, { passive: true });

  /* ---------- girar o tempo ---------- */
  // voltas = quantas voltas o céu já deu pra trás; N voltas chegam no primeiro dia
  let voltas = 0, N = 2, vel = 0, estado = "agora", agora0 = Date.now(), chegou = false, relogio = 0;
  function tempo() {
    const agora = estado === "agora" ? Date.now() : agora0;
    if (voltas <= 0) return agora;
    const f = voltas / N, k = 3.2;
    return Math.max(inicio, agora - (agora - inicio) * (Math.exp(k * f) - 1) / (Math.exp(k) - 1));
  }
  function atualiza() {
    const t = tempo(), hora = ((horaDe(estado === "agora" ? Date.now() : agora0) - voltas * 24) % 24 + 24) % 24;
    const c = corDaHora(hora), ceu = $("ceu").style;
    ceu.setProperty("--alto", c[1]); ceu.setProperty("--meio", c[2]); ceu.setProperty("--baixo", c[3]);
    raiz.style.setProperty("--morro", c[4]);
    $("estrelas").style.opacity = c[5].toFixed(2);
    const a = (hora - 6) / 24 * Math.PI * 2, x = -R * Math.cos(a), y = -RY * Math.sin(a);
    $("sol").style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    $("lua").style.transform = `translate(${(-x).toFixed(1)}px,${(-y).toFixed(1)}px)`;
    $("sol").style.opacity = lim((30 - y) / 26, 0, 1); $("lua").style.opacity = lim((30 + y) / 26, 0, 1);
    nevoa(c[5]);
    // fase verdadeira da Lua, vista do Brasil
    const fase = (((t - Date.UTC(2000, 0, 6, 18, 14)) / SINODICO) % 1 + 1) % 1, k = Math.cos(fase * Math.PI * 2), cresce = fase < .5;
    $("lua-luz").setAttribute("d", `M0-32A32 32 0 0 ${cresce ? 0 : 1} 0 32A${Math.abs(32 * k).toFixed(1)} 32 0 0 ${(k > 0) === cresce ? 1 : 0} 0-32Z`);
    const m = MODOS[modo], [n, certo] = m ? quanto(m, t) : [0, true], noComeco = chegou || !m, num = $("conta-numero");
    const txt = noComeco ? COMECO[0] : milhar(n), aprox = !noComeco && !certo && n > 0;
    antes.textContent = aprox ? "pelo menos" : "";
    if (num.textContent !== txt) {
      num.textContent = txt;
      num.style.setProperty("--n", txt.length === 4 ? 5.2 : Math.max(3, txt.length));
    }
    $("conta-unidade").textContent = noComeco ? COMECO[1] : n === 1 ? m[1] : m[2] + (certo && m === TODOS[3] ? " (quase isso)" : "");
    marca(t);
  }
  const di = new Date(inicio), mesNome = di.toLocaleDateString("pt-BR", { month: "long" });
  const quando = { hora: dataExtenso(di) + ", às " + di.getHours() + "h" + (di.getMinutes() ? dois(di.getMinutes()) : ""), dia: dataExtenso(di), mes: mesNome + " de " + aa, ano: aa }[PRECISAO];
  // o que aparece quando o céu chega no começo
  const COMECO = { hora: ["Dia 1", "foi aqui que começou"], dia: ["Dia 1", "foi aqui que começou"], mes: [aa, "foi em " + mesNome + " que começou"], ano: [aa, "foi o ano em que começou"] }[PRECISAO];
  $("girar").textContent = "Girar o céu até " + { hora: "o primeiro dia", dia: "o primeiro dia", mes: quando, ano: aa }[PRECISAO];
  function legenda(primeiro) {
    $("desde").textContent = primeiro ? (PRECISAO === "ano" && C.primeiroDia ? "" : quando[0].toUpperCase() + quando.slice(1) + ".\n") + (C.primeiroDia || "") : "Contando desde " + quando + ".";
    $("contador").classList.toggle("no-inicio", primeiro);
  }
  function prende() {
    if (estado === "agora") {
      agora0 = Date.now();
      N = 2 + ((horaDe(agora0) - horaDe(inicio)) / 24 + 1) % 1;
    }
  }
  function giro() {
    if (estado === "solto") {
      vel *= .955; voltas = lim(voltas + vel, 0, N);
      if (Math.abs(vel) < .0009 || voltas <= 0) { vel = 0; estado = voltas > .002 ? "espera" : "agora"; if (estado === "espera") agenda(1500); }
    }
    verInicio(); atualiza();
    if (estado === "solto") requestAnimationFrame(giro);
  }
  function verInicio() {
    const la = voltas >= N - .0005;
    if (la && !chegou) { chegou = true; vel = 0; vibra(40); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => SOM.nota(f, 1.1, .1), i * 110)); legenda(true); }
    if (!la && chegou && voltas < N - .05) { chegou = false; legenda(false); }
  }
  function agenda(ms) { clearTimeout(relogio); relogio = setTimeout(() => anima(0, 2200), chegou ? 5200 : ms); }
  function anima(para, dur) {
    clearTimeout(relogio);
    const de = voltas, t0 = performance.now(), meu = estado = "anima" + t0;
    $("girar").disabled = para > 0;
    if (reduzido) dur = 1;
    (function quadro(t) {
      if (estado !== meu) { $("girar").disabled = false; return; }
      const f = lim((t - t0) / dur, 0, 1), e = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
      voltas = mistura(de, para, e);
      verInicio();
      if (f < 1) { atualiza(); requestAnimationFrame(quadro); return; }
      $("girar").disabled = false;
      if (para === 0) { voltas = 0; estado = "agora"; } else { estado = "espera"; agenda(5200); }
      atualiza();
    })(t0);
  }
  $("girar").addEventListener("click", () => { prende(); if (voltas >= N - .01) anima(0, 2200); else anima(N, 3600); });

  let dedo = null, girou = false;
  arco.addEventListener("pointerdown", e => {
    if (e.button) return;
    clearTimeout(relogio);
    dedo = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; girou = false;
  });
  arco.addEventListener("pointermove", e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const dx = e.clientX - dedo.x;
    if (!girou) {
      if (Math.abs(dx) < 8) return;
      girou = true; prende(); estado = "dedo";
      try { arco.setPointerCapture(e.pointerId); } catch (x) { /* ponteiro já solto */ }
    }
    const d = -dx / (4 * R) * 1.5;
    voltas = lim(voltas + d, 0, N);
    vel = vel * .5 + d / Math.max(1, (e.timeStamp - dedo.t) / 16.7) * .5;
    dedo.x = e.clientX; dedo.t = e.timeStamp;
    verInicio(); atualiza();
  });
  function larga(e) {
    if (!dedo || e.pointerId !== dedo.id) return;
    if (girou) {
      if (e.timeStamp - dedo.t > 90) vel = 0;
      vel = lim(vel, -.07, .07); estado = "solto"; requestAnimationFrame(giro);
      setTimeout(() => { girou = false; }, 0);
    } else if (voltas > 0) agenda(1500);
    dedo = null;
  }
  arco.addEventListener("pointerup", larga);
  arco.addEventListener("pointercancel", larga);

  $("conta").addEventListener("click", () => {
    if (girou || MODOS.length < 2) return;
    modo = (modo + 1) % MODOS.length;
    vibra(12); SOM.nota([659, 784, 880, 523][modo % 4], .6, .09);
    const n = $("conta");
    n.classList.remove("trocou"); void n.offsetWidth; n.classList.add("trocou");
    atualiza();
  });

  legenda(false);
  addEventListener("resize", mede);
  document.fonts.ready.then(mede);
  mede();
  setInterval(() => { if (estado === "agora") atualiza(); }, 1000);
  window.CONTADOR = { mede, estado: () => ({ voltas, N, estado, ate, total }) };
})();
