// configStorage.js

/* ============================
   STORAGE KEYS
============================ */
export const STORAGE_KEYS = {
  NIVEL: "jornada_nivel_atual",
  PONTOS: "jornada_pontos",
  ESTRELAS: "jornada_estrelas",
  CONQUISTAS: "jornada_conquistas",
  STREAK: "jornada_streak_sem_erro",
};

/* ============================
   CONFIG
============================ */
export const CONFIG = {
  PONTOS_POR_MISSAO: 10,
  PONTOS_INICIAIS: 0,
};

/* ============================
   Helpers
============================ */
function safeNumber(value, fallback) {
  const n = Number(value);
  return Number.isNaN(n) ? fallback : n;
}

function safeJSON(value, fallback) {
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function clampNumber(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

/* ============================
   Estado (load)
============================ */
export function loadGameState(totalNiveis) {
  let nivelAtual = safeNumber(localStorage.getItem(STORAGE_KEYS.NIVEL), 1);
  nivelAtual = clampNumber(nivelAtual, 1, totalNiveis);

  const pontos = safeNumber(
    localStorage.getItem(STORAGE_KEYS.PONTOS),
    CONFIG.PONTOS_INICIAIS
  );

  const estrelasTotal = safeNumber(localStorage.getItem(STORAGE_KEYS.ESTRELAS), 0);

  let conquistas = safeJSON(localStorage.getItem(STORAGE_KEYS.CONQUISTAS) || "[]", []);
  if (!Array.isArray(conquistas)) conquistas = [];

  const streakSemErro = safeNumber(localStorage.getItem(STORAGE_KEYS.STREAK), 0);

  return { nivelAtual, pontos, estrelasTotal, conquistas, streakSemErro };
}

/* ============================
   Estado (save)
============================ */
export function saveGameState(state) {
  localStorage.setItem(STORAGE_KEYS.NIVEL, String(state.nivelAtual));
  localStorage.setItem(STORAGE_KEYS.PONTOS, String(state.pontos));
  localStorage.setItem(STORAGE_KEYS.ESTRELAS, String(state.estrelasTotal));
  localStorage.setItem(STORAGE_KEYS.CONQUISTAS, JSON.stringify(state.conquistas));
  localStorage.setItem(STORAGE_KEYS.STREAK, String(state.streakSemErro));
}

/* ============================
   Reset
============================ */
export function clearGameState() {
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
}
