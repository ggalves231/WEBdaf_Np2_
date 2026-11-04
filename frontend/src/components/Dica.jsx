import { useId, useState } from "react";

/**
 * Ícone de ajuda com balão explicativo (mesmo visual da versão 2026.1).
 * Agora também abre pelo teclado (foco) e é lido pelos leitores de tela.
 */
export default function Dica({ texto, lado = "direita" }) {
  const [aberta, setAberta] = useState(false);
  const id = useId();
  const posicao =
    lado === "esquerda"
      ? "top-full right-0 mt-1 md:top-auto md:-top-2 md:right-full md:mr-2 md:mt-0"
      : "top-full left-0 mt-1 md:top-auto md:-top-2 md:left-full md:ml-2 md:mt-0";

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="Mais informações"
        aria-describedby={aberta ? id : undefined}
        aria-expanded={aberta}
        className="text-naf-gray-texto hover:text-[#132436] cursor-help rounded-full"
        onMouseEnter={() => setAberta(true)}
        onMouseLeave={() => setAberta(false)}
        onFocus={() => setAberta(true)}
        onBlur={() => setAberta(false)}
        onClick={() => setAberta(!aberta)}
        onKeyDown={(e) => e.key === "Escape" && setAberta(false)}
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
      </button>
      {aberta && (
        <span
          id={id}
          role="tooltip"
          className={`absolute z-10 w-64 max-w-[75vw] p-3 text-sm text-white bg-[#132436] rounded-xl shadow-lg border border-gray-200 ${posicao}`}
        >
          {texto}
        </span>
      )}
    </span>
  );
}
