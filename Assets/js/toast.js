// toast.js
export function toast(msg, tipo = "ok") {
  if (!window.Toastify) return;

  const bg =
    tipo === "ok"
      ? "linear-gradient(135deg, #22c55e, #16a34a)"
      : "linear-gradient(135deg, #ef4444, #b91c1c)";

  window.Toastify({
    text: msg,
    duration: 2800,
    gravity: "top",
    position: "right",
    close: true,
    style: { background: bg },
    stopOnFocus: true,
  }).showToast();
}
