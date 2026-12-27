// Mostra uma ficha por vez. Sem JavaScript, todas aparecem em sequência.
const formulario = document.querySelector('.pontos');
const fichas = [...document.querySelectorAll('.fichas article')];

function mostrar(id) {
  fichas.forEach((ficha) => {
    ficha.hidden = ficha.id !== id;
  });
}

function selecionarPeloEndereco() {
  const opcao = [...formulario.elements.bug].find(({ value }) => `#${value}` === location.hash);
  if (!opcao) return;
  opcao.checked = true;
  mostrar(opcao.value);
  document.getElementById(opcao.value).scrollIntoView();
}

formulario.hidden = false;
formulario.addEventListener('change', ({ target }) => {
  mostrar(target.value);
  // Atualiza o endereço para o bug poder ser compartilhado, sem criar histórico nem rolar a página.
  history.replaceState(null, '', `#${target.value}`);
});
addEventListener('hashchange', selecionarPeloEndereco);

mostrar(formulario.elements.bug.value);
selecionarPeloEndereco();
