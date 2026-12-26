/* A FITA. Recebe um caminho de pontos e desenha uma fita que torce: onde ela vira,
   afina e mostra o verso, mais escuro. É a mesma peça na capa, no varal e no céu. */
(function () {
  const NS = "http://www.w3.org/2000/svg", { lim } = U;

  // curva suave passando por todos os pontos (Catmull-Rom)
  function curva(p, passo) {
    const s = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
      const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / passo));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        s.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
      }
    }
    s.push(p[p.length - 1]);
    return s;
  }
  function comprimentos(p) {
    const c = [0];
    for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return c;
  }
  const f = n => n.toFixed(1);

  /* alvo: <svg> ou <g>. op: larg, torce(s) em radianos, ate (comprimento a desenhar), ponta (corte em V) */
  function desenha(alvo, pts, op) {
    const larg = op.larg, cs = op.cs || comprimentos(pts), total = cs[cs.length - 1];
    const ate = lim(op.ate == null ? total : op.ate, 0, total), trechos = [];
    let atual = null, n = 0;
    while (n < pts.length && cs[n] <= ate) n++;
    if (n > 1) for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m;
      const co = op.torce ? Math.cos(op.torce(cs[i])) : 1, meia = larg / 2 * Math.max(.07, Math.abs(co)), frente = co >= 0;
      const q = [pts[i][0], pts[i][1], nx, ny, meia, dx / m, dy / m];
      if (!atual || atual.frente !== frente) {
        const antes = atual && atual.q[atual.q.length - 1];
        atual = { frente, q: antes ? [antes] : [] };
        trechos.push(atual);
      }
      atual.q.push(q);
    }
    let k = 0;
    const usa = (classe, d) => {
      let e = alvo.children[k++];
      if (!e) { e = document.createElementNS(NS, "path"); alvo.appendChild(e); }
      if (e.getAttribute("class") !== classe) e.setAttribute("class", classe);
      e.setAttribute("d", d);
    };
    trechos.forEach((t, ti) => {
      const q = t.q, fim = ti === trechos.length - 1 && op.ponta && ate > larg;
      let ida = "", volta = "", l1 = "", l2 = "";
      q.forEach((v, i) => {
        ida += (i ? "L" : "M") + f(v[0] + v[2] * v[4]) + " " + f(v[1] + v[3] * v[4]);
        volta = "L" + f(v[0] - v[2] * v[4]) + " " + f(v[1] - v[3] * v[4]) + volta;
        const r = v[4] * .66;
        l1 += (i ? "L" : "M") + f(v[0] + v[2] * r) + " " + f(v[1] + v[3] * r);
        l2 += (i ? "L" : "M") + f(v[0] - v[2] * r) + " " + f(v[1] - v[3] * r);
      });
      if (fim) { // corte em V na ponta
        const v = q[q.length - 1];
        ida += "L" + f(v[0] - v[5] * larg * .42) + " " + f(v[1] - v[6] * larg * .42);
      }
      usa(t.frente ? "f-frente" : "f-verso", ida + volta + "Z");
      if (t.frente) usa("f-linha", l1 + l2);
    });
    for (let j = alvo.children.length - 1; j >= k; j--) alvo.children[j].setAttribute("d", "");
  }
  window.FITA = { curva, comprimentos, desenha };
})();
