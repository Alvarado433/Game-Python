// modal.js
import { checarConquistas } from "./bibiioteca.js";

/* ============================
   SKULPT helpers (interno)
============================ */
function builtinRead(x) {
  if (window.Sk && window.Sk.builtinFiles && window.Sk.builtinFiles["files"][x] !== undefined) {
    return window.Sk.builtinFiles["files"][x];
  }
  throw new Error("Arquivo não encontrado: " + x);
}

function skInput(_prompt) {
  return "teste";
}

export function setupQuestModal({
  toast,
  getState,          // () => { nivelAtual, pontos, estrelasTotal, conquistas, streakSemErro }
  setState,          // (partial) => void  (ex: setState({pontos: 10}))
  salvarEstado,      // () => void
  concluirNivel,     // (id) => void
}) {
  /* ============================
     MODAL refs
  ============================ */
  const questModal = document.querySelector("#quest-modal");
  const modalTitle = document.querySelector("#modal-title");
  const modalDesc = document.querySelector("#modal-desc");
  const modalCode = document.querySelector("#modal-code");
  const modalChallenge = document.querySelector("#modal-challenge");
  const modalIcon = document.querySelector("#modal-icon");

  const btnFecharX = document.querySelector("#modal-x");
  const btnVoltar = document.querySelector("#modal-voltar");
  const btnCompletar = document.querySelector("#modal-completar");

  const btnResolver = document.querySelector("#modal-resolver");
  const resolverBox = document.querySelector("#resolver-box");
  const resolverTextarea = document.querySelector("#resolver-textarea");

  // console python
  const pyConsole = document.querySelector("#py-console");
  const pyOutput = document.querySelector("#py-output");

  let nivelAberto = null;
  let errosNaMissao = 0;

  function limparConsolePy() {
    if (pyOutput) pyOutput.textContent = "";
    if (pyConsole) pyConsole.hidden = true;
  }

  function mostrarConsolePy() {
    if (pyConsole) pyConsole.hidden = false;
  }

  function skOutput(text) {
    mostrarConsolePy();
    if (pyOutput) pyOutput.textContent += String(text);
  }

  async function rodarPythonNoBrowser(codigo) {
    if (!window.Sk) throw new Error("Skulpt não carregou. Verifique os scripts no HTML.");

    limparConsolePy();

    window.Sk.configure({
      output: skOutput,
      read: builtinRead,
      inputfun: skInput,
      inputfunTakesPrompt: true,
    });

    await window.Sk.misceval.asyncToPromise(() =>
      window.Sk.importMainWithBody("<stdin>", false, codigo, true)
    );
  }

  function resetResolverUI() {
    if (resolverBox) resolverBox.hidden = true;
    if (resolverTextarea) resolverTextarea.value = "";
    limparConsolePy();
    errosNaMissao = 0;
  }

  function abrirModal(n) {
    nivelAberto = n;

    if (modalTitle) modalTitle.textContent = `${n.title} ⭐`;
    if (modalDesc) modalDesc.innerHTML = n.desc || "";
    if (modalCode) modalCode.textContent = n.code || "";
    if (modalChallenge) modalChallenge.textContent = n.challenge || "";
    if (modalIcon) modalIcon.className = n.icon || "fa-solid fa-scroll";

    if (btnCompletar) btnCompletar.style.display = "inline-flex";
    if (btnResolver) btnResolver.style.display = "inline-flex";

    resetResolverUI();

    if (questModal) {
      questModal.classList.add("aberto");
      questModal.setAttribute("aria-hidden", "false");
    }
    document.body.classList.add("modal-aberto");
  }

  function fecharModal() {
    if (questModal) {
      questModal.classList.remove("aberto");
      questModal.setAttribute("aria-hidden", "true");
    }
    document.body.classList.remove("modal-aberto");
    nivelAberto = null;
    resetResolverUI();
  }

  // Fechar botões
  if (btnFecharX) btnFecharX.addEventListener("click", fecharModal);
  if (btnVoltar) btnVoltar.addEventListener("click", fecharModal);

  // Fechar clicando fora
  if (questModal) {
    questModal.addEventListener("click", (e) => {
      if (e.target === questModal) fecharModal();
    });
  }

  // Fechar ESC
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && questModal && questModal.classList.contains("aberto")) fecharModal();
  });

  // Abrir resolver
  if (btnResolver) {
    btnResolver.addEventListener("click", () => {
      if (!nivelAberto) return;
      if (resolverBox) resolverBox.hidden = false;
      limparConsolePy();
      if (resolverTextarea) resolverTextarea.focus();
    });
  }

  // Completar missão
  if (btnCompletar) {
    btnCompletar.addEventListener("click", async () => {
      const state = getState();
      if (!nivelAberto) return;
      if (nivelAberto.id !== state.nivelAtual) return;

      const codigo = resolverTextarea ? resolverTextarea.value : "";
      if (!codigo.trim()) {
        mostrarConsolePy();
        if (pyOutput) pyOutput.textContent = "❌ Escreva algum código antes de completar a missão.";
        toast("Escreva um código antes de completar.", "err");
        return;
      }

      btnCompletar.disabled = true;

      try {
        await rodarPythonNoBrowser(codigo);

        mostrarConsolePy();
        if (pyOutput) pyOutput.textContent += "\n\n✅ Sem erros! Missão concluída.";

        const estrelasMissao = errosNaMissao === 0 ? 3 : errosNaMissao === 1 ? 2 : 1;

        // atualiza estado
        setState({
          estrelasTotal: state.estrelasTotal + estrelasMissao,
          streakSemErro: errosNaMissao === 0 ? state.streakSemErro + 1 : 0,
          pontos: state.pontos + state.PONTOS_POR_MISSAO, // opcional, se você quiser passar isso no state
        });

        // mas como PONTOS_POR_MISSAO não está no state, usamos outra forma:
        // Vamos pegar de novo o state atualizado e somar o pontos no game.js (mais seguro)
        // => então vamos fazer isso aqui pelo callback "setState" usando uma leitura atual:
        const state2 = getState();
        setState({ pontos: state2.pontos + (state2.PONTOS_POR_MISSAO ?? 0) });

        // conclui nível (isso atualiza nivelAtual no game.js)
        concluirNivel(nivelAberto.id);

        salvarEstado();

        // checa conquistas
        const state3 = getState();
        const novasConquistas = checarConquistas(
          {
            nivelAtual: state3.nivelAtual,
            pontos: state3.pontos,
            estrelasTotal: state3.estrelasTotal,
            streakSemErro: state3.streakSemErro,
          },
          state3.conquistas,
          toast
        );

        setState({ conquistas: novasConquistas });
        salvarEstado();

        toast(`⭐ +${estrelasMissao} estrelas | ✅ missão concluída`, "ok");

        setTimeout(() => fecharModal(), 1600);
      } catch (err) {
        errosNaMissao += 1;

        mostrarConsolePy();
        if (pyOutput) pyOutput.textContent = "❌ Erro:\n" + String(err);

        toast("❌ Seu código deu erro. Veja o console.", "err");
      } finally {
        btnCompletar.disabled = false;
      }
    });
  }

  // API pública para o game.js abrir modal
  return {
    abrirModal,
    fecharModal,
    getNivelAberto: () => nivelAberto,
  };
}
