const raiz = document.documentElement;

// Menu do celular. Sem JavaScript, os links ficam visíveis em linha.
const topo = document.querySelector('.topo');
const botaoMenu = document.querySelector('.abrir-menu');

function alternarMenu(abrir) {
  if (abrir) topo.classList.add('menu-usado');
  topo.classList.toggle('menu-aberto', abrir);
  botaoMenu.setAttribute('aria-expanded', abrir);
  botaoMenu.textContent = abrir ? 'Fechar' : 'Menu';
}

raiz.classList.add('com-menu');
botaoMenu.hidden = false;
botaoMenu.addEventListener('click', () => alternarMenu(!topo.classList.contains('menu-aberto')));
document.addEventListener('click', ({ target }) => {
  if (target.closest('#menu a') || !target.closest('.topo')) alternarMenu(false);
});
document.addEventListener('keydown', ({ key }) => {
  if (key !== 'Escape' || !topo.classList.contains('menu-aberto')) return;
  alternarMenu(false);
  botaoMenu.focus();
});

// Depois que a rolagem começa, a barra vira um vidro desfocado e a cor do texto segue a seção que passa por baixo.
const secoes = [...document.querySelectorAll('main > section')];
const secoesClaras = secoes.map((secao) => {
  const [r, g, b, a = 1] = getComputedStyle(secao).backgroundColor.match(/[\d.]+/g).map(Number);
  return a === 0 || r + g + b > 384;
});

const linksDoMenu = [...document.querySelectorAll('#menu a[href^="#"]')];

