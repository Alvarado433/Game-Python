import { Inicio, nivel as nivelOriginal } from "./bibiioteca.js";
import { CONFIG, loadGameState, saveGameState, clearGameState } from "./config.js";
import { toast } from "./toast.js";
import { setupQuestModal } from "./modal.js";

/* ============================
   DOM refs
============================ */
const inicioContainer = document.querySelector(".inicio-game");
const cursosGame = document.querySelector(".cursos-game");
const snakeMap = document.querySelector(".snake-map");
const snakePath = document.querySelector("#snake-path");
const mapaCursosEl = document.querySelector(".mapa-cursos");
const mainEl = document.querySelector("main");

const mensagens = Inicio();

let nivel = [];
let jogoIniciado = false;

/* ============================
   STORAGE (via config.js)
============================ */
const { PONTOS_POR_MISSAO, PONTOS_INICIAIS } = CONFIG;

let { nivelAtual, pontos, estrelasTotal, conquistas, streakSemErro } =
  loadGameState(nivelOriginal.length);

/* ============================
   UI refs (header)
============================ */
const pontosSpan = document.querySelector(".pontos span");
const progressoTexto = document.querySelector(".texto-progresso");
const progressoBarra = document.querySelector(".barra-progresso");

/* ============================
   UI updates
============================ */
function atualizarPontosUI() {
  if (pontosSpan) pontosSpan.textContent = String(pontos);
}

function atualizarProgressoUI() {
  const total = nivelOriginal.length;
  const concluidos = Math.max(0, Math.min(total, nivelAtual - 1));
  const pct = total > 0 ? Math.round((concluidos / total) * 100) : 0;

  if (progressoTexto) progressoTexto.textContent = `${pct}%`;
  if (progressoBarra) progressoBarra.style.width = `${pct}%`;
}

function salvarEstado() {
  saveGameState({ nivelAtual, pontos, estrelasTotal, conquistas, streakSemErro });
  atualizarPontosUI();
  atualizarProgressoUI();
}

atualizarPontosUI();
atualizarProgressoUI();

/* ============================
   Concluir nível (usado pelo modal)
============================ */
function concluirNivel(idConcluido) {
  if (idConcluido !== nivelAtual) return;

  nivelAtual = Math.min(nivelAtual + 1, nivelOriginal.length);
  salvarEstado();
  gerarMapa();
}

/* ============================
   Modal (setup)
============================ */
const modalApi = setupQuestModal({
  toast,
  PONTOS_POR_MISSAO,
  getState: () => ({ nivelAtual, pontos, estrelasTotal, conquistas, streakSemErro }),
  setState: (partial) => {
    if (!partial || typeof partial !== "object") return;
    if (typeof partial.nivelAtual === "number") nivelAtual = partial.nivelAtual;
    if (typeof partial.pontos === "number") pontos = partial.pontos;
    if (typeof partial.estrelasTotal === "number") estrelasTotal = partial.estrelasTotal;
    if (Array.isArray(partial.conquistas)) conquistas = partial.conquistas;
    if (typeof partial.streakSemErro === "number") streakSemErro = partial.streakSemErro;
  },
  salvarEstado,
  concluirNivel,
});

/* ============================
   Reset
============================ */
const btnReset = document.querySelector(".botao-reset button");
if (btnReset) {
  btnReset.addEventListener("click", () => {
    nivelAtual = 1;
    pontos = PONTOS_INICIAIS;
    estrelasTotal = 0;
    conquistas = [];
    streakSemErro = 0;

    clearGameState();
    salvarEstado();
    gerarMapa();

    toast("🔄 Jogo resetado! Tudo voltou ao início.", "ok");
  });
}

/* ============================
   UI inicial
============================ */
inicioContainer.innerHTML = `
  <h2 class="titulo-jogo">${mensagens[0]}</h2>
  <p>${mensagens[1]}</p>
  <div class="botoes-inicio">
    <button class="btn-comecar" type="button">Começar Jornada</button>
    <button class="btn-sair" type="button">Sair</button>
  </div>
`;

document.querySelector(".btn-comecar").addEventListener("click", () => {
  document.body.classList.add("jogo-ativo");

  inicioContainer.style.display = "none";
  cursosGame.style.display = "block";
  jogoIniciado = true;

  if (mainEl) mainEl.scrollTo({ top: 0, behavior: "auto" });

  gerarMapa();
});

document.querySelector(".btn-sair").addEventListener("click", () => {
  toast("Até a próxima 🐍", "ok");
});

/* ============================
   Resize + scroll redraw
============================ */
let resizeTimer = null;
window.addEventListener("resize", () => {
  if (!jogoIniciado) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => gerarMapa(), 120);
});

let rafScroll = 0;
function redesenharCobraNoScroll() {
  if (!jogoIniciado) return;

  cancelAnimationFrame(rafScroll);
  rafScroll = requestAnimationFrame(() => {
    const layout = obterLayoutPorTela();
    gerarCobraPelosNos(layout.tension);
  });
}

if (mainEl) mainEl.addEventListener("scroll", redesenharCobraNoScroll, { passive: true });
window.addEventListener("scroll", redesenharCobraNoScroll, { passive: true });

