// Usado por todas as páginas: preço e destino dos botões.
window.ENCOSTA = (() => {
  const C = window.CONFIG || {};
  const $$ = s => [...document.querySelectorAll(s)];
  const temPreco = typeof C.preco === 'number' && C.preco > 0;
  const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  // arredonda em centavos para as duas metades somarem o valor exato
  const metade = temPreco ? Math.round(C.preco * 100 / 2) / 100 : 0;
  const valores = { inteiro: C.preco, metade, resto: temPreco ? C.preco - metade : 0 };
  if (temPreco) $$('[data-preco]').forEach(e => { e.textContent = reais(valores[e.dataset.preco]); });

  /* Enquanto o destino de verdade não existe, o botão abre a página de teste.
     Preencheu o config.js, o botão passa a abrir o lugar certo sozinho. */
  const destino = (chave, texto) => {
    if (chave === 'whatsapp' && C.whatsapp) return `https://wa.me/${C.whatsapp}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
    if (chave === 'instagram' && C.instagram) return C.instagram;
    if (C.links && C.links[chave]) return C.links[chave];
    return 'teste.html?de=' + encodeURIComponent(chave);
  };
  $$('[data-vai]').forEach(a => {
    a.href = destino(a.dataset.vai, a.dataset.texto);
    // no ar, botão sem destino não aparece
    if (!C.rascunho && a.getAttribute('href').startsWith('teste.html')) (a.closest('[data-some]') || a).hidden = true;
  });
  return { C, temPreco, reais, valores, destino };
})();
