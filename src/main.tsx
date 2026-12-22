import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

const raiz = document.getElementById("app");
if (!raiz) throw new Error("Falta o elemento #app");

// Quem devolve a altura da lista é o useRolagem.
history.scrollRestoration = "manual";

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
