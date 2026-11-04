import { useState } from "react";

/** Lista de perguntas em acordeão (mesmo visual do FAQ da página inicial 2026.1). */
export default function FaqAcordeao({ faqs, prefixo = "faq" }) {
  const [faqAberto, setFaqAberto] = useState(null);

  return (
    <div className="space-y-4">
      {faqs.map((faq, index) => {
        const aberto = faqAberto === index;
        const idResposta = `${prefixo}-resposta-${index}`;
        return (
          <div key={faq.pergunta} className="bg-white border border-naf-gray/20 rounded-2xl shadow-sm overflow-hidden transition-all duration-300">
            <h3>
              <button
                type="button"
                onClick={() => setFaqAberto(aberto ? null : index)}
                aria-expanded={aberto}
                aria-controls={idResposta}
                className="w-full flex justify-between items-center gap-4 p-6 text-left hover:bg-gray-50 transition cursor-pointer"
              >
                <span className="font-bold text-naf-blue text-lg">{faq.pergunta}</span>
                <svg
                  className={`w-6 h-6 flex-shrink-0 text-naf-red transform transition-transform duration-300 ${aberto ? "rotate-180" : ""}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </h3>
            <div
              id={idResposta}
              hidden={!aberto}
              className="px-6 pb-6 text-gray-700 text-sm md:text-base leading-relaxed"
            >
              {faq.resposta}
            </div>
          </div>
        );
      })}
    </div>
  );
}
