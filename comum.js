// Usado por todas as páginas: preço e destino dos botões.
window.ENCOSTA = (() => {
  const C = window.CONFIG || {};
  const $$ = s => [...document.querySelectorAll(s)];
  const temPreco = typeof C.preco === 'number' && C.preco > 0;
  const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const temPromo = temPreco && C.precoDepois > C.preco;
  const valores = { inteiro: C.preco, depois: temPromo ? C.precoDepois : 0, economia: temPromo ? Math.round((C.precoDepois - C.preco) * 100) / 100 : 0 };
  if (!temPromo) $$('[data-promo]').forEach(e => { e.hidden = true; });
  if (temPreco) $$('[data-preco]').forEach(e => { e.textContent = reais(valores[e.dataset.preco]); });

  const vagas = temPromo ? +C.vagasLancamento || 0 : 0;
  $$('[data-vagas]').forEach(e => { e.textContent = vagas; });
  if (!vagas) $$('[data-com-vagas]').forEach(e => { e.hidden = true; });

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

  /* toda opção tocada responde com um pulinho e um fade */
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('click', e => {
    if (calmo.matches || !e.target.closest) return;
    const radio = e.target.matches('input[type=radio]');
    const alvo = radio ? e.target.nextElementSibling : e.target.closest('button,.botao,.ligacao,summary,input[type=checkbox]');
    if (!alvo || alvo.closest('[data-sem-pulo]')) return;
    alvo.animate({ scale: [.955, 1.02, 1], opacity: [.65, 1, 1] }, { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }, true);

  return { C, temPreco, temPromo, reais, valores, destino };
})();
