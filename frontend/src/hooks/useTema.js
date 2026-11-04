import { useEffect, useState } from "react";

const CHAVE_TEMA = "naf_tema";

/** Lê o tema salvo; sem preferência salva, segue o tema do sistema operacional. */
export function lerTemaSalvo() {
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA);
    if (salvo === "claro" || salvo === "escuro") return salvo;
  } catch {
    // localStorage indisponível (ex.: navegação privada bloqueada)
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "escuro" : "claro";
}

/** Tema claro/escuro com a preferência do usuário salva entre as visitas. */
export default function useTema() {
  const [tema, setTema] = useState(lerTemaSalvo);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", tema === "escuro");
    try {
      localStorage.setItem(CHAVE_TEMA, tema);
    } catch {
      // sem persistência: o tema vale só para esta visita
    }
  }, [tema]);

  const alternarTema = () => setTema((atual) => (atual === "escuro" ? "claro" : "escuro"));
  return { tema, alternarTema };
}