// A seção atual é a última que passou de 40% da altura da tela. No fim da página, é sempre a última.
function marcarSecao() {
  if (!linksDoMenu.length) return;
  const noFim = scrollY + innerHeight >= raiz.scrollHeight - 2;
  const atual = noFim ? secoes.at(-1) : secoes.findLast((secao) => secao.getBoundingClientRect().top <= innerHeight * 0.4);
  linksDoMenu.forEach((link) => {
    if (link.hash === `#${atual?.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function ajustarBarra() {
  marcarSecao();
  const meio = topo.offsetHeight / 2;
  const atras = secoes.findIndex((secao) => secao.getBoundingClientRect().bottom > meio);
  raiz.classList.toggle('rolou', scrollY > 8);
  topo.classList.toggle('sobre-claro', secoesClaras[atras] ?? false);
}

addEventListener('scroll', ajustarBarra, { passive: true });
addEventListener('resize', ajustarBarra);
ajustarBarra();

// Quem pede menos movimento no sistema vê tudo pronto, sem animação.
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

// Cada bloco entra uma vez, quando chega à tela.
const REVELAR = [
  '.sobre-texto p', '.parada-texto', '.grupo',
  '.projeto-texto', '.contato-foto', '.contato-texto',
  '.caso-corpo', '.fichas', '.rota-intro', '.codigo-texto', '.codigo figure',
  '.decisoes dl > div', '.limites li',
].join(',');

function prepararEntradas() {
  const alvos = [...document.querySelectorAll(REVELAR)];
  alvos.forEach((alvo) => {
    const irmaos = [...alvo.parentElement.children].filter(({ tagName }) => tagName === alvo.tagName);
    alvo.style.setProperty('--ordem', irmaos.indexOf(alvo));
    alvo.classList.add('revela');
  });

  const observador = new IntersectionObserver((entradas) => {
    const ultimo = Math.max(...entradas.filter((e) => e.isIntersecting).map((e) => alvos.indexOf(e.target)));
    // O que ficou para trás (link do menu, tecla End) também aparece.
    alvos.slice(0, ultimo + 1).forEach((alvo) => {
      alvo.classList.add('visto');
      observador.unobserve(alvo);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  alvos.forEach((alvo) => observador.observe(alvo));
}

// Uma linha que se desenha com a rolagem e recua quando a pessoa volta.
// O leve atraso deixa o traço suave sem mexer na rolagem do navegador.
function prepararLinha(caixa) {
  const paradas = [...caixa.querySelectorAll('ol > li')];
  let posicoes = [];
  let deitada = false;
  let atual = 0;
  let quadro = 0;
  let anterior = 0;

  function medir() {
    const [primeira] = paradas;
    deitada = paradas.at(-1).offsetTop === primeira.offsetTop;
    const lado = deitada ? 'offsetLeft' : 'offsetTop';
    const total = paradas.at(-1)[lado] - primeira[lado];
    posicoes = paradas.map((parada) => (parada[lado] - primeira[lado]) / total);
    caixa.style.setProperty('--trilho', `${total}px`);
    pedirQuadro();
  }

  function progresso() {
    const { top, height } = caixa.getBoundingClientRect();
    const percurso = deitada ? innerHeight * 0.45 : paradas.at(-1).offsetTop;
    const inicio = innerHeight * (deitada ? 0.8 : 0.62);
    const fimDaPagina = scrollY + innerHeight >= raiz.scrollHeight - 2;
    return fimDaPagina && top + height > 0 ? 1 : Math.min(1, Math.max(0, (inicio - top) / percurso));
  }

  function desenhar(agora) {
    const parado = menosMovimento.matches;
    const alvo = parado ? 1 : progresso();
    // Mesmo ritmo em telas de 60 ou 120 Hz e em computadores lentos.
    const passou = anterior ? agora - anterior : 16;
    atual += (alvo - atual) * (1 - Math.exp(-passou / 95));
    if (parado || Math.abs(alvo - atual) < 0.002) atual = alvo;
    caixa.style.setProperty('--rota', atual);
    paradas.forEach((parada, i) => parada.classList.toggle('chegou', atual > 0 && atual >= posicoes[i] - 0.01));
    const chegou = atual === alvo;
    anterior = chegou ? 0 : agora;
    quadro = chegou ? 0 : requestAnimationFrame(desenhar);
  }

  function pedirQuadro() {
    quadro ||= requestAnimationFrame(desenhar);
  }

  new ResizeObserver(medir).observe(caixa);
  addEventListener('scroll', pedirQuadro, { passive: true });
  menosMovimento.addEventListener('change', pedirQuadro);
}

// O código da abertura é digitado uma vez, quando o card aparece na tela.
function prepararDigitacao(selo) {
  let antes = 0;
  selo.querySelectorAll('pre span').forEach((linha) => {
    const texto = linha.textContent;
    const letras = texto.trim().length;
    linha.style.setProperty('--recuo', texto.length - letras);
    linha.style.setProperty('--letras', letras);
    linha.style.setProperty('--antes', antes);
    antes += letras + 4; // pequena pausa na troca de linha
  });
  selo.style.setProperty('--total', antes);

  const observador = new IntersectionObserver(([entrada]) => {
    if (!entrada.isIntersecting) return;
    // Ao abrir a página, espera o card terminar de aparecer.
    selo.style.setProperty('--espera', `${Math.max(150, 1100 - performance.now())}ms`);
    selo.classList.add('digitando');
    observador.disconnect();
  }, { threshold: 0.4 });
  observador.observe(selo);
}

// O cargo é digitado, apagado como no backspace e trocado pelo próximo.
const CARGOS = ['Quality Engineer', 'SDET', 'QA'];
const esperar = (ms) => new Promise((pronto) => setTimeout(pronto, ms));

async function alternarCargos(linha) {
  for (let i = 0; ; i = (i + 1) % CARGOS.length) {
    const cargo = CARGOS[i];
    linha.classList.remove('piscando');
    for (let n = linha.textContent.length + 1; n <= cargo.length; n++) {
      linha.textContent = cargo.slice(0, n);
      await esperar(80);
    }
    linha.classList.add('piscando');
    await esperar(2200);
    while (menosMovimento.matches || document.hidden) {
      linha.textContent = menosMovimento.matches ? CARGOS[0] : cargo;
      await esperar(1000);
    }
    linha.classList.remove('piscando');
    for (let n = linha.textContent.length - 1; n >= 0; n--) {
      linha.textContent = linha.textContent.slice(0, n);
      await esperar(45);
    }
    await esperar(300);
  }
}

function aplicarMovimento() {
  raiz.classList.toggle('anima', !menosMovimento.matches);
}

prepararEntradas();
document.querySelectorAll('.linha-do-tempo, .passos').forEach(prepararLinha);
document.querySelectorAll('.selo').forEach(prepararDigitacao);
document.querySelectorAll('.troca-cargo').forEach(alternarCargos);
aplicarMovimento();
menosMovimento.addEventListener('change', aplicarMovimento);
