/* AS MANIAS: a fita passa pelo retrato e dá uma volta em cada detalhe. Tocar na
   volta amarra um lacinho nela e solta uma etiqueta com o texto. A volta nunca
   cobre o rosto: se o detalhe está nele, ela fica do lado e um fio aponta o lugar.
   Aqui também mora o LACO, a cópia do laço da capa que as outras partes usam. */
(function () {
  const { $, lim, mistura, reduzido, vibra, el } = U, NS = "http://www.w3.org/2000/svg", raiz = document.documentElement;

  /* ---------- o laço, copiado da capa antes de ela sair da página ---------- */
  const modelo = $("laco").cloneNode(true);
  window.LACO = {
    novo(pai) {
      const g = modelo.cloneNode(true), pega = id => { const p = g.querySelector("#" + id); p.removeAttribute("id"); return p; };
      const e = pega("alca-e"), d = pega("alca-d"), no = pega("no");
      g.removeAttribute("id"); pai.appendChild(g);
      // e1, e2 e n vão de 0 (solto) a 1 (amarrado)
      return { g, no, poe(x, y, escala, giro, e1, e2, n) {
        g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${giro.toFixed(1)}) scale(${escala.toFixed(3)})`);
        e.setAttribute("transform", `rotate(${(-(1 - e1) * 18).toFixed(1)}) scale(${mistura(.05, 1, e1).toFixed(3)} ${mistura(.2, 1, e1).toFixed(3)})`);
        d.setAttribute("transform", `rotate(${((1 - e2) * 26).toFixed(1)}) scale(${mistura(.05, 1, e2).toFixed(3)} ${mistura(.2, 1, e2).toFixed(3)})`);
        no.setAttribute("transform", `rotate(${(-4 + (1 - n) * 14).toFixed(1)}) scale(${n.toFixed(3)})`);
      } };
    }
  };

  const C = window.CONTEUDO.manias, secao = $("manias");
  if (!C || !C.foto || !C.pontos || !C.pontos.length) { secao.remove(); return; }
  const palco = $("manias-palco"), svg = $("manias-fita"), etiqueta = $("manias-etiqueta"), fio = $("manias-fio"), aro = fio.firstElementChild, linha = fio.lastElementChild;
  $("manias-titulo").textContent = C.titulo;
  $("manias-dica").textContent = C.pontos.length > 1 ? "Toca em cada volta da fita." : "Toca na volta da fita.";
  const img = new Image();
  img.src = C.foto.src; img.alt = "Retrato de " + window.CONTEUDO.nome; img.loading = "lazy"; img.draggable = false;
  $("manias-foto").appendChild(img);
  palco.style.setProperty("--r", C.foto.r);
  // onde está o rosto: centro e raio, de 0 a 1 da largura e da altura (o raio, da largura)
  const rosto = C.foto.rosto || { x: .5, y: .38, r: .2 };

  const corpoFita = document.createElementNS(NS, "g"), lacos = document.createElementNS(NS, "g");
  svg.append(corpoFita, lacos);
  let pontos = C.pontos.slice().sort((a, b) => a.y - b.y).map((c, i) => {
    const b = el("button", "volta");
    b.type = "button";
    b.setAttribute("aria-label", "Detalhe " + (i + 1) + " de " + C.pontos.length);
    b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => abre(i));
    $("manias-pontos").appendChild(b);
    const laco = LACO.novo(lacos);
    laco.g.style.visibility = "hidden";
    return { c, b, laco, alvoX: 0, alvoY: 0, x: 0, y: 0, nx: 0, ny: 0, giro: 0, lido: false, no: 0, vNo: 0, pulso: 0, s: 0 };
  });

  let W = 0, PW = 0, PH = 0, px = 0, H = 0, R = 0, LARG = 17, face = null;
  let caminho = [], cs = [], total = 0, trechos = [], maxY = [], ate = 0, rodando = false, naTela = false, aberto = -1;
  const tag = { x: 0, y: 0, l: 0, a: 0, ang: 0, v: 0, cima: false };

  function mede() {
    W = raiz.clientWidth;
    const f = $("manias-foto");
    PW = f.offsetWidth; PH = f.offsetHeight; px = (W - PW) / 2; H = palco.offsetHeight;
    R = lim(PW * .072, 25, 38); LARG = lim(PW * .04, 14, 20);
    face = { x: px + rosto.x * PW, y: rosto.y * PH, r: rosto.r * PW };
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); fio.setAttribute("viewBox", `0 0 ${W} ${H}`);
    acomoda();
    traca(); ate = reduzido ? total : Math.min(ate, total);
    if (aberto >= 0) poeEtiqueta(aberto);
    pinta(); acorda();
  }
  // cada volta fica em cima do detalhe, a não ser que cubra o rosto ou encoste em outra
  function acomoda() {
    const f = R + LARG * .5 + 5, perto = R * 2 + LARG + 14, prontos = [];
    pontos.forEach(p => { p.alvoX = px + p.c.x * PW; p.alvoY = p.c.y * PH; });
    // primeiro as que não têm rosto por perto: elas são as que menos podem sair do lugar
    pontos.slice().sort((a, b) => Math.hypot(b.alvoX - face.x, b.alvoY - face.y) - Math.hypot(a.alvoX - face.x, a.alvoY - face.y)).forEach(p => {
      let melhor = null;
      for (let d = 0; d <= PW * .5; d += 6) for (let k = 0; k < (d ? 24 : 1); k++) {
        const a = k / 24 * Math.PI * 2, x = lim(p.alvoX + Math.cos(a) * d, f, W - f), y = lim(p.alvoY + Math.sin(a) * d, f + 14, PH - f);
        const nota = Math.hypot(x - p.alvoX, y - p.alvoY) + Math.max(0, face.r + f - Math.hypot(x - face.x, y - face.y)) * 14
          + prontos.reduce((n, q) => n + Math.max(0, perto - Math.hypot(x - q.x, y - q.y)) * 14, 0);
        if (!melhor || nota < melhor.nota) melhor = { x, y, nota };
      }
      p.x = melhor.x; p.y = melhor.y; prontos.push(p);
    });
    pontos.sort((a, b) => a.y - b.y);
    pontos.forEach((p, i) => {
      p.b.style.transform = `translate(${(p.x - 36).toFixed(1)}px,${(p.y - 36).toFixed(1)}px)`;
      p.b.setAttribute("aria-label", "Detalhe " + (i + 1) + " de " + pontos.length);
      $("manias-pontos").appendChild(p.b); // a ordem do teclado segue a ordem na fita
    });
  }
  const raioDe = p => R * (1 - p.no * .08 + Math.sin(p.pulso * Math.PI) * .22);
  // liga dois pontos com uma curva que sai e chega na direção pedida, por fora do rosto
  function liga(a, da, b, db) {
    const k = Math.hypot(b[0] - a[0], b[1] - a[1]), h = k * .4, n = Math.max(3, Math.ceil(k / 7)), quer = face.r + LARG * .8, q = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, m = [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * (a[j] + da[j] * h) + 3 * u * t * t * (b[j] - db[j] * h) + t * t * t * b[j]);
      const dx = m[0] - face.x, dy = m[1] - face.y, d = Math.hypot(dx, dy) || 1;
      if (d < quer && i && i < n) { m[0] = face.x + dx / d * quer; m[1] = face.y + dy / d * quer; }
      q.push(m);
    }
    for (let v = 0; v < 6; v++) for (let i = 1; i < q.length - 1; i++) [0, 1].forEach(j => { q[i][j] = (q[i - 1][j] + q[i][j] * 2 + q[i + 1][j]) / 4; });
    return q;
  }
  function traca() {
    const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], m = Math.hypot(x, y) || 1; return [x / m, y / m]; };
    const p0 = pontos[0], ult = pontos[pontos.length - 1], entraDir = p0.x > W * .45, segue = !!window.CONTEUDO.musica;
    const comeco = [entraDir ? W + 30 : -30, -22], fim = [W + 40, segue ? H + 74 : H - 26];
    const marcas = [];
    caminho = [];
    let de = comeco, dirDe = dir(comeco, [p0.x, Math.max(20, p0.y - R)]);
    pontos.forEach((p, i) => {
      const r = raioDe(p), antes = i ? [pontos[i - 1].x, pontos[i - 1].y] : comeco, depois = i < pontos.length - 1 ? [pontos[i + 1].x, pontos[i + 1].y] : [p.x + (W - p.x) * .2, p.y + 200];
      const entra = dir(antes, [p.x, p.y]), sai = dir([p.x, p.y], depois), ai = Math.atan2(entra[1], entra[0]), as = Math.atan2(sai[1], sai[0]);
      // dá a volta pro lado em que a fita já vai virar
      const vira = ((as - ai + Math.PI * 3) % (Math.PI * 2)) - Math.PI, s = vira >= 0 ? 1 : -1, a0 = ai - s * Math.PI / 2, giro = Math.PI * 2 + Math.abs(vira);
      const em = a => [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r];
      const trecho = liga(de, dirDe, em(a0), entra);
      caminho.push(...(i ? trecho.slice(1) : trecho));
      const m0 = caminho.length - 1, n = Math.ceil(giro * r / 6);
      for (let k = 1; k <= n; k++) caminho.push(em(a0 + s * giro * k / n));
      marcas.push([m0, caminho.length - 1]);
      const meio = a0 + s * (giro - Math.PI * 2) / 2;
      p.nx = p.x + Math.cos(meio) * r; p.ny = p.y + Math.sin(meio) * r; p.giro = (meio + s * Math.PI / 2) * 180 / Math.PI;
      if (Math.cos(p.giro * Math.PI / 180) < 0) p.giro += 180;
      de = em(as - s * Math.PI / 2); dirDe = sai;
    });
    if (segue) { // desce e sai pela direita já em cima da parte da música
      const meio = [lim(ult.x - W * .16, W * .3, W * .6), mistura(ult.y, H, .82)];
      caminho.push(...liga(de, dirDe, meio, [.1, 1]).slice(1), ...liga(meio, [.1, 1], fim, [1, -.12]).slice(1));
    } else caminho.push(...liga(de, dirDe, fim, [1, 0]).slice(1));
    cs = FITA.comprimentos(caminho); total = cs[cs.length - 1];
    trechos = marcas.map(m => m.map(i => cs[i]));
    pontos.forEach((p, i) => { p.s = trechos[i][1]; });
    let m = -1e9;
    maxY = caminho.map(q => m = Math.max(m, q[1]));
  }
  // a fita só torce entre uma volta e outra, e volta sempre de frente
  function torce(s) {
    let a = 0;
    for (let i = 0; i <= trechos.length; i++) {
      const de = i ? trechos[i - 1][1] + 14 : 0, para = i < trechos.length ? trechos[i][0] - 14 : total - 10;
      if (s > de && s < para && para - de > 110) { const f = (s - de) / (para - de); a = (f - Math.sin(f * Math.PI * 2) / Math.PI / 2) * Math.PI * 2; }
    }
    return a;
  }
  function alvoFita() {
    if (reduzido) return total;
    const y = -palco.getBoundingClientRect().top + innerHeight * .8;
    let i = 0;
    while (i < maxY.length - 1 && maxY[i] <= y) i++;
    return cs[i];
  }
  function pinta() {
    FITA.desenha(corpoFita, caminho, { larg: LARG, torce, cs, ate, ponta: ate < total });
    pontos.forEach(p => {
      p.laco.g.style.visibility = p.no > .02 && ate >= p.s ? "visible" : "hidden";
      if (p.no > .02) p.laco.poe(p.nx, p.ny, LARG / 24 * .56 * (.5 + p.no * .5), p.giro, p.no, p.no, Math.min(1, p.no * 1.4));
    });
    if (tag.a > 0) {
      etiqueta.style.opacity = fio.style.opacity = tag.a.toFixed(3);
      etiqueta.style.transform = `translate(${tag.x.toFixed(1)}px,${tag.y.toFixed(1)}px) rotate(${tag.ang.toFixed(4)}rad) scale(${mistura(.86, 1, tag.a).toFixed(3)})`;
    }
  }
  function passo() {
    if (!naTela) { rodando = false; return; }
    const alvo = alvoFita(), d = alvo - ate;
    ate += lim(d * .12, -70, 44);
    if (Math.abs(d) < .6) ate = alvo;
    let energia = Math.abs(alvo - ate), mudou = false;
    pontos.forEach(p => {
      const quer = p.lido ? 1 : 0;
      if (p.no !== quer || p.vNo) {
        p.vNo += (quer - p.no) * .11; p.vNo *= .76; p.no += p.vNo; mudou = true;
        if (Math.abs(quer - p.no) + Math.abs(p.vNo) < .002) { p.no = quer; p.vNo = 0; }
        energia += 1;
      }
      if (p.pulso) { p.pulso += .022; mudou = true; energia += 1; if (p.pulso >= 1) p.pulso = 0; }
    });
    if (aberto >= 0 || tag.a > 0) {
      tag.a = lim(tag.a + (aberto >= 0 ? .12 : -.16), 0, 1);
      tag.v += -tag.ang * .035; tag.v *= .94; tag.ang += tag.v;
      if (Math.abs(tag.ang) + Math.abs(tag.v) > .0008 || (tag.a > 0 && tag.a < 1)) energia += 1; else { tag.ang = 0; tag.v = 0; }
      if (!tag.a) etiqueta.style.visibility = fio.style.visibility = "hidden";
    }
    if (mudou) { const f = ate / total; traca(); ate = alvo === ate ? total * f : Math.min(ate, total); }
    pinta();
    if (energia > .05) requestAnimationFrame(passo); else rodando = false;
  }
  function acorda() {
    if (!rodando && naTela) { rodando = true; requestAnimationFrame(passo); }
  }

  /* ---------- a etiqueta ---------- */
  // experimenta os lugares em volta do ponto e fica com o que menos atrapalha
  function poeEtiqueta(i) {
    const p = pontos[i], l = etiqueta.offsetWidth, a = etiqueta.offsetHeight, cy = palco.getBoundingClientRect().top;
    const bx = p.nx, by = p.ny;
    const cruza = (x, y, q, r) => { const dx = lim(q.x, x, x + l) - q.x, dy = lim(q.y, y, y + a) - q.y; return Math.max(0, r - Math.hypot(dx, dy)); };
    let melhor = null;
    const xs = [], ys = [];
    for (let k = 0; k <= 10; k++) { xs.push(mistura(12, W - 12 - l, k / 10)); ys.push(by + 30 + k * 12, by - a - 30 - k * 12, by - a + k * a / 10); }
    for (const x of xs) for (const y of ys) {
      // o fio também não passa pela cara de ninguém
      const px2 = x + l / 2, py2 = y + a / 2 < by ? y + a : y, u = lim(((face.x - bx) * (px2 - bx) + (face.y - by) * (py2 - by)) / (Math.hypot(px2 - bx, py2 - by) ** 2 || 1), 0, 1);
      const fioNoRosto = Math.max(0, face.r * .9 - Math.hypot(mistura(bx, px2, u) - face.x, mistura(by, py2, u) - face.y));
      const nota = cruza(x, y, face, face.r * 1.05) * 8 + fioNoRosto * 6 + cruza(x, y, p, R + 12) * 10 + cruza(x, y, { x: p.alvoX, y: p.alvoY }, 22) * 8
        + pontos.reduce((n, q) => q === p ? n : n + cruza(x, y, q, R) * 2, 0)
        + Math.max(0, 12 - (y + cy)) * 6 + Math.max(0, y + a + cy - innerHeight + 14) * 6 + Math.max(0, y + a - H + 8) * 4 + Math.max(0, -22 - y) * 6 + (x + l > W - 70 ? Math.max(0, y + a + cy - innerHeight + 74) * 3 : 0)
        + Math.hypot(x + l / 2 - bx, y + a / 2 - by) * .5;
      if (!melhor || nota < melhor.nota) melhor = { x, y, nota };
    }
    const cima = melhor.y + a / 2 < by;
    Object.assign(tag, { x: melhor.x, y: melhor.y, l, a: tag.a, cima });
    etiqueta.classList.toggle("cima", cima);
    const fx = melhor.x + l / 2, fy = cima ? melhor.y + a - 13 : melhor.y + 13;
    // detalhe longe da volta: o fio também vai até ele, com um aro fino em volta
    const longe = Math.hypot(p.x - p.alvoX, p.y - p.alvoY) > R, ax = p.alvoX - p.x, ay = p.alvoY - p.y, m = Math.hypot(ax, ay) || 1;
    aro.style.visibility = longe ? "inherit" : "hidden";
    if (longe) {
      aro.setAttribute("d", `M${(p.x + ax / m * (R + LARG / 2)).toFixed(1)} ${(p.y + ay / m * (R + LARG / 2)).toFixed(1)}L${(p.alvoX - ax / m * 15).toFixed(1)} ${(p.alvoY - ay / m * 15).toFixed(1)}M${(p.alvoX - 15).toFixed(1)} ${p.alvoY.toFixed(1)}a15 15 0 1 0 30 0a15 15 0 1 0-30 0`);
    }
    linha.setAttribute("d", `M${bx.toFixed(1)} ${by.toFixed(1)}Q${mistura(bx, fx, .3).toFixed(1)} ${(mistura(by, fy, .75) + 10).toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)}`);
  }
  function abre(i) {
    const p = pontos[i], fecha = aberto === i;
    pontos.forEach((q, k) => q.b.setAttribute("aria-expanded", String(!fecha && k === i)));
    aberto = fecha ? -1 : i;
    if (!fecha) {
      p.lido = true; p.pulso = 0;
      etiqueta.firstElementChild.textContent = p.c.texto;
      etiqueta.style.visibility = fio.style.visibility = "visible";
      poeEtiqueta(i);
      tag.a = .01; tag.ang = i % 2 ? .1 : -.1; tag.v = 0;
      vibra(14); SOM.nota([587, 698, 784, 880, 1047][i % 5], .7, .09);
    }
    if (reduzido) { p.no = 1; tag.ang = 0; tag.a = fecha ? 0 : 1; if (fecha) etiqueta.style.visibility = fio.style.visibility = "hidden"; traca(); ate = total; pinta(); return; }
    acorda();
  }
  // tocar fora guarda a etiqueta
  palco.addEventListener("click", e => { if (aberto >= 0 && !e.target.closest(".volta")) abre(aberto); });
  addEventListener("keydown", e => { if (e.key === "Escape" && aberto >= 0) abre(aberto); });

  // de vez em quando a próxima volta se mexe, pra convidar
  let vez = 0;
  setInterval(() => {
    if (!naTela || reduzido || aberto >= 0) return;
    const faltam = pontos.filter(p => !p.lido && ate >= p.s);
    if (!faltam.length) return;
    faltam[vez++ % faltam.length].pulso = .001; acorda();
  }, 1700);

  new IntersectionObserver(e => { naTela = e[e.length - 1].isIntersecting; acorda(); }, { rootMargin: "80px" }).observe(palco);
  addEventListener("scroll", acorda, { passive: true });
  addEventListener("resize", () => { if (raiz.clientWidth !== W || $("manias-foto").offsetHeight !== PH) mede(); });
  document.fonts.ready.then(mede);
  mede();
})();