/* ============================
   Helpers layout
============================ */
function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function obterLayoutPorTela() {
  const w = window.innerWidth;

  if (w > 900) return { center: 50, offset: 13, topStart: 4, bottomEnd: 92, tension: 0.9 };
  if (w > 600) return { center: 50, offset: 11, topStart: 5, bottomEnd: 91, tension: 0.92 };
  return { center: 50, offset: 9, topStart: 6, bottomEnd: 90, tension: 0.95 };
}

function ajustarAlturaMapa(qtdNiveis) {
  const porNivel = window.innerWidth <= 480 ? 95 : window.innerWidth <= 768 ? 105 : 115;
  const minH = window.innerWidth <= 480 ? 460 : window.innerWidth <= 768 ? 500 : 540;
  const extra = window.innerWidth <= 480 ? 90 : window.innerWidth <= 768 ? 110 : 130;

  const altura = Math.max(minH, qtdNiveis * porNivel + extra);
  mapaCursosEl.style.height = `${altura}px`;
}

function alinharDuolingoEstavel(niveis, opts) {
  const { center, offset, topStart, bottomEnd } = opts;

  const total = (niveis || []).length;
  if (total === 0) return [];

  const stepY = total > 1 ? (bottomEnd - topStart) / (total - 1) : 0;
  const pattern = [0, +1, 0, -1];

  return (niveis || []).map((n, i) => {
    const dir = pattern[i % pattern.length];
    const x = clamp(center + dir * offset, 22, 78);
    const y = topStart + i * stepY;
    return { ...n, x, y };
  });
}

/* ============================
   Gera mapa
============================ */
function gerarMapa() {
  const layout = obterLayoutPorTela();

  ajustarAlturaMapa(nivelOriginal.length);
  nivel = alinharDuolingoEstavel(nivelOriginal, layout);

  gerarNiveis();
  atualizarProgressoUI();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => gerarCobraPelosNos(layout.tension));
  });
}

/* ============================
   Status nível
============================ */
function statusNivel(id) {
  if (id < nivelAtual) return "concluido";
  if (id === nivelAtual) return "jogavel";
  return "trancado";
}

/* ============================
   Nodes
============================ */
function gerarNiveis() {
  cursosGame.innerHTML = "";
  const fragment = document.createDocumentFragment();

  nivel.forEach((n) => {
    const node = document.createElement("div");
    node.className = "nivel-node";
    node.style.left = `${n.x}%`;
    node.style.top = `${n.y}%`;

    const tituloCurto = (n.title || "").split("(")[0].trim();
    const st = statusNivel(n.id);

    if (st === "jogavel") node.classList.add("ativo");
    if (st === "concluido") node.classList.add("concluido");
    if (st === "trancado") node.classList.add("trancado");

    node.innerHTML = `
      <div class="nivel-aura"></div>
      <div class="nivel-icone">
        <i class="${n.icon}" aria-hidden="true"></i>
        ${st === "trancado" ? `<span class="cadeado"><i class="fa-solid fa-lock"></i></span>` : ``}
      </div>
      <div class="tooltip-nivel">
        Nível ${n.id}: ${tituloCurto}
        ${st === "trancado" ? " 🔒" : st === "concluido" ? " ✅" : " ⭐"}
      </div>
    `;

    node.addEventListener("click", () => aoClicarNivel(node, n, st));
    fragment.appendChild(node);
  });

  cursosGame.appendChild(fragment);
}

function aoClicarNivel(node, n, st) {
  if (st === "trancado") {
    toast("🔒 Nível trancado. Complete o anterior.", "err");
    return;
  }

  if (st === "concluido") {
    toast("✅ Esse nível já está concluído. Só refaz dando Reset.", "err");
    return;
  }

  document.querySelectorAll(".nivel-node").forEach((el) => el.classList.remove("ativo"));
  node.classList.add("ativo");

  // abre modal via módulo
  modalApi.abrirModal(n);
}

/* ============================
   Cobra path
============================ */
function gerarCobraPelosNos(tension = 0.9) {
  const nodes = Array.from(document.querySelectorAll(".nivel-node"));

  const maxIndex = Math.min(nivelAtual, nodes.length);
  const usados = nodes.slice(0, maxIndex);

  if (usados.length < 2) {
    snakePath.setAttribute("d", "");
    return;
  }

  const svgRect = snakeMap.getBoundingClientRect();
  snakeMap.setAttribute("viewBox", `0 0 ${svgRect.width} ${svgRect.height}`);

  const pts = usados.map((el) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2 - svgRect.left;
    const cy = r.top + r.height / 2 - svgRect.top;
    return { x: cx, y: cy };
  });

  snakePath.setAttribute("d", catmullRomToBezierPath(pts, tension));
}

function catmullRomToBezierPath(points, tension = 1) {
  if (!points || points.length < 2) return "";

  let d = `M ${points[0].x} ${points[0].y}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;

    const cp1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const cp1y = p1.y + ((p2.y - p0.y) / 6) * tension;

    const cp2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const cp2y = p2.y - ((p3.y - p1.y) / 6) * tension;

    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  return d;
}
