const Bloqueio = false; // true = bloqueia, false = libera

if (Bloqueio) {
  // Bloquear botão direito do mouse
  document.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  // Bloquear seleção de texto
  document.addEventListener("selectstart", function (e) {
    e.preventDefault();
  });

  // Bloquear atalhos de teclado
  document.addEventListener("keydown", function (e) {
    const menus = ["c", "v", "u", "s", "a"];

    if (
      (e.ctrlKey && menus.includes(e.key.toLowerCase())) || // Ctrl + C, V, U, S, A
      e.key === "F12" || // F12
      (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "i") || // Ctrl + Shift + I
      (e.ctrlKey && e.altKey && e.key.toLowerCase() === "i") // Ctrl + Alt + I
    ) {
      e.preventDefault();
    }
  });

  // Bloquear arrastar elementos
  document.addEventListener("dragstart", function (e) {
    e.preventDefault();
  });

  // Mensagem de aviso
  console.log("Conteúdo protegido - A Jornada da Serpente 🐍");
  alert("Conteúdo protegido - A Jornada da Serpente 🐍");
} else {
  console.log("Bloqueios desativados. Conteúdo livre.");
}
