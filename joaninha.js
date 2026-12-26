// Uma joaninha (o "bug" da casa) que caminha pela página conforme a rolagem.
// Desce pelas margens, atravessa nos vãos entre as seções e termina ao lado do título do contato.
// É só decoração: não recebe cliques, não é lida por leitores de tela e some com "reduzir movimento".

const DESENHO = `
<svg viewBox="0 0 48 52" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g class="patas"><path class="contorno" d="M14 20 7 15 4 9M35 29l8 1 3 4M14 38l-6 5-1 6"/><path d="M14 20 7 15 4 9M35 29l8 1 3 4M14 38l-6 5-1 6"/></g>
  <g class="patas"><path class="contorno" d="M34 20l7-5 3-6M13 29l-8 1-3 4M34 38l6 5 1 6"/><path d="M34 20l7-5 3-6M13 29l-8 1-3 4M34 38l6 5 1 6"/></g>
  <path class="contorno fino" d="M21 8c-1-3-3-5-6-6M27 8c1-3 3-5 6-6"/><path class="antenas" d="M21 8c-1-3-3-5-6-6M27 8c1-3 3-5 6-6"/>
  <ellipse class="contorno corpo" cx="24" cy="11" rx="7" ry="5.5"/><ellipse class="contorno corpo" cx="24" cy="32" rx="14.7" ry="16.7"/>
  <ellipse class="escuro" cx="24" cy="11" rx="7" ry="5.5"/>
  <path class="escuro" d="M12.5 21C13 14.5 17.5 12 24 12s11 2.5 11.5 9z"/>
  <ellipse class="claro" cx="17" cy="16.8" rx="2" ry="1.5"/><ellipse class="claro" cx="31" cy="16.8" rx="2" ry="1.5"/>
  <ellipse class="casco" cx="24" cy="32" rx="14" ry="16"/>
  <path class="brilho" d="M14.5 27c1-4 3-6.5 6-8"/>
  <path class="risco" d="M24 17v31"/>
  <g class="escuro"><circle cx="24" cy="20" r="3"/><circle cx="16.5" cy="28" r="2.7"/><circle cx="31.5" cy="28" r="2.7"/><circle cx="18" cy="36.5" r="2.5"/><circle cx="30" cy="36.5" r="2.5"/><circle cx="20.5" cy="43" r="1.7"/><circle cx="27.5" cy="43" r="1.7"/></g>
</svg>`;

const VAOS = ['experiencia', 'tecnologias', 'projetos', 'contato'];
// Zigue-zague das travessias: [quanto já atravessou, altura dentro do vão de -1 (topo) a 1 (base)].
const ZIGUE_LARGO = [[0, -0.95], [0.23, 0.4], [0.39, -0.65], [0.63, 0.7], [0.78, -0.3], [1, 0.95]];
const ZIGUE_ESTREITO = [[0, -0.95], [0.38, 0.6], [0.62, -0.55], [1, 0.95]];
const quietude = matchMedia('(prefers-reduced-motion: reduce)');

const camada = document.createElement('div');
camada.className = 'joaninha';
camada.setAttribute('aria-hidden', 'true');
camada.innerHTML = `<span>${DESENHO}</span>`;
const inseto = camada.firstElementChild;
const patas = camada.querySelectorAll('.patas');

const card = document.querySelector('.selo');
const titulo = document.querySelector('#contato h2');

let tamanho = 0;
let bordaDoCard = 0; // lado direito do card de código, de onde ela sai
let passos = []; // { s: rolagem, x, y: ponto na página, d: distância já percorrida }
let atual = 0;
let angulo = 90;
let sentido = 1;
let quadro = 0;
let anterior = 0;

// Posição no layout, sem o deslocamento das animações de entrada.
function posicao(el) {
  let x = 0;
  let y = 0;
  for (let no = el; no; no = no.offsetParent) {
    x += no.offsetLeft;
    y += no.offsetTop;
  }
  return { x, y };
}

function fimDoTitulo() {
  const trecho = document.createRange();
  trecho.selectNodeContents(titulo);
  const linha = [...trecho.getClientRects()].at(-1);
  const caixa = titulo.getBoundingClientRect();
  const { x, y } = posicao(titulo);
  return { x: x + linha.right - caixa.left, y: y + linha.top - caixa.top + linha.height / 2 };
}

function tracarCaminho() {
  const largura = document.documentElement.clientWidth;
  const altura = innerHeight;
  const fim = fimDoTitulo();
  // Chega enquanto o título ainda está à vista, mesmo em telas baixas.
  const ultimo = Math.min(document.documentElement.scrollHeight - altura, fim.y - altura * 0.28);
  const margem = parseFloat(getComputedStyle(card.closest('section')).paddingRight);
  tamanho = Math.min(36, Math.max(16, margem * 0.62));
  inseto.style.width = `${tamanho}px`;

  const esquerda = margem / 2;
  const direita = largura - margem / 2;
  const { x, y } = posicao(card);
  bordaDoCard = x + card.offsetWidth;

  // Sai de trás do card, só com a cabeça para fora, e segue para a margem.
  const saida = { x: bordaDoCard - tamanho * 0.1, y: y + card.offsetHeight - 56 };
  const inicio = Math.max(0, saida.y - altura * 0.8);
  passos = [{ s: inicio, ...saida }, { s: inicio + 110, x: direita, y: saida.y + 60 }];

  // Em cada vão ela atravessa na diagonal, em zigue-zague, sem sair do espaço vazio entre as seções.
  // Em telas muito altas a página acaba antes, então a travessia começa e termina mais cedo.
  const topoContato = posicao(document.getElementById(VAOS.at(-1))).y;
  const termina = Math.min(0.65, Math.max(0.22, (topoContato - ultimo + 220) / altura));
  const comeca = Math.min(0.95, Math.max(0.85, termina + 0.32));
  const zigue = largura > 900 ? ZIGUE_LARGO : ZIGUE_ESTREITO;
  let lado = direita;
  VAOS.forEach((id) => {
    const secao = document.getElementById(id);
    const vao = posicao(secao).y;
    const folga = parseFloat(getComputedStyle(secao).paddingTop) - tamanho * 1.1;
    const outro = lado === direita ? esquerda : direita;
    const pontos = zigue.map(([avanco, desnivel]) => ({ x: lado + (outro - lado) * avanco, y: vao + folga * desnivel }));
    const trechos = pontos.map((p, i) => (i ? Math.hypot(p.x - pontos[i - 1].x, p.y - pontos[i - 1].y) : 0));
    const total = trechos.reduce((soma, trecho) => soma + trecho, 0);
    let andado = 0;
    pontos.forEach((p, i) => {
      andado += trechos[i];
      passos.push({ s: vao - altura * (comeca + (termina - comeca) * (andado / total)), ...p });
    });
    lado = outro;
  });

  const chegada = Math.min(fim.x + tamanho, direita);
  const desce = fim.y - passos.at(-1).y;
  const entra = direita - chegada;
  const resta = ultimo - passos.at(-1).s;
  passos.push({ s: passos.at(-1).s + (resta * desce) / (desce + entra), x: direita, y: fim.y });
  passos.push({ s: ultimo, x: chegada, y: fim.y });

  // Garante que a ordem dos pontos nunca se inverta.
  for (let i = passos.length - 2; i >= 0; i--) passos[i].s = Math.min(passos[i].s, passos[i + 1].s - 20);
  passos.forEach((passo, i) => {
    const antes = passos[i - 1];
    passo.d = antes ? antes.d + Math.hypot(passo.x - antes.x, passo.y - antes.y) : 0;
  });
  pedirQuadro();
}

function noCaminho(s) {
  const i = Math.max(1, passos.findIndex((passo) => passo.s >= s));
  const a = passos[i - 1];
  const b = passos[i];
  const t = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s)));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, d: a.d + (b.d - a.d) * t };
}

// Curvas arredondadas: a média de pontos vizinhos. O zigue-zague é perpendicular ao rumo.
function ponto(s) {
  const de = passos[0].s;
  const ate = passos.at(-1).s;
  const borda = Math.max(0, Math.min(s - de, ate - s));
  const janela = Math.min(16, borda);
  const soma = { x: 0, y: 0, d: 0 };
  for (let k = -3; k <= 3; k++) {
    const p = noCaminho(s + (k * janela) / 3);
    soma.x += p.x / 7;
    soma.y += p.y / 7;
    soma.d += p.d / 7;
  }
  const a = noCaminho(s - 4);
  const b = noCaminho(s + 4);
  const reta = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const desvio = Math.sin(soma.d / 42) * tamanho * 0.16 * Math.min(1, borda / 60);
  return { x: soma.x - ((b.y - a.y) / reta) * desvio, y: soma.y + ((b.x - a.x) / reta) * desvio, d: soma.d };
}

function desenhar(agora) {
  const passou = Math.min(60, anterior ? agora - anterior : 16);
  const de = passos[0].s;
  const ate = passos.at(-1).s;
  const alvo = Math.min(ate, Math.max(de, scrollY));
  const antes = atual;
  atual += (alvo - atual) * (1 - Math.exp(-passou / 130));
  if (Math.abs(alvo - atual) < 0.3) atual = alvo;
  if (Math.abs(atual - antes) > 0.05) sentido = Math.sign(atual - antes);

  const aqui = ponto(atual);
  const tras = ponto(Math.max(de, atual - 3));
  const frente = ponto(Math.min(ate, atual + 3));
  const rumo = (Math.atan2((frente.y - tras.y) * sentido, (frente.x - tras.x) * sentido) * 180) / Math.PI + 90;
  const giro = ((((rumo - angulo) % 360) + 540) % 360) - 180;
  angulo += Math.abs(giro) < 0.5 ? giro : giro * (1 - Math.exp(-passou / 90));

  const x = aqui.x;
  const y = aqui.y - scrollY;
  inseto.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${angulo.toFixed(1)}deg)`;
  const pata = Math.sin(aqui.d / (tamanho * 0.16)) * 13;
  patas[0].style.transform = `rotate(${pata.toFixed(1)}deg)`;
  patas[1].style.transform = `rotate(${(-pata).toFixed(1)}deg)`;

  // No começo, esconde tudo o que fica à esquerda da borda do card: é o que a faz parecer sair de trás.
  const recorte = aqui.d < tamanho * 4 ? `inset(-100vh -100vw -100vh ${bordaDoCard}px)` : '';
  if (camada.style.clipPath !== recorte) camada.style.clipPath = recorte;

  const parou = atual === alvo && Math.abs(giro) < 0.5;
  anterior = parou ? 0 : agora;
  quadro = parou ? 0 : requestAnimationFrame(desenhar);
}

function pedirQuadro() {
  if (!quietude.matches) quadro ||= requestAnimationFrame(desenhar);
}

function comecar() {
  camada.hidden = quietude.matches;
  tracarCaminho();
}

document.body.append(camada);
atual = scrollY;
comecar();
new ResizeObserver(tracarCaminho).observe(document.body);
addEventListener('resize', tracarCaminho);
addEventListener('scroll', pedirQuadro, { passive: true });
quietude.addEventListener('change', comecar);
